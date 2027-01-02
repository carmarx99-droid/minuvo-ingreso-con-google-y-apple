import { keepFor, LEVEL } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { Brote } from '../src/ui/Brote.tsx';
import { AnchorIcon } from '../src/ui/icons.tsx';

/** En orden de urgencia. La primera es innegociable; las demás se quedan hasta donde alcanza la energía, como en la app. */
const TAREAS: [titulo: string, cuando: string][] = [['Pagar la luz', 'vence hoy'], ['Ir al banco', 'desde el lunes'], ['Comprar café', 'de ayer'], ['Lavar ropa', 'sin afán']];
const DICE = ['Una hoy, tres mañana. Súbela.', 'Dos hoy, dos mañana.', 'Tres hoy, una mañana.', 'Las cuatro caben hoy.'];
const NIVELES = ['low', 'medium', 'high'] as const;
/** Dónde queda la pila al tocar cada nombre. */
const AL = { low: LEVEL.low, medium: LEVEL.medium, high: LEVEL.high };
const CARA = { low: 3, medium: 4, high: 5 } as const;

/** La pila de la app, para probarla aquí. Sin JavaScript se ve en baja, con lo que pasó a mañana. */
export const Pila = () => (
  <div className="pila" data-pila data-nivel="low">
    <div className="pila-brote">
      <Invernadero />
      <button type="button" className="pila-mascota" aria-label="Saludar a Brote">
        {NIVELES.map((n) => <span key={n} data-cara={n}><Brote stage={3} mood={n === 'low' ? 'calm' : 'happy'} face={CARA[n]} bloom={n === 'high'} size={110} /></span>)}
      </button>
      <p className="globo" role="status">Hoy vamos suavecito</p>
    </div>
    <div className="pila-caja" data-bloque="miel">
      <div className="battery" data-level="low" style={{ '--v': LEVEL.low / 100 } as React.CSSProperties}>
        <div className="battery-body">
          <i aria-hidden="true" />
          <input type="range" min="0" max="100" defaultValue={LEVEL.low} aria-label="Pila de ejemplo" aria-valuetext={es.energy.low} />
        </div>
      </div>
      <div className="niveles" role="group" aria-label="Energía">
        {NIVELES.map((n) => <button key={n} type="button" data-pon={AL[n]} data-de={n} aria-pressed={n === 'low'}>{es.energy[n]}</button>)}
      </div>
      <p className="menor pila-dice" aria-live="polite">
        {DICE.map((d, i) => <span key={d} data-caben={i + 1} hidden={i !== 0}>{d}</span>)}
      </p>
      <div className="pila-dias">
        {['Hoy', 'Mañana'].map((dia, otro) => (
          <div key={dia}>
            <h2>{dia}</h2>
            <ul>
              {TAREAS.map(([t, cuando], i) => (i >= keepFor(LEVEL.low, TAREAS.length)) === Boolean(otro) && (
                <li key={t} data-orden={i}>{t}{i === 0 ? <small className="ancla"><AnchorIcon />{es.today.anchor.tag}</small> : <small>{cuando}</small>}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <button type="button" className="sonido" aria-pressed="false" hidden>Sonido suave</button>
    </div>
  </div>
);

/** El invernadero de Hoy, en líneas: se dibuja solo al abrir y el sol sube detrás de Brote. */
const Invernadero = () => (
  <svg className="invernadero" viewBox="0 0 520 300" aria-hidden="true">
    <circle className="halo" cx="372" cy="104" r="66" /><circle className="sol" cx="372" cy="104" r="38" />
    <g className="vidrios">
      <path pathLength="1" d="M20 300V170C20 80 140 20 260 14C380 20 500 80 500 170V300" />
      <path pathLength="1" d="M140 300V52" /><path pathLength="1" d="M260 300V14" /><path pathLength="1" d="M380 300V52" />
      <path pathLength="1" d="M20 176H500" />
    </g>
    <g className="polen">{[[90, 210], [150, 130], [205, 236], [318, 190], [420, 226], [456, 150]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 3 : 4} style={{ animationDelay: `${i * -1.3}s` }} />)}</g>
  </svg>
);
