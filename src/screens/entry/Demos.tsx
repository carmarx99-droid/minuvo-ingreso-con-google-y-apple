import { useEffect, useState } from 'react';
import { LIBRARY } from '../../content/library.ts';
import type { Sound } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { simulator } from '../../i18n/simulator.ts';
import { play, prepare, silence, useSound } from '../../session/sound.ts';
import { BoltIcon, CalendarIcon, CardsIcon, CheckIcon, PiecesIcon } from '../../ui/icons.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Ring } from '../../ui/Ring.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { Simulator } from '../../ui/Simulator.tsx';
import { useThumb } from '../../ui/thumb.ts';

const t = es.entry.tour;
export interface DemoProps {
  /** Es la lámina que se ve. */
  active: boolean;
  /** Algo salió bien: Brote da un saltito. */
  onCheer: () => void;
}

const BEFORE = 12;
/** Cinco días hechos, ayer vacío. Al marcar hoy, la cuenta sigue: doce, trece. */
export function Guilt({ onCheer }: DemoProps) {
  const [done, setDone] = useState(false);
  return (
    <div className="demo">
      <p className="demo-count"><b key={String(done)}>{done ? BEFORE + 1 : BEFORE}</b> {t.guilt.unit}</p>
      <div className="demo-week">
        {t.guilt.days.map((day, i) => <span key={i} data-done aria-hidden="true"><i><CheckIcon /></i>{day}</span>)}
        <span aria-hidden="true"><i />{t.guilt.yesterday}</span>
        <button type="button" aria-pressed={done} onClick={() => { if (!done) onCheer(); setDone(!done); }}><i><CheckIcon /></i>{t.guilt.today}</button>
      </div>
      <p className="note" aria-live="polite"><span className="sr-only">{t.guilt.week}. </span>{done ? t.guilt.after : t.guilt.hint}</p>
    </div>
  );
}

const HABITS = ['Leer 10 páginas', 'Entrenar', 'Ordenar 10 minutos'].map((title) => LIBRARY.flatMap((a) => a.ideas).find((i) => i.title === title)!);
/** Los mismos tres hábitos, en su versión completa o en la corta. */
export function Effort({ onCheer }: DemoProps) {
  const [low, setLow] = useState(false);
  return (
    <div className="demo">
      <Segments label={t.effort.label} options={[['normal', t.effort.normal], ['low', t.effort.low]]} value={low ? 'low' : 'normal'}
        onChange={(v) => { if (v === 'low' && !low) onCheer(); setLow(v === 'low'); }} />
      <ul className="demo-habits" aria-live="polite">
        {HABITS.map((h, i) => <li key={`${h.title}${low}`} style={{ animationDelay: `${i * 60}ms` }}><i /><span>{low ? h.micro : h.title}</span></li>)}
      </ul>
      <p className="note">{t.effort.note}</p>
    </div>
  );
}

const SOUNDS = ['rain', 'waves', 'river'] as const;
/** Suena de verdad, con los sonidos de la app, y la planta crece mientras tanto. */
export function Company({ active }: DemoProps) {
  const [sound, setSound] = useState<Exclude<Sound, 'silence'> | null>(null);
  const [grown, setGrown] = useState(0.12);
  const heard = useSound();
  const [was, setWas] = useState(active);
  if (was !== active) { // al pasar de lámina se calla
    setWas(active);
    setSound(null);
  }
  useEffect(() => {
    if (!active) return;
    for (const s of SOUNDS) prepare(s); // el iPhone solo deja sonar en respuesta directa al toque
    return silence;
  }, [active]);
  useEffect(() => {
    if (!sound) return;
    const timer = setInterval(() => setGrown((g) => Math.min(1, g + 0.07)), 450);
    return () => clearInterval(timer);
  }, [sound]);
  const toggle = (next: (typeof SOUNDS)[number]) => {
    if (next === sound) silence();
    else play(next);
    setSound(next === sound ? null : next);
  };
  const box = useThumb<HTMLDivElement>(sound, '[aria-pressed="true"]');
  return (
    <div className="demo">
      <div className="demo-plant"><Ring value={grown}><Plant size={3} grown={grown} width={68} /></Ring></div>
      <div ref={box} className="segments" role="group" aria-label={t.focus.label}>
        <i className="thumb" aria-hidden="true" />
        {SOUNDS.map((s) => <button key={s} type="button" className="segment" aria-pressed={s === sound} onClick={() => toggle(s)}>{es.focus.sounds[s]}</button>)}
      </div>
      <p className="note" aria-live="polite">{!sound ? t.focus.hint : heard === 'failed' ? t.focus.silent : t.focus.playing}</p>
    </div>
  );
}

const COLUMNS = 24;
/** Un año inventado: de 0 (sin nada) a 5, con sus días flojos. Siempre el mismo. */
const YEAR = Array.from({ length: COLUMNS * 7 }, (_, i) => {
  const wave = 2.7 + 1.5 * Math.sin(i / 19) + 1.2 * Math.sin(i * 1.7) + 0.7 * Math.sin(i * 0.61 + 2);
  return i % 13 === 5 || i % 29 === 11 ? 0 : Math.min(5, Math.max(1, Math.round(wave)));
});
const APPS = [<CalendarIcon key="0" />, <PiecesIcon key="1" />, <CardsIcon key="2" />, <BoltIcon key="3" />];
export function Growth({ active }: DemoProps) {
  const [view, setView] = useState<'year' | 'ten'>('year');
  return (
    <div className="demo" data-top>
      <Segments label={t.progress.label} options={[['year', t.progress.year], ['ten', t.progress.ten]]} value={view} onChange={setView} />
      {view === 'year' ? (
        <svg className="demo-year" viewBox={`0 0 ${COLUMNS * 10 - 2} 68`} data-on={active || undefined} aria-hidden="true">
          {Array.from({ length: COLUMNS }, (_, c) => (
            <g key={c} style={{ animationDelay: `${c * 22}ms` }}>
              {YEAR.slice(c * 7, c * 7 + 7).map((level, r) => <rect key={r} x={c * 10} y={r * 10} width="8" height="8" rx="2" fill={`var(--year-${level})`} />)}
            </g>
          ))}
        </svg>
      ) : <Simulator of={simulator.guides.read} />}
      {view === 'year' && (
        <>
          <p className="note">{t.progress.yearNote}</p>
          <ul className="demo-apps" aria-label={t.progress.appsLabel}>
            {t.progress.apps.map((name, i) => <li key={name}>{APPS[i]}{name}</li>)}
          </ul>
        </>
      )}
    </div>
  );
}
