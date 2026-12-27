import { TINTS, type Tint } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { CheckIcon } from './icons.tsx';

export const TintPicker = ({ label, value, onChange }: { label: string; value: Tint; onChange: (tint: Tint) => void }) => (
  <div className="field">
    <span className="field-name">{label}</span>
    <div className="tints" role="group" aria-label={label}>
      {TINTS.map((tint) => (
        <button key={tint} type="button" className="tint" data-tint={tint} aria-label={es.companion.tints[tint]} aria-pressed={value === tint} onClick={() => onChange(tint)}>
          <CheckIcon />
        </button>
      ))}
    </div>
  </div>
);
