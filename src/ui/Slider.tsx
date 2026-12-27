import { useId, type CSSProperties } from 'react';

export interface SliderProps {
  label: string;
  /** Lo elegido, en palabras: se ve a la derecha y lo leen los lectores de pantalla. */
  text: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Todavía no ha elegido: el punto espera en el medio, sin pintar el camino. */
  idle?: boolean;
  onChange: (value: number) => void;
}
/** Deslizar para elegir. Tocar donde ya está el punto también cuenta como elegir. */
export function Slider({ label, text, value, min, max, step = 1, idle, onChange }: SliderProps) {
  const id = useId();
  const keep = (e: { currentTarget: HTMLInputElement }) => { if (idle) onChange(Number(e.currentTarget.value)); };
  return (
    <div className="slider" data-idle={idle || undefined}>
      <div className="head-line"><label htmlFor={id}>{label}</label><span className="slider-text" aria-hidden="true">{text}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text}
        style={{ '--v': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))} onPointerUp={keep} onClick={keep} onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') keep(e); }} />
    </div>
  );
}
