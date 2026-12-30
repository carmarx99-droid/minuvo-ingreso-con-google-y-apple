import { daysBetween } from './dates.ts';
import type { LocalDate } from './model.ts';
import { isAnchor, type AnchorId } from './reminder.ts';

/**
 * La única tarjeta extra que Hoy puede mostrar, y solo después de haber hecho algo.
 * `tomorrow`: cuándo mañana · `gift`: una semana de Plus de regalo · `year`: ofrecer Plus · `week`: la primera semana.
 */
export type Nudge = 'tomorrow' | 'gift' | 'year' | 'week';
export const FIRST_DAYS = 3, GIFT_AFTER = 3, GIFT_DAYS = 7, WEEK_DAYS = 7;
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

/** La semana de regalo dura siete días contando el que se abrió. */
export function giftOpen(gift: LocalDate | null, today: LocalDate): boolean {
  if (gift === null) return false;
  const since = daysBetween(gift, today);
  return since >= 0 && since < GIFT_DAYS;
}

/** Cuántos días lleva hacia su semana de regalo. null si no aplica: tiene Plus, ya la abrió, ya la puede abrir o todavía no empieza. */
export const towardGift = (activeDays: number, locked: boolean, seen: Seen): number | null =>
  locked && seen.gift === null && activeDays > 0 && activeDays < GIFT_AFTER ? activeDays : null;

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
  const quiet = seen.no !== null && daysBetween(seen.no, today) < QUIET_DAYS;
  if (locked && !quiet && seen.gift === null && activeDays >= GIFT_AFTER) return 'gift';
  if (activeDays <= FIRST_DAYS && !seen.tomorrow) return 'tomorrow';
  if (!settled) return null;
  // Con la semana terminada se ofrece Plus; dentro de ella `locked` es falso y no se ofrece nada.
  if (locked && !quiet && seen.gift !== null && (closed || !giftOpen(seen.gift, today))) return 'year';
  // Camino a su regalo, los días ya se cuentan ahí: una sola cuenta a la vez.
  if (towardGift(activeDays, locked, seen) !== null) return null;
  return activeDays >= 2 && activeDays <= WEEK_DAYS ? 'week' : null;
}
