import { useId } from 'react';

export interface FieldProps {
  /** Siempre visible. El texto de ejemplo no la reemplaza. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  multiline?: boolean;
  /** Los selectores de día y hora son los del teléfono. */
  type?: 'text' | 'date' | 'time' | 'number' | 'email' | 'url';
  /** Teclado de números, sin dejar de aceptar texto pegado. */
  inputMode?: 'numeric';
  autoComplete?: 'email' | 'one-time-code';
  /** Alto inicial en líneas, si es `multiline`. */
  rows?: number;
  disabled?: boolean;
  maxLength?: number;
  enterKeyHint?: 'done' | 'next' | 'go' | 'search' | 'send';
}

export function Field({ label, value, onChange, hint, error, multiline, rows = 3, type = 'text', ...rest }: FieldProps) {
  const id = useId();
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  const props = {
    ...rest,
    id,
    className: 'field-input',
    value,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': described || undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {multiline ? <textarea rows={rows} {...props} /> : <input type={type} {...(type === 'number' ? { inputMode: 'decimal' as const, step: 'any' } : {})} {...props} />}
      {hint && <p id={`${id}-hint`} className="note">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}
