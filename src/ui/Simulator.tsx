import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SIM, simulate, SPANS, type Activity, type Span } from '../domain/simulator.ts';
import { simulator as t } from '../i18n/simulator.ts';
import { calm } from './motion.ts';
import { Plant } from './Plant.tsx';
import { Slider } from './Slider.tsx';

const LIST = Object.keys(SPANS) as Span[];
const SIZES = { month: 1, half: 3, year: 5 } as const;
/** Cuánto crece la planta de cada plazo: se nota desde 2 minutos y llega a su alto con 60. */
export const grownBy = (minutes: number) => 0.5 + 0.5 * Math.sqrt((minutes - SIM.min) / (SIM.max - SIM.min));

/** Los tres plazos. Sin estado: la página de venta la dibuja igual y su guion la mueve. */
export function Spans({ of: { name, measure }, minutes, count = (n) => t.number(n) }: { of: Activity; minutes: number; count?: (n: number) => ReactNode }) {
  return (
    <>
      <ol className="sim-spans" style={{ '--g': grownBy(minutes).toFixed(3) } as CSSProperties}>
        {LIST.map((span) => (
          <li key={span} data-span={span}>
            <span className="sim-plant"><Plant size={SIZES[span]} bloom={span === 'year' ? 1 : 3} width={52} /></span>
            <span className="note">{t.spans[span]}</span>
            <strong>{count(simulate(measure, minutes, span).main)}</strong>
            <span className="sim-unit">{t.unit(measure)}</span>
          </li>
        ))}
      </ol>
      <p className="sim-story">{t.story(name, measure, simulate(measure, minutes, 'year'))}</p>
    </>
  );
}

/** Un número que corre hasta el siguiente. Si cambia a mitad de camino, sigue desde donde iba. */
export function Count({ to }: { to: number }) {
  const [shown, setShown] = useState(to);
  const now = useRef(to);
  useEffect(() => {
    if (calm()) return;
    const from = now.current, start = performance.now();
    let frame = requestAnimationFrame(function step(at) {
      const x = Math.min(1, Math.max(0, (at - start) / 420));
      now.current = x === 1 ? to : from + (to - from) * (1 - (1 - x) ** 3);
      setShown(now.current);
      if (x < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  const n = calm() ? to : shown;
  return <><span aria-hidden="true">{t.number(to >= 10 ? Math.round(n) : Math.round(n * 10) / 10)}</span><span className="sr-only">{t.number(to)}</span></>;
}

/** El control, los tres plazos y con qué se cuentan. `children` va debajo. */
export function YearOf({ of, minutes, onMinutes, children }: { of: Activity; minutes: number; onMinutes: (minutes: number) => void; children?: ReactNode }) {
  return (
    <>
      <Slider label={t.minutes} text={t.each(minutes)} value={minutes} min={SIM.min} max={SIM.max} onChange={onMinutes} />
      <Spans of={of} minutes={minutes} count={(n) => <Count to={n} />} />
      <p className="note">{t.basis(of.measure, simulate(of.measure, SIM.max, 'year').books !== null)}</p>
      {children}
    </>
  );
}

/** Una sola guía, para el recorrido de la entrada. */
export function Simulator({ of }: { of: Activity }) {
  const [minutes, setMinutes] = useState<number>(SIM.start);
  return <div className="sim"><YearOf of={of} minutes={minutes} onMinutes={setMinutes} /></div>;
}
