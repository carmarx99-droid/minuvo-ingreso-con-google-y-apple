import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { paintBar } from '../../ui/appearance.ts';

/** El color del cielo, del más frío (0) al más cálido (1). `components` lo mezcla con los tokens. */
export const sky = (level: number) => ({ '--e': level.toFixed(3) }) as CSSProperties;

/** El suelo donde se para Brote, con el sol detrás. El sol sube con la energía. Decorativo: lo que dice está en texto. */
export function Ground({ children }: { children?: ReactNode }) {
  return (
    <div className="ground" aria-hidden="true">
      <i className="sun" />
      <svg className="hills" viewBox="0 0 430 90" preserveAspectRatio="none">
        <path d="M0 52C70 24 130 20 196 36S330 66 430 26V90H0Z" fill="var(--hill-far)" />
        <path d="M0 78C96 46 150 40 215 40S346 50 430 74V90H0Z" fill="var(--hill)" />
      </svg>
      {children}
    </div>
  );
}

/** La barra del teléfono toma el color del cielo mientras dura la entrada. */
export function useSkyBar(token: '--sky-low' | '--sky-high', level = 0) {
  useEffect(() => paintBar(token), [token, level]);
}
