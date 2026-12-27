import { useThumb } from './thumb.ts';

export interface SegmentsProps<T extends string> {
  /** Lo que se elige; lo leen los lectores de pantalla. */
  label: string;
  options: readonly (readonly [value: T, text: string])[];
  value: T | null;
  onChange: (value: T) => void;
}

/** Elegir una entre pocas, sin competir con el botón principal. */
export function Segments<T extends string>({ label, options, value, onChange }: SegmentsProps<T>) {
  const box = useThumb<HTMLDivElement>(value, '[aria-pressed="true"]');
  return (
    <div ref={box} className="segments" role="group" aria-label={label}>
      <i className="thumb" aria-hidden="true" />
      {options.map(([id, text]) => (
        <button key={id} type="button" className="segment" aria-pressed={id === value} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}
