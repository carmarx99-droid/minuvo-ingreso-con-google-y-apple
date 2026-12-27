import { useMemo, useState } from 'react';
import { repo } from '../../data/store.ts';
import { addDays, weekdayOf, weekOf, weekPlan, type Item, type LocalDate } from '../../domain/index.ts';
import { dateRange, es, nearDay, shortDay } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { BackIcon, ForwardIcon, NextDayIcon, PlusIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';
import type { CalendarProps } from './Calendar.tsx';

const t = es.calendar;
const FEW = 5;

/** La semana de un vistazo, para mover una tarea de un día a otro en un toque. */
export function WeekPlan({ today, data, onDate, onItem }: CalendarProps) {
  const { notify, run } = useShell();
  const [at, setAt] = useState(today);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const { days, loose, done, left } = useMemo(() => weekPlan(data, at, today), [data, at, today]);
  const [from, to] = [days[0]!.day, days[6]!.day];
  const here = weekOf(today).includes(at);

  const move = (item: Item, day: LocalDate) => run(async () => {
    const before = item.due_on;
    await repo.editItem(item.id, { due_on: day });
    setOpen(null);
    notify(t.movedTo(nearDay(day, today)), () => run(() => repo.editItem(item.id, { due_on: before })));
  });
  const task = (item: Item, day: LocalDate | null) => {
    const base = day === null || day < today ? today : day;
    const next = day === null ? null : addDays(base, 1);
    return (
      <Row key={item.id} title={item.title} expanded={open === item.id} onOpen={() => setOpen(open === item.id ? null : item.id)}
        {...(day !== null && item.due_on !== null && item.due_on < day ? { note: t.fromBefore } : {})}
        {...(next ? { action: <Button kind="text" icon={<NextDayIcon />} label={`${t.moveTo(nearDay(next, today))}: ${item.title}`} onPress={() => move(item, next)} /> } : {})}>
        <span className="note">{t.move}</span>
        <div className="days" role="group" aria-label={t.move}>
          {days.filter((d) => d.day >= today).map((d) => (
            <button key={d.day} type="button" className="day" aria-label={shortDay(d.day)} aria-pressed={d.day === day} onClick={() => move(item, d.day)}>{es.weekdaysShort[weekdayOf(d.day)]}</button>
          ))}
        </div>
        <div className="actions">
          <Button onPress={() => move(item, addDays(base, 7))}>{t.nextWeek}</Button>
          <Button kind="text" onPress={() => onItem(item)}>{t.open}</Button>
        </div>
      </Row>
    );
  };

  return (
    <>
      <section>
        <div className="month">
          <Button kind="text" icon={<BackIcon />} label={t.weekBefore} onPress={() => setAt(addDays(at, -7))} />
          <h2>{dateRange(from, to)}</h2>
          <Button kind="text" icon={<ForwardIcon />} label={t.weekAfter} onPress={() => setAt(addDays(at, 7))} />
        </div>
        <p className="note week-sum">{t.weekSum(done, left)}</p>
        {!here && <Button kind="text" onPress={() => setAt(today)}>{t.goThisWeek}</Button>}
      </section>
      <section className="week-plan">
        {days.map(({ day, dates, tasks, done: finished, habits }) => (
          <div key={day} className="week-day" data-today={day === today || undefined} data-past={day < today || undefined}>
            <div className="head-line">
              <h3>{shortDay(day)}</h3>
              {day <= today && habits.all > 0 && <span className="note">{t.habitsDone(habits.done, habits.all)}</span>}
              {day > today && <Button kind="text" icon={<PlusIcon />} label={`${t.add}: ${shortDay(day)}`} onPress={() => onDate(null, day)} />}
            </div>
            {dates.length + tasks.length + finished.length > 0 && (
              <ul className="group">
                {dates.map((d) => <Row key={d.id} icon={<i className="cal-dot" />} title={d.title} {...(d.at_time ? { value: d.at_time } : {})} onOpen={() => onDate(d, day)} />)}
                {tasks.map((item) => task(item, day))}
                {finished.map((item) => <Row key={item.id} title={item.title} value={t.finished} onOpen={() => onItem(item)} />)}
              </ul>
            )}
          </div>
        ))}
      </section>
      {loose.length > 0 && (
        <section>
          <h2 className="quiet-head">{t.loose}</h2>
          <ul className="group">{(all ? loose : loose.slice(0, FEW)).map((item) => task(item, null))}</ul>
          {!all && loose.length > FEW && <Button kind="text" onPress={() => setAll(true)}>{t.more(loose.length - FEW)}</Button>}
        </section>
      )}
    </>
  );
}
