import { addDays } from './dates.ts';
import type { DayState, Energy, Item, ItemLog, LocalDate, UUID } from './model.ts';
import { pendingOn } from './schedule.ts';
import { planToday, splitMission } from './today.ts';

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
}
export const NO_SHIFT: Shift = { day: null, moves: [], kept: [] };
/** Entre cuántos días se reparte lo que no cabe. */
export const AHEAD = 4;

/** Lo guardado, si es de hoy. Tolera un dato dañado o de otra versión. */
export function readShift(raw: unknown, today: LocalDate): Shift {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Shift, unknown>>;
  if (s.day !== today || !Array.isArray(s.moves) || !Array.isArray(s.kept)) return { ...NO_SHIFT, day: today };
  const moves = (s.moves as Partial<Move>[]).filter((m): m is Move => typeof m?.id === 'string' && typeof m.to === 'string' && (m.from === null || typeof m.from === 'string'));
  return { day: today, moves, kept: s.kept.filter((id): id is UUID => typeof id === 'string') };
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
 * Qué tareas pasan a otro día con esa energía. Hoy se queda lo que cabe, empezando por lo que tenía fecha; el resto va
 * al día más libre de los siguientes. Con energía alta no se mueve nada. No se mueven la misión, los hábitos (vuelven
 * solos cuando les toca) ni lo que la persona trajo de vuelta. Las fechas importantes no son tareas: tampoco.
 */
export function shiftFor(p: { items: Item[]; logs: ItemLog[]; day: Pick<DayState, 'mission_id'> | undefined; shift: Shift; energy: Energy; skipped?: readonly string[]; today: LocalDate }): Move[] {
  if (p.energy === 'high') return [];
  const items = unmoved(p.items, standing(p.shift, p.items, p.logs));
  const { offered } = splitMission(pendingOn(items, p.logs, p.today), p.day?.mission_id ?? null);
  const leaving = planToday(offered, p.energy, p.skipped).folded.filter((i) => i.kind === 'task' && !p.shift.kept.includes(i.id));
  const ahead = Array.from({ length: AHEAD }, (_, i) => addDays(p.today, i + 1));
  const load = new Map(ahead.map((d) => [d, items.filter((i) => i.kind === 'task' && i.deleted_at === null && i.paused_at === null && i.due_on === d).length]));
  return leaving.map((item) => {
    const to = ahead.reduce((best, d) => (load.get(d)! < load.get(best)! ? d : best));
    load.set(to, load.get(to)! + 1);
    return { id: item.id, from: item.due_on, to };
  });
}
