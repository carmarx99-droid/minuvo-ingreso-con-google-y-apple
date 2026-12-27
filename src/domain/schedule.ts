import { weekdayOf } from './dates.ts';
import type { Habit, Instant, Item, ItemLog, LocalDate, ScheduleStep, UUID } from './model.ts';

/** planned: se espera ese día · free: se ofrece sin exigirse · off: no aparece. */
export type DayRole = 'planned' | 'free' | 'off';

export function roleOn(habit: Pick<Habit, 'history'>, day: LocalDate): DayRole {
  const step = habit.history.findLast((s) => s.from <= day);
  if (!step || step.paused) return 'off';
  if (step.weekdays === null) return 'free';
  return step.weekdays.includes(weekdayOf(day)) ? 'planned' : 'off';
}

const tidy = (days: number[] | null) =>
  days === null || days.length === 0 ? null : [...new Set(days)].sort((a, b) => a - b);

const sameRule = (a: ScheduleStep, b: ScheduleStep) =>
  a.paused === b.paused && JSON.stringify(a.weekdays) === JSON.stringify(b.weekdays);

/** Cambia los días o pausa un hábito desde hoy, sin tocar lo ya vivido. */
export function changeSchedule(
  habit: Habit,
  change: { weekdays?: number[] | null; paused?: boolean },
  today: LocalDate,
  now: Instant,
): Habit {
  const weekdays = tidy(change.weekdays === undefined ? habit.weekdays : change.weekdays);
  const paused = change.paused ?? habit.paused_at !== null;
  const past = habit.history.filter((s) => s.from < today);
  const step: ScheduleStep = { from: today, weekdays, paused };
  const last = past.at(-1);
  return {
    ...habit,
    weekdays,
    paused_at: paused ? (habit.paused_at ?? now) : null,
    history: last && sameRule(last, step) ? past : [...past, step],
  };
}

const live = (x: { deleted_at: Instant | null }) => x.deleted_at === null;

/** Lo que falta ese día. Una tarea con fecha aparece cuando llega; si se pasó, sigue ahí sin marca de vencida. */
export function pendingOn(items: Item[], logs: ItemLog[], day: LocalDate): Item[] {
  const doneToday = new Set<UUID>();
  const doneEver = new Set<UUID>();
  for (const log of logs.filter(live)) {
    doneEver.add(log.item_id);
    if (log.local_date === day) doneToday.add(log.item_id);
  }
  return items.filter((item) => {
    if (!live(item)) return false;
    if (item.kind === 'habit') return roleOn(item, day) !== 'off' && !doneToday.has(item.id);
    return item.paused_at === null && !doneEver.has(item.id) && (item.due_on === null || item.due_on <= day);
  });
}
