import { breathAt } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';

/** El círculo cambia de tamaño una vez por fase. Con movimiento reducido queda quieto y guía el texto. */
export function Breath({ ms, paused = false }: { ms: number; paused?: boolean }) {
  const { phase, left } = breathAt(ms);
  return (
    <div className="breath" data-phase={paused ? 'rest' : phase}>
      <i />
      <p><strong role="status">{phase === 'in' ? es.breathe.in : es.breathe.out}</strong><span aria-hidden="true">{left}</span></p>
    </div>
  );
}
