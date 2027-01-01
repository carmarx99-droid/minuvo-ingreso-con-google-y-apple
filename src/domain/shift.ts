import { addDays } from './dates.ts';
import type { DayState, Energy, Item, ItemLog, LocalDate, UUID } from './model.ts';
import { pendingOn } from './schedule.ts';
import { byUrgency, LEVEL, splitMission } from './today.ts';

/** Una tarea que la pila pasó a otro día. `from`: la fecha que tenía; null si era para cuando fuera. */
export interface Move {
  id: UUID;
  from: LocalDate | null;
  to: LocalDate;
}
/** Lo que la pila movió hoy en este teléfono. Al día siguiente ya no cuenta: cada tarea se quedó en su día nuevo. */
export interface Shift {
  day: LocalDate | null;
  moves: Move[];
  /** Las que la persona trajo de vuelta: hoy no se vuelven a mover. */
  kept: UUID[];
  /** Dónde quedó la pila, de 0 a 100. */
  level?: number;
}
export const NO_SHIFT: Shift = { day: null, moves: [], kept: [] };
/** Cuántas caben hoy con la pila en ese punto: una abajo, todas arriba, y de una en una en el camino. */
export function keepFor(level: number, total: number): number {
  const share = Math.min(1, Math.max(0, (level - LEVEL.low) / (LEVEL.high - LEVEL.low)));
  return total > 0 ? 1 + Math.round(share * (total - 1)) : 0;
}

export const readAnchors = (raw: unknown): ReadonlySet<UUID> => new Set(Array.isArray(raw) ? raw.filter((id): id is UUID => typeof id === 'string') : []);

/** Lo guardado, si es de hoy. Tolera un dato dañado o de otra versión. */
export function readShift(raw: unknown, today: LocalDate): Shift {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Shift, unknown>>;
  if (s.day !== today || !Array.isArray(s.moves) || !Array.isArray(s.kept)) return { ...NO_SHIFT, day: today };
  const moves = (s.moves as Partial<Move>[]).filter((m): m is Move => typeof m?.id === 'string' && typeof m.to === 'string' && (m.from === null || typeof m.from === 'string'));
  const level = typeof s.level === 'number' && s.level >= 0 && s.level <= 100 ? { level: s.level } : {};
  return { day: today, moves, kept: s.kept.filter((id): id is UUID => typeof id === 'string'), ...level };
}

/** Las que siguen donde la pila las puso. Si la persona cambió la fecha, la borró o la hizo, ya es asunto suyo. */
export function standing(shift: Shift, items: Item[], logs: ItemLog[]): Move[] {
  const done = new Set(logs.filter((l) => l.deleted_at === null).map((l) => l.item_id));
  const byId = new Map(items.map((i) => [i.id, i]));
  return shift.moves.filter((m) => {
    const item = byId.get(m.id);
    return item?.kind === 'task' && item.deleted_at === null && item.due_on === m.to && !done.has(m.id);
  });
}
/** Todo como estaba antes de mover. */
export const unmoved = (items: Item[], moves: Move[]): Item[] => {
  const back = new Map(moves.map((m) => [m.id, m.from]));
  return items.map((i) => (i.kind === 'task' && back.has(i.id) ? { ...i, due_on: back.get(i.id)! } : i));
};

/**
 * Qué tareas pasan a mañana con la pila en ese punto. Salen de a una, empezando por la menos urgente. No se mueven lo
 * innegociable, la misión, los hábitos (vuelven solos cuando les toca) ni lo que la persona trajo de vuelta. Las fechas importantes no son tareas: tampoco.
 */
export function shiftFor(p: { items: Item[]; logs: ItemLog[]; day: Pick<DayState, 'mission_id'> | undefined; shift: Shift; energy: Energy; level?: number; anchors?: ReadonlySet<UUID>; skipped?: readonly string[]; today: LocalDate }): Move[] {
  const items = unmoved(p.items, standing(p.shift, p.items, p.logs));
  const { offered } = splitMission(pendingOn(items, p.logs, p.today), p.day?.mission_id ?? null);
  const order = byUrgency(offered, p.skipped, p.anchors);
  // Lo que queda más allá del cupo; un paso de la pila suma como mucho un lugar, así que sale de a una.
  const beyond = order.slice(keepFor(p.level ?? LEVEL[p.energy], order.length));
  const leaving = beyond.filter((i) => i.kind === 'task' && !p.shift.kept.includes(i.id) && !p.anchors?.has(i.id));
  const to = addDays(p.today, 1);
  return leaving.map((item) => ({ id: item.id, from: item.due_on, to }));
}
