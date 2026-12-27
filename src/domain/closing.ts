import { addDays } from './dates.ts';
import type { LocalDate, LocalTime } from './model.ts';

export const CLOSING_FROM: LocalTime = '19:00';
/** Pasada la medianoche y hasta esta hora, se cierra el día anterior. */
export const NIGHT_ENDS: LocalTime = '03:00';

/** Qué día se puede cerrar a esta hora; null si todavía no toca. */
export function closingDay(time: LocalTime, today: LocalDate, from: LocalTime): LocalDate | null {
  if (time < NIGHT_ENDS) return addDays(today, -1);
  return time >= from ? today : null;
}
