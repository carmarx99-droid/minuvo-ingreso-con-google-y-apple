import { useMemo, useState } from 'react';
import { suggestMicro } from '../../content/library.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import {
  addMonths, agendaOf, datesOn, indexPast, monthGrid, monthOf, pixelOf, scoreOf, upcoming,
  type DateMark, type Item, type LocalDate,
} from '../../domain/index.ts';
import { estricto } from '../../i18n/estricto.ts';
import { es, longDate, longMonth, plainDate, shortDay } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { BackIcon, ForwardIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { AddToCalendar } from '../AddToCalendar.tsx';
import { useShell } from '../shared.ts';
import { WeekPlan } from './WeekPlan.tsx';

const t = es.calendar;
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const FEW = 4;

export interface CalendarProps {
  today: LocalDate;
  data: AppData;
  onDate: (mark: DateMark | null, day: LocalDate) => void;
  onItem: (item: Item) => void;
}

const VIEWS = [['month', t.month], ['week', t.week]] as const;

/** Módulo «Calendario»: el mes y todo lo de un día, o la semana para reacomodar tareas. */
export function Calendar(props: CalendarProps) {
  const [view, setView] = useState<'month' | 'week'>('month');
  return (
    <main className="page">
      <Segments label={t.view} options={VIEWS} value={view} onChange={setView} />
      {view === 'month' ? <MonthPlan {...props} /> : <WeekPlan {...props} />}
    </main>
  );
}

function MonthPlan({ today, data, onDate, onItem }: CalendarProps) {
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(monthOf(today));
  const [all, setAll] = useState(false);
  const index = useMemo(() => indexPast(data), [data]);
  const next = useMemo(() => upcoming(data.dates, today), [data.dates, today]);
  const waiting = useMemo(() => {
    const done = new Set(data.logs.map((l) => l.item_id));
    return data.items.filter((i) => i.kind === 'task' && i.due_on !== null && !done.has(i.id));
  }, [data]);
  const go = (n: number) => { const to = addMonths(month, n); setMonth(to); setPicked(to === monthOf(today) ? today : `${to}-01`); };

  const cell = (day: LocalDate) => {
    const dates = datesOn(data.dates, day).length;
    const tasks = waiting.filter((i) => i.due_on === day).length;
    const { level } = pixelOf(index, 'all', day, today);
    const { done, planned } = scoreOf(index, day);
    const label = [shortDay(day), day === today && t.today, dates > 0 && t.dates(dates), tasks > 0 && t.tasks(tasks), level > 0 && es.year.share(done, planned)].filter(Boolean).join(', ');
    return (
      <button key={day} type="button" className="cal-day" aria-label={label} aria-pressed={day === picked} data-today={day === today || undefined} onClick={() => setPicked(day)}>
        <span className="cal-n">{Number(day.slice(8))}</span>
        <span className="cal-marks">{dates + tasks > 0 && <i data-date />}{level > 0 && <i data-level={level} />}</span>
      </button>
    );
  };

  return (
    <>
      <section>
        <div className="month">
          <Button kind="text" icon={<BackIcon />} label={t.before} onPress={() => go(-1)} />
          <h2>{longMonth(month)}</h2>
          <Button kind="text" icon={<ForwardIcon />} label={t.after} onPress={() => go(1)} />
        </div>
        <div className="card cal">
          <div className="cal-week" aria-hidden="true">{WEEK.map((d) => <span key={d}>{es.weekdaysShort[d]}</span>)}</div>
          <div className="cal-grid" role="group" aria-label={t.grid}>
            {monthGrid(month).map((day, i) => (day ? cell(day) : <span key={i} />))}
          </div>
        </div>
        <div className="legend note" aria-hidden="true">
          <span><i data-date />{t.legendDate}</span>
          <span><i data-level="4" />{t.legendDone}</span>
        </div>
        {month !== monthOf(today) && <Button kind="text" onPress={() => { setMonth(monthOf(today)); setPicked(today); }}>{t.goToday}</Button>}
      </section>
      <Day day={picked} today={today} data={data} onDate={onDate} onItem={onItem} />
      <section>
        <h2 className="quiet-head">{t.upcoming}</h2>
        {next.length === 0 ? <p className="note">{t.none}</p> : (
          <ul className="group">
            {(all ? next : next.slice(0, FEW)).map(({ mark, day, left }) => (
              <Row key={mark.id} title={mark.title} note={plainDate(day, today)} value={t.in(left)} onOpen={() => onDate(mark, day)} />
            ))}
          </ul>
        )}
        {!all && next.length > FEW && <Button kind="text" onPress={() => setAll(true)}>{t.more(next.length - FEW)}</Button>}
      </section>
    </>
  );
}

/** Lo de un día. En los que ya pasaron se puede marcar lo que se olvidó. */
function Day({ day, today, data, onDate, onItem }: CalendarProps & { day: LocalDate }) {
  const { notify, run } = useShell();
  const { dates, mission, tasks, habits } = useMemo(() => agendaOf(data, day, today), [data, day, today]);
  const past = day <= today;
  const row = ({ item, done }: { item: Item; done: boolean }, note?: string) => (
    <Row key={item.id} title={item.title} {...(note ? { note } : {})} onOpen={() => onItem(item)}
      {...(past && data.strict && day < today ? { value: done ? estricto.record.done : estricto.record.missed } : past ? {
        check: {
          checked: done,
          onChange: () => run(async () => {
            await (done ? repo.unmark(item.id, day) : repo.mark(item.id, 'full', day));
            if (!done) notify(es.today.marked, () => run(() => repo.unmark(item.id, day)));
          }),
        },
      } : {})} />
  );
  const rows = [...dates, ...(mission ? [mission] : []), ...tasks, ...(past ? habits : [])];
  return (
    <section aria-label={longDate(day)}>
      <h2 className="cal-title">{longDate(day)}</h2>
      {rows.length > 0 && (
        <ul className="group">
          {dates.map((d) => (
            <Row key={d.id} icon={<i className="cal-dot" />} title={d.title} {...(d.yearly ? { note: t.yearly } : {})} {...(d.at_time ? { value: d.at_time } : {})} onOpen={() => onDate(d, day)} />
          ))}
          {mission && row(mission, t.mission)}
          {tasks.map((x) => row(x, t.task))}
          {past && habits.map((x) => row(x))}
        </ul>
      )}
      {!past && habits.length > 0 && <p className="note">{t.willDo(habits.map((h) => h.item.title))}</p>}
      {rows.length === 0 && (past || habits.length === 0) && <p className="note">{t.empty}</p>}
      {!data.strict && day < today && habits.some((h) => !h.done) && <p className="note">{t.forgot}</p>}
      <div className="actions"><Button onPress={() => onDate(null, day)}>{t.add}</Button></div>
    </section>
  );
}

const KINDS = [['date', t.isDate], ['task', t.isTask]] as const;

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function DateEditor({ mark, day, draft, connectors, onClose }: {
  mark: DateMark | null; day: LocalDate;
  /** Lo que ya se entendió de una frase. */
  draft?: Pick<DateMark, 'title' | 'at_time' | 'yearly'> | undefined;
  connectors: boolean; onClose: () => void;
}) {
  const { notify, run } = useShell();
  const [kind, setKind] = useState<'date' | 'task'>('date');
  const [title, setTitle] = useState((mark ?? draft)?.title ?? '');
  const [on, setOn] = useState(mark?.on_date ?? day);
  const [at, setAt] = useState((mark ?? draft)?.at_time ?? '');
  const [yearly, setYearly] = useState((mark ?? draft)?.yearly ?? false);
  const [tried, setTried] = useState(false);
  const task = kind === 'task';

  const save = () => {
    setTried(true);
    if (!title.trim() || !on) return;
    run(async () => {
      if (task) await repo.addTask({ title, micro_action: suggestMicro(title), due_on: on });
      else await repo.saveDate({ title, on_date: on, at_time: at || null, yearly, ...(mark ? { id: mark.id } : {}) });
      onClose();
      notify(task ? t.savedTask : t.saved);
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      {!mark && (
        <div className="field">
          <span className="field-name">{t.kind}</span>
          <Segments label={t.kind} options={KINDS} value={kind} onChange={setKind} />
          <p className="note">{task ? t.taskNote : t.dateNote}</p>
        </div>
      )}
      <Field label={t.name} placeholder={task ? t.taskExample : t.nameExample} value={title} onChange={setTitle} maxLength={80} enterKeyHint="done"
        {...(tried && !title.trim() ? { error: t.nameMissing } : {})} />
      <Field label={t.day} type="date" value={on} onChange={setOn} {...(tried && !on ? { error: t.dayMissing } : {})} />
      {!task && (
        <>
          <Field label={t.time} type="time" value={at} onChange={setAt} />
          <ul className="group ideas" data-settings><Row title={t.repeat} check={{ checked: yearly, onChange: setYearly }} /></ul>
        </>
      )}
      <Button kind="primary" wide submit>{es.save}</Button>
      {connectors && mark && on && title.trim() && <AddToCalendar event={{ uid: mark.id, title, day: on, time: at || null, yearly }} />}
      {mark && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const undo = await repo.removeDate(mark.id);
            onClose();
            notify(t.removed, () => run(undo));
          })}>{es.editor.remove}</Button>
        </div>
      )}
    </form>
  );
}
