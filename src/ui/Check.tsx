import type { ReactNode } from 'react';
import { CheckIcon } from './icons.tsx';

/** Una casilla con su texto completo como etiqueta. Nunca nace marcada: quien la usa decide `checked`. */
export function Check({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i aria-hidden="true"><CheckIcon /></i>
      <span>{children}</span>
    </label>
  );
}
