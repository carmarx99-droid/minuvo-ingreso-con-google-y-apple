import { useEffect, useRef, useState } from 'react';
import { SIGN_HOLD, type SignedHabit, type Tally, type Verdict } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { feel } from '../../ui/feel.ts';

const t = estricto.record;
export const WEEK = [1, 2, 3, 4, 5, 6, 0]; // empieza en lunes
/** «Todos los días», o «L, X, V». */
export const daysText = (weekdays: readonly number[]) =>
  (weekdays.length === 7 ? estricto.pact.every : WEEK.filter((d) => weekdays.includes(d)).map((d) => es.weekdaysShort[d]).join(', '));

/** Las reglas de siempre, y las que la persona agregó. */
export const rulesOf = (habits: readonly SignedHabit[], witness: string | null): string[] =>
  [...estricto.sign.rules, ...(habits.some((h) => h.proof) ? [estricto.sign.proofRule] : []), ...(witness !== null ? [estricto.sign.witnessRule] : [])];

export function DayPicker({ label, value, onChange }: { label: string; value: readonly number[]; onChange: (days: number[]) => void }) {
  return (
    <div className="days" role="group" aria-label={label}>
      {WEEK.map((d) => (
        <button key={d} type="button" className="day" aria-pressed={value.includes(d)} aria-label={es.weekdays[d]}
          onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d])}>{es.weekdaysShort[d]}</button>
      ))}
    </div>
  );
}

/** Cumplidos, fallados y sin compromiso, con la ejecución aparte. */
export function Numbers({ record }: { record: Tally }) {
  const cells = [[t.kept, record.kept], [t.failed, record.failed], [t.free, record.free]] as const;
  return (
    <>
      <dl className="strict-numbers">{cells.map(([name, n]) => <div key={name}><dt>{name}</dt><dd>{n}</dd></div>)}</dl>
      <dl className="strict-share">
        <div><dt>{t.share}</dt><dd>{t.percent(record.share)}</dd></div>
      </dl>
    </>
  );
}

export type Cell = Verdict | 'now' | 'ahead';
/** El cuadro de un día: lleno, tachado, vacío, en curso o por venir. La palabra va siempre aparte. */
export const Square = ({ state }: { state: Cell }) => (
  <svg viewBox="0 0 24 24" className="strict-square" data-state={state} aria-hidden="true">
    <rect x="1.500" y="1.500" width="21" height="21" />
    {state === 'failed' && <path d="M1.500 1.500l21 21M22.500 1.500l-21 21" />}
  </svg>
);

/** Un botón que se firma sosteniéndolo. Con lector de pantalla, activarlo basta: ahí no se puede sostener. */
export function HoldButton({ label, busy, disabled, onDone }: { label: string; busy: string; disabled?: boolean; onDone: () => void }) {
  const [held, setHeld] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Un golpe al empezar y uno por segundo: se sabe cuánto falta sin mirar. */
  const beats = useRef<ReturnType<typeof setInterval> | null>(null);
  const touched = useRef(false);
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    if (beats.current) clearInterval(beats.current);
    timer.current = beats.current = null;
    setHeld(false);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (beats.current) clearInterval(beats.current);
  }, []);
  const sign = () => { feel('seal'); onDone(); };
  const start = () => {
    if (disabled || timer.current) return;
    setHeld(true);
    feel('hold');
    beats.current = setInterval(() => feel('hold'), 1000);
    timer.current = setTimeout(() => { stop(); sign(); }, SIGN_HOLD);
  };
  return (
    <button type="button" className="btn strict-hold" data-kind="primary" data-wide data-held={held || undefined} disabled={disabled}
      onPointerDown={(e) => { touched.current = true; e.currentTarget.setPointerCapture(e.pointerId); start(); }}
      onPointerUp={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { touched.current = true; e.preventDefault(); if (!e.repeat) start(); } }}
      onKeyUp={stop} onBlur={stop}
      onClick={() => { if (!touched.current) sign(); touched.current = false; }}>
      <i aria-hidden="true" />
      <span aria-live="polite">{held ? busy : label}</span>
    </button>
  );
}
