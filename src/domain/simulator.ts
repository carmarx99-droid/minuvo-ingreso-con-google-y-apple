/** «Tu año con 10 minutos»: a dónde llega algo pequeño que se repite. Son estimaciones, y la app dice con qué cuenta. */
export const SIM = { min: 2, max: 60, start: 10 } as const;
/** Días de cada plazo: un mes, seis meses y un año. */
export const SPANS = { month: 30, half: 182, year: 365 } as const;
export type Span = keyof typeof SPANS;
/** Páginas de un libro corriente. */
export const BOOK = 250;

/** Lo que rinde: tantos `unit` cada tantos minutos. Lo decide la persona. */
export interface Pace { count: number; every: number; unit: string }
/** Lo que alguien quiere hacer un rato cada día. Sin medida se cuenta el tiempo, que siempre es cierto. */
export interface Activity { name: string; measure: Pace | null }

/** Primero lo propio. Las otras dos son guías: se les cambia el nombre y el ritmo. */
export const PLANS = ['own', 'read', 'language'] as const;
export type PlanId = (typeof PLANS)[number];
export const LIMITS = { name: 40, unit: 20, count: 9999, every: 600 } as const;

export interface Outcome {
  hours: number;
  /** Lo que se acumula, en la medida elegida; sin medida, las horas. */
  main: number;
  /** Lo mismo en libros, si lo que se cuenta son páginas. null si todavía no alcanza ni a uno. */
  books: number | null;
}
const tidy = (n: number) => (n < 10 ? Math.round(n * 10) / 10 : n < 1000 ? Math.round(n) : Math.round(n / 10) * 10);

export function simulate(measure: Pace | null, minutes: number, span: Span): Outcome {
  const total = Math.min(SIM.max, Math.max(SIM.min, minutes)) * SPANS[span];
  const hours = tidy(total / 60);
  if (!measure) return { hours, main: hours, books: null };
  const main = (total * measure.count) / measure.every;
  const pages = /^p[aá]ginas?$/i.test(measure.unit.trim());
  return { hours, main: tidy(main), books: (pages && Math.floor(main / BOOK)) || null };
}

const within = (v: unknown, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(max, v) : null);
/** Una medida a medio escribir no cuenta: se siguen mostrando horas. */
export function readPace(raw: unknown): Pace | null {
  const r = raw as Partial<Record<keyof Pace, unknown>> | null;
  if (typeof r !== 'object' || r === null || typeof r.unit !== 'string' || !r.unit.trim()) return null;
  const count = within(r.count, LIMITS.count), every = within(r.every, LIMITS.every);
  return count && every ? { count, every, unit: r.unit.trim().slice(0, LIMITS.unit) } : null;
}
export function readActivity(raw: unknown): Activity | null {
  const r = raw as Partial<Record<keyof Activity, unknown>> | null;
  return typeof r !== 'object' || r === null || typeof r.name !== 'string' ? null : { name: r.name.slice(0, LIMITS.name), measure: readPace(r.measure) };
}
