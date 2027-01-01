import { keepFor, LEVEL } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';

/** Una se queda siempre; las demás se quedan hasta donde alcanza la energía, como en la app. */
const TAREAS = ['Pagar la luz', 'Ir al banco', 'Comprar café', 'Lavar ropa'];
const DICE = ['Una hoy, tres mañana. Súbela.', 'Dos hoy, dos mañana.', 'Tres hoy, una mañana.', 'Las cuatro caben hoy.'];
const NIVELES = ['low', 'medium', 'high'] as const;

/** La pila de la app, para probarla aquí. Sin JavaScript se ve en baja, con lo que pasó a mañana. */
export const Pila = () => (
  <div className="pila" data-bloque="miel" data-pila>
    <div className="battery" data-level="low" style={{ '--v': LEVEL.low / 100 } as React.CSSProperties}>
      <div className="battery-body">
        <i aria-hidden="true" />
        <input type="range" min="0" max="100" defaultValue={LEVEL.low} aria-label="Pila de ejemplo" aria-valuetext={es.energy.low} />
      </div>
      <p className="menor" aria-live="polite">
        {NIVELES.map((n) => <strong key={n} data-si={n} hidden={n !== 'low'}>{es.energy[n]}. </strong>)}
        {DICE.map((d, i) => <span key={d} data-caben={i + 1} hidden={i !== 0}>{d}</span>)}
      </p>
    </div>
    <div className="pila-dias">
      {['Hoy', 'Mañana'].map((dia, otro) => (
        <div key={dia}>
          <h3>{dia}</h3>
          <ul>
            {TAREAS.map((t, i) => (i >= keepFor(LEVEL.low, TAREAS.length)) === Boolean(otro) && <li key={t} data-orden={i}>{t}</li>)}
          </ul>
        </div>
      ))}
    </div>
  </div>
);
