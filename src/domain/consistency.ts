import { addDays } from './dates.ts';
import type { Habit, ItemLog, LocalDate } from './model.ts';
import { roleOn } from './schedule.ts';

export const WINDOW_DAYS = 30;

export interface Consistency {
  done: number;
  planned: number;
  /** null: todavía no hay nada que medir. */
  ratio: number | null;
}

type HabitRule = Pick<Habit, 'id' | 'history' | 'deleted_at'>;

/**
 * Días cumplidos sobre días esperados en los últimos 30.
 * - Hacer el micro vale igual que la versión completa.
 * - Un descanso elegido, una pausa y un día sin nada programado no cuentan.
 * - Hoy no resta mientras no termine.
 * - Hacerlo en un día libre suma.
 *
 * Con varios hábitos, el día se cumple con uno solo: en un día de energía baja
 * la app muestra una única acción, y hacerla tiene que bastar.
 */
export function consistency(
  habits: HabitRule[],
  logs: ItemLog[],
  rested: ReadonlySet<LocalDate>,
  today: LocalDate,
): Consistency {
  const active = habits.filter((h) => h.deleted_at === null);
  const ids = new Set(active.map((h) => h.id));
  const doneDays = new Set(
    logs.filter((l) => l.deleted_at === null && ids.has(l.item_id)).map((l) => l.local_date),
  );
  let done = 0;
  let planned = 0;
  for (let i = 0; i < WINDOW_DAYS; i++) {
    const day = addDays(today, -i);
    if (doneDays.has(day)) {
      done++;
      planned++;
    } else if (day !== today && !rested.has(day) && active.some((h) => roleOn(h, day) === 'planned')) {
      planned++;
    }
  }
  return { done, planned, ratio: planned === 0 ? null : done / planned };
}
