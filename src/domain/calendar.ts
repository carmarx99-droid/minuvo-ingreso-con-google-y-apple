import { addDays, daysBetween, weekdayOf } from './dates.ts';
import { addMonths, type Month } from './focus.ts';
import type { DateMark, DayState, Habit, Item, ItemLog, LocalDate } from './model.ts';
import { roleOn } from './schedule.ts';

/** Semanas completas, de lunes a domingo. null: ese lugar es de otro mes. */
export function monthGrid(month: Month): (LocalDate | null)[] {
  const first: LocalDate = `${month}-01`;
  const length = daysBetween(first, `${addMonths(month, 1)}-01`);
  const before = (weekdayOf(first) + 6) % 7;
  const cells: (LocalDate | null)[] = [...Array<null>(before).fill(null), ...Array.from({ length }, (_, i) => addDays(first, i))];
  return [...cells, ...Array<null>((7 - (cells.length % 7)) % 7).fill(null)];
}

type Mark = Pick<DateMark, 'on_date' | 'yearly'>;
/** El mismo día en otro año. Un 29 de febrero se celebra el 28 cuando no hay 29. */
function inYear(day: LocalDate, year: number): LocalDate {
  const same: LocalDate = `${String(year).padStart(4, '0')}${day.slice(4)}`;
  return day.endsWith('-02-29') && addDays(`${same.slice(0, 7)}-28`, 1) !== same ? `${same.slice(0, 7)}-28` : same;
}
/** Una fecha que se repite cuenta desde el año en que se puso. */
export const occursOn = (mark: Mark, day: LocalDate): boolean =>
  mark.on_date === day || (mark.yearly && day > mark.on_date && inYear(mark.on_date, Number(day.slice(0, 4))) === day);

/** Cuándo vuelve a pasar, desde hoy; null si ya pasó y no se repite. */
export function nextOn(mark: Mark, today: LocalDate): LocalDate | null {
  if (mark.on_date >= today) return mark.on_date;
  if (!mark.yearly) return null;
  const year = Number(today.slice(0, 4));
  const here = inYear(mark.on_date, year);
  return here >= today ? here : inYear(mark.on_date, year + 1);
}
const byHour = (a: Pick<DateMark, 'at_time' | 'title'>, b: Pick<DateMark, 'at_time' | 'title'>) =>
  (a.at_time ?? '').localeCompare(b.at_time ?? '') || a.title.localeCompare(b.title);
export const datesOn = <T extends DateMark>(marks: T[], day: LocalDate): T[] => marks.filter((m) => occursOn(m, day)).sort(byHour);

/** Lo que viene, de lo más cercano a lo más lejano. */
export function upcoming<T extends DateMark>(marks: T[], today: LocalDate): { mark: T; day: LocalDate; left: number }[] {
  return marks
    .flatMap((mark) => {
      const day = nextOn(mark, today);
      return day === null ? [] : [{ mark, day, left: daysBetween(today, day) }];
    })
    .sort((a, b) => a.left - b.left || byHour(a.mark, b.mark));
}

export interface Agenda {
  dates: DateMark[];
  mission: { item: Item; done: boolean } | null;
  /** Las que tienen esa fecha y las que se terminaron ese día. */
  tasks: { item: Item; done: boolean }[];
  /** Los que tocan. En días pasados y hoy, también los hechos sin que tocaran y los de «cuando quieras». */
  habits: { item: Habit; done: boolean }[];
}
/** Todo lo de un día. `allItems` incluye lo quitado: lo que ya se hizo sigue en su día. */
export function agendaOf(p: { allItems: Item[]; logs: ItemLog[]; days: DayState[]; dates: DateMark[] }, day: LocalDate, today: LocalDate): Agenda {
  const done = new Set(p.logs.filter((l) => l.local_date === day).map((l) => l.item_id));
  const ever = new Set(p.logs.map((l) => l.item_id));
  const missionId = p.days.find((d) => d.local_date === day)?.mission_id ?? null;
  const row = <T extends Item>(item: T) => ({ item, done: done.has(item.id) });
  const live = p.allItems.filter((i) => i.deleted_at === null || done.has(i.id));
  const mission = live.find((i) => i.id === missionId);
  return {
    dates: datesOn(p.dates, day),
    mission: mission ? row(mission) : null,
    tasks: live.filter((i) => i.kind === 'task' && i.id !== missionId && (done.has(i.id) || (i.due_on === day && !ever.has(i.id)))).map(row),
    habits: live.flatMap((i) => {
      if (i.kind !== 'habit' || i.id === missionId) return [];
      const role = roleOn(i, day);
      return done.has(i.id) || role === 'planned' || (role === 'free' && day <= today) ? [row(i)] : [];
    }),
  };
}

/** La semana de ese día, de lunes a domingo. */
export const weekOf = (day: LocalDate): LocalDate[] => {
  const monday = addDays(day, -((weekdayOf(day) + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};
export interface WeekDay {
  day: LocalDate;
  dates: DateMark[];
  /** Por hacer. Lo que quedó de antes aparece hoy, igual que en la pestaña Hoy, y ya no en su día. */
  tasks: Item[];
  done: Item[];
  habits: { done: number; all: number };
}
/** La semana de un vistazo. Las tareas sin día van aparte, para poder ponerles uno. */
export function weekPlan(p: Parameters<typeof agendaOf>[0], day: LocalDate, today: LocalDate): { days: WeekDay[]; loose: Item[]; done: number; left: number } {
  const ever = new Set(p.logs.map((l) => l.item_id));
  const open = p.allItems.filter((i) => i.deleted_at === null && i.kind === 'task' && i.paused_at === null && !ever.has(i.id));
  const days = weekOf(day).map((d): WeekDay => {
    const { dates, mission, tasks, habits } = agendaOf(p, d, today);
    const all = [...(mission ? [mission] : []), ...tasks];
    const late = d === today ? open.filter((i) => i.due_on !== null && i.due_on < today && i.id !== mission?.item.id) : [];
    return {
      day: d, dates,
      tasks: d < today ? [] : [...late, ...all.filter((x) => !x.done && x.item.kind === 'task').map((x) => x.item)],
      done: all.filter((x) => x.done).map((x) => x.item),
      habits: { done: habits.filter((h) => h.done).length, all: habits.length },
    };
  });
  return {
    days,
    loose: open.filter((i) => i.due_on === null && !days.some((d) => d.tasks.includes(i))),
    done: days.reduce((n, d) => n + d.done.length + d.habits.done, 0),
    left: days.reduce((n, d) => n + d.tasks.length, 0),
  };
}
