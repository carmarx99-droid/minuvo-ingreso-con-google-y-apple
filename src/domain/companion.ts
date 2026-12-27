import { addDays } from './dates.ts';
import type { ItemLog, LocalDate } from './model.ts';

/** Días activos para cada etapa. Crece con lo acumulado, así que nunca se encoge. */
export const GROWTH = [0, 3, 7, 14, 30] as const;

export interface CompanionState {
  stage: 0 | 1 | 2 | 3 | 4;
  mood: 'calm' | 'happy' | 'rest' | 'wilted';
  /** Florece el día en que haces algo. */
  bloom: boolean;
}

/** `wilted`: se salió de una sesión «Boca abajo» sin esperar. Dura el día; la etapa no baja. */
export function companion(day: { activeDays: number; doneToday: number; rested: boolean; wilted?: boolean }): CompanionState {
  const bloom = day.doneToday > 0 && !day.wilted;
  return {
    stage: GROWTH.findLastIndex((n) => day.activeDays >= n) as CompanionState['stage'],
    mood: day.wilted ? 'wilted' : bloom ? 'happy' : day.rested ? 'rest' : 'calm',
    bloom,
  };
}

export const activeDates = (logs: Pick<ItemLog, 'local_date' | 'deleted_at'>[]): Set<LocalDate> =>
  new Set(logs.filter((l) => l.deleted_at === null).map((l) => l.local_date));

/** Desde cuántos días de los últimos siete se celebra al subir. */
const FEW = 3;
/**
 * Cuántos de los últimos siete días tienen algo hecho, si hoy es un día más que ayer; si no, null.
 * Es una ventana que se mueve: un día en blanco no la devuelve a cero.
 */
export function weekUp(dates: ReadonlySet<LocalDate>, today: LocalDate): number | null {
  const count = (end: LocalDate) => [0, 1, 2, 3, 4, 5, 6].filter((n) => dates.has(addDays(end, -n))).length;
  const now = count(today);
  return now >= FEW && now > count(addDays(today, -1)) ? now : null;
}

/** Lleva dos días o más sin marcar nada, pero ya había empezado antes. */
export function isBack(dates: ReadonlySet<LocalDate>, today: LocalDate): boolean {
  return dates.size > 0 && ![0, -1, -2].some((n) => dates.has(addDays(today, n)));
}
