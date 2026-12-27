import { addDays, daysBetween, localDateOf, localTimeOf } from './dates.ts';
import type { Flower } from './garden.ts';
import type { FocusSession, Item, ItemLog, LocalDate, PathStepDone, UUID } from './model.ts';

/** Días activos que hacen falta para que el resumen diga algo. */
export const RECAP_DAYS = 3;
/** La planta que se parece a la forma de avanzar de la persona. Todas son un elogio: ninguna es mejor que otra. */
export const RECAP_PLANTS = ['sprout', 'oak', 'bamboo', 'cactus', 'sunflower', 'moonflower', 'vine', 'fern'] as const;
export type RecapPlant = (typeof RECAP_PLANTS)[number];

export type RecapSpan = 'month' | 'year';
export interface RecapTime { kind: RecapSpan; from: LocalDate; to: LocalDate }

export interface RecapPast {
  allItems: Item[];
  logs: ItemLog[];
  sessions: FocusSession[];
  pathSteps: PathStepDone[];
}
export interface Recap extends RecapTime {
  actions: number;
  activeDays: number;
  top: { id: UUID; title: string; times: number } | null;
  focus: number;
  sessions: number;
  steps: number;
  /** Las metas que florecieron en ese tiempo. */
  flowers: Flower<{ name: string }>[];
  plant: RecapPlant;
  ready: boolean;
}

/** Los primeros días de un mes o de un año todavía se mira el que acaba de terminar. */
export function spansOf(today: LocalDate): RecapTime[] {
  const month = Number(today.slice(8)) <= 5 ? addDays(`${today.slice(0, 7)}-01`, -1) : today;
  const year = Number(today.slice(0, 4)) - (today.slice(5) <= '01-15' ? 1 : 0);
  return [
    { kind: 'month', from: `${month.slice(0, 7)}-01`, to: month },
    { kind: 'year', from: `${year}-01-01`, to: `${year}-12-31` < today ? `${year}-12-31` : today },
  ];
}

const share = (list: string[], from: string, to: string) => list.filter((t) => t >= from && t < to).length / list.length;

/** Se elige la primera que calce. Sin ánimo ni energía: son datos sensibles y esto se comparte. */
function plantOf(days: LocalDate[], times: string[], focus: number, titles: number): RecapPlant {
  if (days.length < 5) return 'sprout';
  if (focus >= 120 && focus / days.length >= 25) return 'oak';
  if (days.length >= 10 && days.length / (daysBetween(days[0]!, days.at(-1)!) + 1) >= 0.8) return 'bamboo';
  if (days.filter((d, i) => i > 0 && daysBetween(days[i - 1]!, d) > 3).length >= 2) return 'cactus';
  if (times.length >= 5 && share(times, '05:00', '12:00') >= 0.55) return 'sunflower';
  if (times.length >= 5 && share(times, '18:30', '24:00') + share(times, '00:00', '05:00') >= 0.55) return 'moonflower';
  return titles >= 5 ? 'vine' : 'fern';
}

export function recapOf(past: RecapPast, flowers: Flower<{ name: string }>[], span: RecapTime, timeZone: string): Recap {
  const here = (x: { local_date: LocalDate }) => x.local_date >= span.from && x.local_date <= span.to;
  const logs = past.logs.filter(here);
  const work = past.sessions.filter((s) => here(s) && s.kind !== 'breathe');
  const steps = past.pathSteps.filter(here);
  const days = [...new Set([...logs, ...work, ...steps].map((x) => x.local_date))].sort();
  const count = new Map<UUID, number>();
  for (const l of logs) count.set(l.item_id, (count.get(l.item_id) ?? 0) + 1);
  const best = past.allItems.filter((i) => i.kind === 'habit' && (count.get(i.id) ?? 0) >= 2)
    .sort((a, b) => count.get(b.id)! - count.get(a.id)! || a.position - b.position)[0];
  const focus = work.reduce((n, s) => n + Math.floor(s.done_seconds / 60), 0);
  // Lo marcado después, desde el calendario, no dice a qué hora se hizo.
  const times = logs.filter((l) => localDateOf(l.created_at, timeZone) === l.local_date).map((l) => localTimeOf(l.created_at, timeZone));
  return {
    ...span, actions: logs.length, activeDays: days.length,
    top: best ? { id: best.id, title: best.title, times: count.get(best.id)! } : null,
    focus, sessions: work.length, steps: steps.length,
    flowers: flowers.filter((f) => f.on >= span.from && f.on <= span.to),
    plant: plantOf(days, times, focus, count.size), ready: days.length >= RECAP_DAYS,
  };
}
