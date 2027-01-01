import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { energyOf, LEVEL, type Energy } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { buzz } from './feedback.ts';

export interface BatteryProps {
  label: string;
  value: Energy | null;
  /** El punto exacto donde se dejó, si se sabe. */
  at?: number | undefined;
  /** Lo que se está eligiendo, de 0 a 100, para que Brote lo refleje. null: ya no se toca. */
  onFeel: (level: number | null) => void;
  /** `done`: soltó o confirmó. Con el teclado o un lector de pantalla se guarda en cada paso y sigue abierta. */
  onPick: (energy: Energy, done: boolean, level: number) => void;
}

/** La energía de hoy como una batería que se arrastra o se toca. Empezar a deslizar la página encima no elige nada. */
export function Battery({ label, value, at, onFeel, onPick }: BatteryProps) {
  const [level, setLevel] = useState<number | null>(value === null ? null : at !== undefined && energyOf(at) === value ? at : LEVEL[value]);
  // Si la energía cambió por fuera (deshacer, otro equipo), la carga la sigue.
  const [last, setLast] = useState(value);
  if (last !== value) {
    setLast(value);
    if (value === null || level === null || energyOf(level) !== value) setLevel(value === null ? null : LEVEL[value]);
  }
  const input = useRef<HTMLInputElement>(null);
  /** Lo que había al poner el dedo; null si no hay un dedo encima. */
  const held = useRef<{ from: number | null } | null>(null);
  const shown = level ?? 50, energy = energyOf(shown);
  const finish = () => {
    held.current = null;
    onFeel(null);
    const end = Number(input.current?.value ?? shown);
    onPick(energyOf(end), true, end);
  };
  // `change` avisa que terminó de arrastrar también donde `pointerup` no llega. React solo escucha `input`.
  const release = useRef(finish);
  useEffect(() => { release.current = finish; });
  useEffect(() => {
    const el = input.current, end = () => { if (held.current) release.current(); };
    el?.addEventListener('change', end);
    return () => el?.removeEventListener('change', end);
  }, []);
  const move = (next: number) => {
    if (energyOf(next) !== energy) buzz('pile'); // solo al cambiar de nivel, no en cada paso
    setLevel(next);
    onFeel(next);
    if (!held.current) onPick(energyOf(next), false, next);
  };
  return (
    <div className="battery" data-idle={level === null || undefined} data-level={energy} style={{ '--v': shown / 100 } as CSSProperties}>
      <div className="battery-body">
        <i aria-hidden="true" />
        <input ref={input} type="range" min="0" max="100" value={shown} aria-label={label} aria-valuetext={level === null ? es.today.charge.none : es.energy[energy]}
          onPointerDown={() => { held.current = { from: level }; }}
          onPointerUp={() => { if (held.current) finish(); }}
          onPointerCancel={() => { if (held.current) { setLevel(held.current.from); held.current = null; onFeel(null); } }}
          onChange={(e) => move(Number(e.target.value))}
          onKeyUp={(e) => { if (e.key === 'Enter') finish(); }} />
      </div>
      <p className="note" aria-live="polite">{level === null ? es.today.charge.hint : <><strong>{es.energy[energy]}.</strong> {es.today.charge[energy]}</>}</p>
    </div>
  );
}
