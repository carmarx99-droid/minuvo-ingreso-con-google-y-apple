import type { DoneLevel, Energy, Item, LocalDate } from './model.ts';

const RANK: Record<Energy, number> = { low: 0, medium: 1, high: 2 };

/** Cuántas acciones acompañan a la principal. El resto queda plegado. */
export const EXTRA: Record<Energy, number> = { low: 0, medium: 2, high: 4 };

/** La energía que marca un control de 0 a 100, y dónde queda cada una al volver a abrirlo. */
export const energyOf = (level: number): Energy => (level < 34 ? 'low' : level < 67 ? 'medium' : 'high');
export const LEVEL: Record<Energy, number> = { low: 17, medium: 50, high: 83 };

/** En un día bajo todo se ofrece en micro. Si no, depende de lo que pide el ítem. */
export function sizeFor(item: Pick<Item, 'energy_level'>, today: Energy): DoneLevel {
  return today !== 'low' && RANK[today] >= RANK[item.energy_level] ? 'full' : 'micro';
}

type Plannable = Pick<Item, 'energy_level' | 'position'> & { id?: string; due_on?: LocalDate | null };
const NONE: ReadonlySet<string> = new Set();
/** El día que le puso; lo que no tiene va después de todo. */
const when = (x: Plannable) => x.due_on ?? '9999-99-99';

/**
 * Quién se queda primero en hoy y quién pasa primero a mañana: lo innegociable, lo que tenía fecha (la más vieja antes),
 * lo más liviano y, al final, el orden de la lista. No depende de la pila: así cada paso mueve una sola.
 */
export function byUrgency<T extends Plannable>(pending: T[], skipped: readonly string[] = [], anchors: ReadonlySet<string> = NONE): T[] {
  const turn = (x: T) => (x.id === undefined ? -1 : skipped.indexOf(x.id));
  const fixed = (x: T) => Number(x.id !== undefined && anchors.has(x.id));
  return [...pending].sort((a, b) =>
    fixed(b) - fixed(a) || turn(a) - turn(b) || when(a).localeCompare(when(b)) || RANK[a.energy_level] - RANK[b.energy_level] || a.position - b.position);
}

/**
 * Una acción a la vista. Primero va lo innegociable y lo que la persona puso para un día; después, salvo con energía alta, lo más liviano.
 * `skipped` son las que la persona dejó para después, en ese orden: pasan al final, no desaparecen.
 */
export function planToday<T extends Plannable>(pending: T[], today: Energy, skipped: readonly string[] = [], anchors: ReadonlySet<string> = NONE) {
  const turn = (x: T) => (x.id === undefined ? -1 : skipped.indexOf(x.id));
  const fixed = (x: T) => Number(x.id !== undefined && anchors.has(x.id));
  const sorted = [...pending].sort((a, b) =>
    fixed(b) - fixed(a) ||
    turn(a) - turn(b) ||
    when(a).localeCompare(when(b)) ||
    (today === 'high' ? 0 : RANK[a.energy_level] - RANK[b.energy_level]) ||
    a.position - b.position,
  );
  const cut = 1 + EXTRA[today];
  return { now: sorted[0] ?? null, next: sorted.slice(1, cut), folded: sorted.slice(cut) };
}

/**
 * open: hay algo que ofrecer · won: en un día bajo ya hizo lo suyo · clear: no queda nada
 * rest: eligió descansar · empty: todavía no hay nada guardado para hoy
 */
export type Phase = 'open' | 'won' | 'clear' | 'rest' | 'empty';

export function dayView<T extends Plannable>(day: {
  pending: T[];
  energy: Energy;
  doneToday: number;
  rested: boolean;
  /** Cuántas quiso hacer en un día bajo. Empieza en 1 y sube solo si pide seguir. */
  goal: number;
  skipped?: readonly string[];
  /** Lo innegociable: se ofrece aunque el día ya cuente. */
  anchors?: ReadonlySet<string>;
  /** La fecha: lo puesto para hoy se ofrece aunque el día ya cuente. */
  today: LocalDate;
}): { phase: Phase; now: T | null; next: T[]; folded: T[] } {
  const quiet = (phase: Phase) => ({ phase, now: null, next: [], folded: day.pending });
  if (day.rested) return quiet('rest');
  if (day.pending.length === 0) return quiet(day.doneToday > 0 ? 'clear' : 'empty');
  if (day.energy === 'low' && day.doneToday >= day.goal) {
    const now = day.pending.find((x) => (x.due_on === day.today || (x.id !== undefined && day.anchors?.has(x.id))) && !(x.id !== undefined && day.skipped?.includes(x.id)));
    return now ? { phase: 'open', now, next: [], folded: day.pending.filter((x) => x !== now) } : quiet('won');
  }
  return { phase: 'open', ...planToday(day.pending, day.energy, day.skipped, day.anchors) };
}

/**
 * La misión tiene su propia fila. Solo ocupa el lugar grande cuando es lo único que queda,
 * y entonces la fila desaparece para no repetirla.
 */
export function splitMission<T extends { id: string }>(pending: T[], missionId: string | null): { offered: T[]; row: T | null } {
  const mission = pending.find((x) => x.id === missionId) ?? null;
  const others = pending.filter((x) => x.id !== missionId);
  return mission && others.length === 0 ? { offered: [mission], row: null } : { offered: others, row: mission };
}
