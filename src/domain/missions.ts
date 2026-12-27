import type { LocalDate } from './model.ts';
import type { ModuleId } from './modules.ts';

/** Lo que se sabe de un día para medir sus misiones. */
export interface DayFacts {
  /** Hábitos y tareas hechos, y los que quedan. */
  done: number;
  pending: number;
  lowEnergy: boolean;
  rested: boolean;
  missionDone: boolean;
  focusMinutes: number;
  breathed: boolean;
  routines: number;
  pathSteps: number;
  reviewed: number;
  /** Tarjetas que ya tocaban al empezar el día, repasadas o no. */
  cardsToday: number;
  closed: boolean;
}

interface Rule {
  id: string;
  /** Solo se propone con este módulo encendido. Sin módulo, siempre. */
  module?: ModuleId;
  /** Cuánto pide; 0 la deja fuera de ese día. */
  goal: (f: DayFacts) => number;
  have: (f: DayFacts) => number;
}
/** Ninguna pide días seguidos ni más de lo que la persona puede hacer hoy. */
const RULES = [
  { id: 'actions', goal: (f) => Math.min(f.lowEnergy ? 1 : 2, f.done + f.pending), have: (f) => f.done },
  { id: 'mission', module: 'mission', goal: () => 1, have: (f) => Number(f.missionDone) },
  { id: 'focus', module: 'timer', goal: () => 10, have: (f) => f.focusMinutes },
  { id: 'breathe', module: 'breathe', goal: () => 1, have: (f) => Number(f.breathed) },
  { id: 'routine', module: 'routines', goal: () => 1, have: (f) => f.routines },
  { id: 'path', module: 'paths', goal: () => 1, have: (f) => f.pathSteps },
  { id: 'review', module: 'review', goal: (f) => Math.min(5, f.cardsToday), have: (f) => f.reviewed },
  { id: 'closing', module: 'closing', goal: () => 1, have: (f) => Number(f.closed) },
] as const satisfies readonly Rule[];
export type QuestId = (typeof RULES)[number]['id'];
export const QUESTS_A_DAY = 3;

export interface Quest {
  id: QuestId;
  goal: number;
  have: number;
  done: boolean;
}
const hash = (text: string) => [...text].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/**
 * Hasta tres, siempre de módulos encendidos. Salen de la fecha: no cambian durante el día
 * y son las mismas en todos los teléfonos.
 */
export function questsOf(today: LocalDate, active: ReadonlySet<ModuleId>, facts: DayFacts): Quest[] {
  if (facts.rested) return [];
  const rules: readonly (Rule & { id: QuestId })[] = RULES;
  const open = rules.filter((r) => (!r.module || active.has(r.module)) && r.goal(facts) > 0);
  const [always, others] = [open.filter((r) => !r.module), open.filter((r) => r.module)];
  others.sort((a, b) => hash(today + a.id) - hash(today + b.id));
  return [...always, ...others].slice(0, QUESTS_A_DAY).map((r) => {
    const goal = r.goal(facts);
    const have = Math.min(goal, Math.floor(r.have(facts)));
    return { id: r.id, goal, have, done: have >= goal };
  });
}
export const questsDone = (quests: Quest[]): boolean => quests.length > 0 && quests.every((q) => q.done);

/* ---------- Postales ---------- */
/** El orden no importa; el `id` se guarda: no renombrarlo. */
export const POSTCARDS = [
  'lighthouse', 'mountain', 'desert', 'lake', 'forest', 'volcano', 'aurora', 'waterfall', 'city', 'beach', 'moon', 'garden',
] as const;
export type PostcardId = (typeof POSTCARDS)[number];

/** La que llega hoy: primero las que faltan; con el álbum completo, vuelve a la menos visitada. */
export function postcardFor(today: LocalDate, owned: ReadonlyMap<PostcardId, number>): PostcardId {
  const least = Math.min(...POSTCARDS.map((p) => owned.get(p) ?? 0));
  const open = POSTCARDS.filter((p) => (owned.get(p) ?? 0) === least);
  return open[hash(today) % open.length]!;
}
