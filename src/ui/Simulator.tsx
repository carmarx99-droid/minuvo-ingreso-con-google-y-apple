import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AIMS, SIM, simulate, SPANS, type Aim, type Span } from '../domain/simulator.ts';
import { simulator as t } from '../i18n/simulator.ts';
import { calm } from './motion.ts';
import { Plant } from './Plant.tsx';
import { Segments } from './Segments.tsx';
import { Slider } from './Slider.tsx';

const LIST = Object.keys(SPANS) as Span[];
const SIZES = { month: 1, half: 3, year: 5 } as const;
/** Cuánto crece la planta de cada plazo: se nota desde 2 minutos y llega a su alto con 60. */
export const grownBy = (minutes: number) => 0.5 + 0.5 * Math.sqrt((minutes - SIM.min) / (SIM.max - SIM.min));

/** Los tres plazos. Sin estado: la página de venta la dibuja igual y su guion la mueve. */
export function Spans({ aim, minutes, count = (n) => t.number(n) }: { aim: Aim; minutes: number; count?: (n: number) => ReactNode }) {
  return (
    <>
      <ol className="sim-spans" style={{ '--g': grownBy(minutes).toFixed(3) } as CSSProperties}>
        {LIST.map((span) => (
          <li key={span} data-span={span}>
            <span className="sim-plant"><Plant size={SIZES[span]} bloom={span === 'year' ? 1 : 3} width={52} /></span>
            <span className="note">{t.spans[span]}</span>
            <strong>{count(simulate(aim, minutes, span).main)}</strong>
            <span className="sim-unit">{t.units[aim]}</span>
          </li>
        ))}
      </ol>
      <p className="sim-story">{t.story(aim, simulate(aim, minutes, 'year'))}</p>
    </>
  );
}

/** Un número que corre hasta el siguiente. Si cambia a mitad de camino, sigue desde donde iba. */
function Count({ to }: { to: number }) {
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

/** «Tu año con 10 minutos». `fixed`: un solo objetivo, para el recorrido. */
export function Simulator({ fixed, onStart }: { fixed?: Aim; onStart?: (aim: Aim, minutes: number) => ReactNode }) {
  const [chosen, setAim] = useState<Aim>('read');
  const [minutes, setMinutes] = useState<number>(SIM.start);
  const aim = fixed ?? chosen;
  return (
    <div className="sim">
      {!fixed && <h2 className="sim-title">{t.title(minutes)}</h2>}
      {!fixed && <Segments label={t.aim} options={AIMS.map((a) => [a, t.aims[a]] as const)} value={aim} onChange={setAim} />}
      <Slider label={t.minutes} text={t.each(minutes)} value={minutes} min={SIM.min} max={SIM.max} onChange={setMinutes} />
      <Spans aim={aim} minutes={minutes} count={(n) => <Count to={n} />} />
      <p className="note">{t.basis[aim]}</p>
      {onStart?.(aim, minutes)}
    </div>
  );
}
