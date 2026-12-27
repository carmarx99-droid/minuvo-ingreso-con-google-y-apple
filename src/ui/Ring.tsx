import type { ReactNode } from 'react';

const R = 47;
const AROUND = 2 * Math.PI * R;
/** Tiempo que va pasando, alrededor de un dibujo. Decorativo: lo que falta está en texto. */
export function Ring({ value, tone, children }: { value: number; /** `wait`: brilla mientras espera. `alert`: rojo cálido. */ tone?: 'wait' | 'alert' | undefined; children: ReactNode }) {
  return (
    <div className="ring" data-state={tone}>
      <svg viewBox="0 0 100 100" fill="none" strokeWidth="2.6" aria-hidden="true">
        <circle cx="50" cy="50" r={R} stroke="var(--line)" />
        <circle className="ring-value" cx="50" cy="50" r={R} stroke="var(--ring, var(--accent))" strokeLinecap="round" transform="rotate(-90 50 50)"
          strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - Math.min(1, Math.max(0, value)))} opacity={value > 0.002 ? 1 : 0} />
      </svg>
      {children}
    </div>
  );
}
