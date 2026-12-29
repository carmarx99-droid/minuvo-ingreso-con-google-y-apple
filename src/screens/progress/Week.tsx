import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData } from '../../data/hooks.ts';
import {
  activeDates, addDays, bloomOf, companion, featuredWeek, indexPast, plantSize, weekStart, weekView,
  type Habit, type LocalDate, type PlantSize, type Style, type WeekView,
} from '../../domain/index.ts';
import { dateRange, decimal, es, shortDay } from '../../i18n/es.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { BackIcon, ForwardIcon } from '../../ui/icons.tsx';
import { MoodFace } from '../../ui/Mood.tsx';
import { PetName } from '../../ui/PetName.tsx';
import { Plant } from '../../ui/Plant.tsx';

const t = es.week;
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const GOOD = 4;

export interface WeekProps {
  today: LocalDate;
  data: AppData;
  style: Style;
  onAdjust: (habit: Habit) => void;
  onDone: () => void;
  onPlus: () => void;
}

/** Tu semana en un minuto: láminas que se pasan con el dedo o con el botón, sin avance automático. */
export function Week({ today, data, style, onAdjust, onDone, onPlus }: WeekProps) {
  const index = useMemo(() => indexPast(data), [data]);
  const [from, setFrom] = useState(() => featuredWeek(data, today));
  const [at, setAt] = useState(0);
  const track = useRef<HTMLUListElement>(null);
  const week = useMemo(() => weekView(data, index, from, today), [data, index, from, today]);
  const slides = slidesOf(week, data, style, onAdjust);
  // Sin Plus se llega aquí una sola vez, de regalo: la última lámina dice de dónde sale.
  if (data.locked)
    slides.push({ id: 'plus', title: es.nudge.after, body: <><p>{es.nudge.afterNote}</p><Button onPress={onPlus}>{es.nudge.see}</Button></> });
  const here = Math.min(at, slides.length - 1);
  const last = here === slides.length - 1;

  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settled.current), []);
  const show = (n: number) => {
    const list = track.current;
    list?.scrollTo({ left: (n * list.scrollWidth) / slides.length, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    // Si la lámina quedó arriba, fuera de la vista, se vuelve a su comienzo.
    if (list && list.getBoundingClientRect().top < 0) scrollTo(0, 0);
    setAt(n);
  };
  const go = (weeks: number) => {
    setFrom(addDays(from, weeks * 7));
    track.current?.scrollTo({ left: 0, behavior: 'instant' });
    setAt(0);
  };
  const first = index.first === null ? from : weekStart(index.first);

  return (
    <main className="page story">
      <div className="month">
        <Button kind="text" icon={<BackIcon />} label={t.before} disabled={from <= first} onPress={() => go(-1)} />
        <h2>{dateRange(week.from, week.to)}</h2>
        <Button kind="text" icon={<ForwardIcon />} label={t.after} disabled={from >= weekStart(today)} onPress={() => go(1)} />
      </div>
      <div className="story-bars" aria-hidden="true">{slides.map((s, i) => <i key={s.id} data-on={i <= here || undefined} />)}</div>
      <p className="sr-only" role="status">{t.at(here + 1, slides.length, slides[here]!.title)}</p>
      <ul className="story-track" ref={track} tabIndex={0} aria-label={t.title}
        onScroll={(e) => {
          // Se mira dónde quedó cuando deja de moverse, sea por el dedo o por el botón.
          const list = e.currentTarget;
          clearTimeout(settled.current);
          settled.current = setTimeout(() => setAt(Math.round((list.scrollLeft * list.children.length) / list.scrollWidth)), 120);
        }}>
        {slides.map((s) => (
          <li key={s.id} className="slide" data-slide={s.id}>
            {s.figure && <div className="slide-figure">{s.figure}</div>}
            <h3>{s.title}</h3>
            {s.body}
          </li>
        ))}
      </ul>
      <div className="story-go">
        <Button kind="primary" wide onPress={() => (last ? onDone() : show(here + 1))}>{last ? t.ok : t.next}</Button>
        <Button kind="text" disabled={here === 0} onPress={() => show(here - 1)}>{t.prev}</Button>
      </div>
    </main>
  );
}

interface Slide { id: string; title: string; figure?: ReactNode; body?: ReactNode }

/** Solo entra lo que esa semana tuvo, y solo de módulos encendidos. */
function slidesOf(w: WeekView, data: AppData, style: Style, onAdjust: (habit: Habit) => void): Slide[] {
  const { active } = data;
  const slides: Slide[] = [];
  if (w.empty)
    return [{ id: 'empty', title: w.open ? t.fresh : t.empty, figure: <Pet data={data} style={style} rested />, body: <p>{w.open ? t.goingNote : t.emptyNote}</p> }];
  slides.push({
    id: 'all', title: w.actions ? t.actions(w.actions) : t.noActions, figure: <Days week={w} moods={active.has('closing')} />,
    body: w.actions > 0 && <p>{t.inDays(w.activeDays)}</p>,
  });
  if (w.top)
    slides.push({
      id: 'top', title: w.top.habit.title,
      figure: <Plant size={Math.min(5, w.top.done - 1) as PlantSize} bloom={bloomOf(w.top.habit.id)} width={104} />,
      body: <><p>{t.top}. {t.times(w.top.done, w.top.planned)}</p><Letters on={w.top.on} /></>,
    });
  const focused = active.has('timer') || active.has('routines');
  const breaths = active.has('breathe') && w.breaths > 0 ? t.breaths(w.breaths) : null;
  if (focused && w.focus > 0)
    slides.push({
      id: 'focus', title: t.focus(w.focus),
      figure: <div className="slide-plants">{w.sessions.slice(0, 7).map((s) => <Plant key={s.id} size={plantSize(s.done_seconds)} bloom={bloomOf(s.id)} dry={s.dried} width={42} />)}</div>,
      body: <><p>{t.sessions(w.sessions.length)}</p>{breaths && <p>{breaths}</p>}</>,
    });
  else if (breaths) slides.push({ id: 'breathe', title: breaths, figure: <span className="slide-breath" /> });
  const grown = [active.has('paths') && w.pathSteps > 0 && t.steps(w.pathSteps), active.has('review') && w.reviewed > 0 && t.reviewed(w.reviewed)].filter((x) => x !== false);
  if (grown.length)
    slides.push({
      id: 'grow', title: grown[0]!, body: grown[1] && <p>{grown[1]}</p>,
      figure: <div className="slide-steps">{Array.from({ length: Math.min(28, active.has('paths') && w.pathSteps ? w.pathSteps : w.reviewed) }, (_, i) => <i key={i} />)}</div>,
    });
  if (active.has('closing') && w.mood)
    slides.push({
      id: 'mood', title: t.mood(es.closing.moods[Math.round(w.mood.mean) - 1]!), figure: <MoodFace value={Math.round(w.mood.mean)} />,
      body: <><p>{t.moodNote(w.mood.days)}</p>{w.energy && <p>{t.energy(decimal(w.energy.mean))}</p>}</>,
    });
  if (active.has('closing') && w.good.length) slides.push({ id: 'good', title: t.good, body: <Good good={w.good} /> });
  const { tight } = w;
  slides.push(tight
    ? {
        id: 'end', title: t.tight, figure: <Pet data={data} style={style} />,
        body: <><p>{t.tightNote(tight.habit.title, tight.habit.micro_action)}</p><Button onPress={() => onAdjust(tight.habit)}>{t.adjust}</Button></>,
      }
    : { id: 'end', title: w.open ? t.going : t.steady, figure: <Pet data={data} style={style} />, body: <p>{w.open ? t.goingNote : t.steadyNote}</p> });
  return slides;
}

function Pet({ data, style, rested = false }: { data: AppData; style: Style; rested?: boolean }) {
  if (style !== 'companion') return null;
  return <div className="own-pet"><Brote {...companion({ activeDays: activeDates(data.logs).size, doneToday: rested ? 0 : 1, rested })} size={150} /><PetName /></div>;
}

/** Cuánto se hizo cada día y la cara de ese día. Cada columna también se lee como texto. */
function Days({ week, moods }: { week: WeekView; moods: boolean }) {
  const max = Math.max(1, ...week.days.map((d) => d.actions));
  return (
    <ul className="week-days">
      {week.days.map((d, i) => (
        <li key={d.day} data-future={d.future || undefined}>
          <span className="sr-only">{d.future ? `${es.weekdays[WEEK[i]!]}: ${es.year.kinds.future.toLowerCase()}`
            : t.dayActions(es.weekdays[WEEK[i]!]!, d.actions, moods && d.mood ? es.closing.moods[d.mood - 1]! : null, d.rested)}</span>
          <span className="week-n" aria-hidden="true">{d.actions || ''}</span>
          <i style={{ transform: `scaleY(${Math.max(0.04, d.actions / max)})` }} data-on={d.actions > 0 || undefined} aria-hidden="true" />
          <span className="week-letter" aria-hidden="true">{es.weekdaysShort[WEEK[i]!]}</span>
          {moods && <span className="week-mood" aria-hidden="true">{d.mood && <MoodFace value={d.mood} />}</span>}
        </li>
      ))}
    </ul>
  );
}

/** Qué días hizo el hábito. */
const Letters = ({ on }: { on: boolean[] }) => (
  <p className="letters">
    <span className="sr-only">{on.flatMap((x, i) => (x ? es.weekdays[WEEK[i]!]!.toLowerCase() : [])).join(', ')}</span>
    {on.map((x, i) => <i key={i} data-on={x || undefined} aria-hidden="true">{es.weekdaysShort[WEEK[i]!]}</i>)}
  </p>
);

function Good({ good }: { good: WeekView['good'] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="good">
        {(all ? good : good.slice(0, GOOD)).map((g, i) => <li key={i}>{g.text}<span className="note">{shortDay(g.day)}</span></li>)}
      </ul>
      {!all && good.length > GOOD && <Button kind="text" onPress={() => setAll(true)}>{t.goodMore(good.length - GOOD)}</Button>}
    </>
  );
}
