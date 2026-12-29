import { daysBetween } from './dates.ts';
import type { LocalDate } from './model.ts';
import { isAnchor, type AnchorId } from './reminder.ts';

/**
 * La única tarjeta extra que Hoy puede mostrar, y solo después de haber hecho algo.
 * `tomorrow`: cuándo mañana · `gift`: una semana de regalo · `year`: ofrecer Plus · `week`: la primera semana.
 */
export type Nudge = 'tomorrow' | 'gift' | 'year' | 'week';
export const FIRST_DAYS = 3, GIFT_DAY = 5, WEEK_DAYS = 7;
/** Quien dice «Ahora no» a algo de Plus descansa un mes. */
export const QUIET_DAYS = 30;

export interface Seen {
  anchor: AnchorId | null;
  /** Ya cerró la tarjeta de mañana. */
  tomorrow: boolean;
  /** El día en que abrió su semana de regalo. */
  gift: LocalDate | null;
  /** El último «Ahora no» a algo de Plus. */
  no: LocalDate | null;
}
export const NOTHING_SEEN: Seen = { anchor: null, tomorrow: false, gift: null, no: null };

const day = (v: unknown): LocalDate | null => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : null);
export function readSeen(raw: unknown): Seen {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Seen, unknown>>;
  return { anchor: isAnchor(s.anchor) ? s.anchor : null, tomorrow: s.tomorrow === true, gift: day(s.gift), no: day(s.no) };
}

export interface NudgeFacts {
  today: LocalDate;
  activeDays: number;
  doneToday: number;
  /** El día ya está resuelto. */
  settled: boolean;
  /** Ya contestó el cierre del día. */
  closed: boolean;
  /** Sin Plus. */
  locked: boolean;
}
export function nudgeFor({ today, activeDays, doneToday, settled, closed, locked }: NudgeFacts, seen: Seen): Nudge | null {
  if (doneToday === 0) return null;
  if (activeDays <= FIRST_DAYS && !seen.tomorrow) return 'tomorrow';
  if (!settled) return null;
  const quiet = seen.no !== null && daysBetween(seen.no, today) < QUIET_DAYS;
  if (locked && !quiet && activeDays >= GIFT_DAY) {
    if (seen.gift === null) return 'gift';
    if (closed && seen.gift !== today) return 'year';
  }
  return activeDays >= 2 && activeDays <= WEEK_DAYS ? 'week' : null;
}
