import { memo, useMemo, useRef, useState, type PointerEvent } from 'react';
import type { AppData } from '../../data/hooks.ts';
import {
  addDays, daysBetween, monthOf, pixelsOf, scoreOf, sumPixels, yearOf,
  type Index, type LocalDate, type Pixel, type YearView,
} from '../../domain/index.ts';
import { es, longDate, monthName, percent, shortDay } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { BackIcon, ForwardIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { TurnOnClosing } from './shared.tsx';

const t = es.year;
const VIEWS = [['mood', t.mood], ['habits', t.habits]] as const;
/** Alto y ancho de cada casilla en el dibujo, que después ocupa todo el ancho. */
const [W, H, SIDE] = [10, 12, 8];
const placeOf = (day: LocalDate) => ({ x: (Number(day.slice(8)) - 1) * W, y: (Number(day.slice(5, 7)) - 1) * H });

export function Year({ today, data, index }: { today: LocalDate; data: AppData; index: Index }) {
  // Al empezar todavía no hay cierres: se abre en lo que ya tiene color.
  const [tab, setTab] = useState<'mood' | 'habits'>(() => (data.active.has('closing') && data.days.some((d) => d.mood !== null) ? 'mood' : 'habits'));
  const [one, setOne] = useState('');
  const [year, setYear] = useState(yearOf(today));
  const [picked, setPicked] = useState<LocalDate | null>(null);
  const [months, setMonths] = useState(false);
  const habits = data.items.filter((i) => i.kind === 'habit');
  const habit = habits.some((h) => h.id === one) ? one : '';
  const view = useMemo((): YearView => (tab === 'mood' ? 'mood' : habit ? { habit } : 'all'), [tab, habit]);
  const kind = typeof view === 'object' ? 'habit' : view;
  const pixels = useMemo(() => pixelsOf(index, view, year, today), [index, view, year, today]);

  const first = index.first === null ? year : yearOf(index.first);
  const end = pixels.at(-1)!.day < today ? pixels.at(-1)!.day : today;
  const at = picked === null ? undefined : pixels[daysBetween(pixels[0]!.day, picked)];
  const goYear = (n: number) => { setYear(year + n); setPicked(null); };
  const { count } = sumPixels(pixels);
  const text = count ? t.count[kind](count) : t.blank;

  /** Lo mismo que dice el color, en palabras. */
  const say = (x: Pixel): string => {
    if (x.kind !== 'value') return kind === 'mood' && x.kind === 'none' ? t.noMood : t.kinds[x.kind];
    if (kind === 'mood') return es.closing.moods[x.level - 1]!;
    if (kind === 'habit') return t.done;
    const { done, planned, light } = scoreOf(index, x.day);
    return `${t.share(done, planned)}${light && done < planned ? `. ${t.lightDay}` : ''}`;
  };
  const good = kind === 'mood' && at ? (index.days.get(at.day)?.good_things ?? []) : [];

  return (
    <section>
      <div className="head-line">
        <h2 className="quiet-head">{t.title}</h2>
        {first === yearOf(today) && <span className="note">{year}</span>}
      </div>
      <Segments label={t.what} options={VIEWS} value={tab} onChange={setTab} />
      {tab === 'habits' && habits.length > 1 && (
        <select className="field-input" aria-label={t.which} value={habit} onChange={(e) => setOne(e.target.value)}>
          <option value="">{t.all}</option>
          {habits.map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
        </select>
      )}
      <div className="card year">
        {first < yearOf(today) && (
          <div className="month">
            <Button kind="text" icon={<BackIcon />} label={t.before} disabled={year <= first} onPress={() => goYear(-1)} />
            <h3>{year}</h3>
            <Button kind="text" icon={<ForwardIcon />} label={t.after} disabled={year >= yearOf(today)} onPress={() => goYear(1)} />
          </div>
        )}
        <Grid pixels={pixels} label={t.grid(year, text)} picked={picked} onPick={setPicked} />
        <Legend kind={kind} />
        <div className="year-day">
          <Button kind="text" icon={<BackIcon />} label={t.dayBefore} disabled={picked !== null && picked <= pixels[0]!.day}
            onPress={() => setPicked(picked === null ? end : addDays(picked, -1))} />
          <p role="status">
            {at ? <><b>{say(at)}</b><span className="note">{longDate(at.day)}</span></> : <><b>{text}</b><span className="note">{count ? t.tap : t.first[kind]}</span></>}
          </p>
          <Button kind="text" icon={<ForwardIcon />} label={t.dayAfter} disabled={picked === null || picked >= end} onPress={() => picked && setPicked(addDays(picked, 1))} />
        </div>
        {good.length > 0 && <ul className="good">{good.map((g, i) => <li key={i}>{g}</li>)}</ul>}
      </div>
      {tab === 'mood' && !data.active.has('closing') && <TurnOnClosing data={data} note={t.noClosing} />}
      <Button kind="text" onPress={() => setMonths(!months)}>{months ? t.noMonths : t.months}</Button>
      {months && <Months pixels={pixels} kind={kind} say={say} />}
    </section>
  );
}

const MONTHS = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`);

/** Doce filas de hasta 31 días. Se toca un día o se recorre con el dedo de lado; hacia arriba y abajo mueve la página. */
function Grid({ pixels, label, picked, onPick }: { pixels: Pixel[]; label: string; picked: LocalDate | null; onPick: (day: LocalDate) => void }) {
  const start = useRef<number | null>(null);
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const month = Math.min(11, Math.max(0, Math.floor(((e.clientY - box.top) / box.height) * 12)));
    const row = pixels.filter((x) => Number(x.day.slice(5, 7)) === month + 1 && x.kind !== 'future');
    const n = Math.min(row.length - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 31)));
    if (row[n]) onPick(row[n].day);
  };
  const mark = picked === null ? null : placeOf(picked);
  return (
    <div className="year-grid">
      <div className="year-months" aria-hidden="true">{MONTHS.map((m) => <span key={m}>{monthName(m).charAt(0)}</span>)}</div>
      <svg viewBox={`-1 -1 ${31 * W} ${12 * H}`} role="img" aria-label={label}
        onPointerDown={(e) => { start.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { if (start.current !== null && Math.abs(e.clientX - start.current) > 8) pick(e); }}
        onPointerUp={(e) => { if (start.current !== null) pick(e); start.current = null; }}
        onPointerCancel={() => { start.current = null; }}>
        <Cells pixels={pixels} />
        {mark && <rect className="year-mark" x={mark.x - 1} y={mark.y - 1} width={SIDE + 2} height={SIDE + 4} rx="2.6" />}
      </svg>
    </div>
  );
}
/** Aparte, para que recorrer los días no vuelva a dibujar los 365. */
const Cells = memo(function Cells({ pixels }: { pixels: Pixel[] }) {
  return pixels.map(({ day, kind, level }) => {
    const { x, y } = placeOf(day);
    return kind === 'value' || kind === 'none'
      ? <rect key={day.slice(5)} x={x} y={y} width={SIDE} height={SIDE + 2} rx="2" data-level={level} />
      : <circle key={`${day.slice(5)}-`} cx={x + SIDE / 2} cy={y + SIDE / 2 + 1} r="1.1" />;
  });
});

function Legend({ kind }: { kind: 'mood' | 'all' | 'habit' }) {
  return (
    <div className="legend note">
      {kind === 'habit' ? <span><i data-level="5" />{t.done}</span>
        : <span>{t.low[kind]}{[1, 2, 3, 4, 5].map((n) => <i key={n} data-level={n} />)}{t.high[kind]}</span>}
      <span><i data-level="0" />{kind === 'mood' ? t.noMood : t.kinds.none}</span>
      {kind !== 'mood' && <span><i data-dot />{t.dot}</span>}
    </div>
  );
}

/** El mismo año para leerlo: cada mes con su resumen y sus días. */
function Months({ pixels, kind, say }: { pixels: Pixel[]; kind: 'mood' | 'all' | 'habit'; say: (x: Pixel) => string }) {
  const [open, setOpen] = useState<string | null>(null);
  const lived = pixels.filter((x) => x.kind !== 'before' && x.kind !== 'future');
  const months = [...new Set(lived.map((x) => monthOf(x.day)))].reverse();
  const value = (list: Pixel[]) => {
    const { count, of, mean } = sumPixels(list);
    if (kind === 'habit') return t.monthHabit(count, of);
    if (mean === null || count === 0) return kind === 'mood' ? t.noMood : t.kinds.none;
    return kind === 'mood' ? t.monthMood(count, es.closing.moods[Math.round(mean) - 1]!) : t.monthAll(count, percent(mean));
  };
  return (
    <ul className="group">
      {months.map((m) => {
        const list = lived.filter((x) => monthOf(x.day) === m);
        return (
          <Row key={m} title={monthName(m)} value={value(list)} expanded={open === m} onOpen={() => setOpen(open === m ? null : m)}>
            <dl className="days-text">
              {list.map((x) => <div key={x.day}><dt>{shortDay(x.day)}</dt><dd>{say(x)}</dd></div>)}
            </dl>
          </Row>
        );
      })}
    </ul>
  );
}
