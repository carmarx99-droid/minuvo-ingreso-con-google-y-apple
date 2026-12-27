import type { Instant, LocalDate, LocalTime } from './model.ts';

const DAY = 86_400_000;
const toUtc = (d: LocalDate) => Date.parse(`${d}T00:00:00Z`);
const fromUtc = (ms: number): LocalDate => new Date(ms).toISOString().slice(0, 10);

export const addDays = (d: LocalDate, n: number): LocalDate => fromUtc(toUtc(d) + n * DAY);

/** 0 = domingo. */
export const weekdayOf = (d: LocalDate): number => new Date(toUtc(d)).getUTCDay();

/** El día que marca el calendario de la persona en ese instante. */
export function localDateOf(at: Instant, timeZone: string): LocalDate {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(at));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** La hora que marca el reloj de la persona en ese instante. */
export const localTimeOf = (at: Instant, timeZone: string): LocalTime =>
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(at));

/** Días completos entre dos fechas. */
export const daysBetween = (a: LocalDate, b: LocalDate): number => Math.round((toUtc(b) - toUtc(a)) / DAY);
