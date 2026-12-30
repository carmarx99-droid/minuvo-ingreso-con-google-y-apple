import type { ReactNode } from 'react';
import { canTick } from './feel.ts';

/** El interruptor invisible que hace sentir el toque en iPhone. El botón de debajo sigue siendo el que leen el teclado y los lectores de pantalla. */
export function Tick({ onTap }: { onTap: () => void }) {
  if (!canTick()) return null;
  return (
    <label className="tick" aria-hidden="true">
      <input type="checkbox" tabIndex={-1} ref={(el) => el?.setAttribute('switch', '')} onChange={onTap} />
    </label>
  );
}
/** Un botón que además se siente en iPhone. */
export const Ticked = ({ onTap, children }: { onTap: () => void; children: ReactNode }) => <div className="ticked">{children}<Tick onTap={onTap} /></div>;
