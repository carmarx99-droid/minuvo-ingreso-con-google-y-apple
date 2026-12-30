import { EXTRA, LEVEL, type Energy } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';

/** Una se queda siempre; las demás se quedan hasta donde alcanza la energía, como en la app. */
const TAREAS = ['Pagar la luz', 'Ir al banco', 'Comprar café', 'Lavar ropa'];
const DICE: Record<Energy, string> = { low: 'Una hoy, tres otro día. Súbela.', medium: 'Tres hoy, una otro día.', high: 'Las cuatro caben hoy.' };
const NIVELES = ['low', 'medium', 'high'] as const;

/** La pila de la app, para probarla aquí. Sin JavaScript se ve en baja, con lo que cambió de día. */
export const Pila = () => (
  <div className="pila" data-bloque="miel" data-pila>
    <div className="battery" data-level="low" style={{ '--v': LEVEL.low / 100 } as React.CSSProperties}>
      <div className="battery-body">
        <i aria-hidden="true" />
        <input type="range" min="0" max="100" defaultValue={LEVEL.low} aria-label="Pila de ejemplo" aria-valuetext={es.energy.low} />
      </div>
      <p className="menor" aria-live="polite">
        {NIVELES.map((n) => <span key={n} data-si={n} hidden={n !== 'low'}><strong>{es.energy[n]}.</strong> {DICE[n]}</span>)}
      </p>
    </div>
    <div className="pila-dias">
      {['Hoy', 'Otro día'].map((dia, otro) => (
        <div key={dia}>
          <h3>{dia}</h3>
          <ul>
            {TAREAS.map((t, i) => (i > EXTRA.low) === Boolean(otro) && <li key={t} data-orden={i} data-cabe={NIVELES.find((n) => i <= EXTRA[n])}>{t}</li>)}
          </ul>
        </div>
      ))}
    </div>
  </div>
);
