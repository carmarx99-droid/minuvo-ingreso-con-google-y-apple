import type { PlantSize } from '../domain/index.ts';

/** Alto del tallo por tamaño. */
const STEM = [16, 28, 39, 50, 60, 68] as const;
/** Flores: a qué altura del tallo y hacia qué lado. */
const FLOWERS: Record<PlantSize, readonly (readonly [at: number, x: number])[]> = {
  0: [], 1: [], 2: [], 3: [[1, 0]], 4: [[1, 0], [0.72, 15]], 5: [[1, 0], [0.8, 16], [0.62, -16]],
};
const PETALS = [0, 72, 144, 216, 288];
const GROUND = 100;
const SPACING = 11;

export interface PlantProps {
  size: PlantSize;
  /** De 0 a 1. Se mueve suave de un valor al siguiente. */
  grown?: number;
  bloom?: number;
  dry?: boolean;
  width?: number;
  /** Cuánto mide la flor. Con esto siempre florece al terminar de crecer, también la más chica. */
  flower?: number;
}
/** La planta de una sesión. Decorativa: los minutos y si se secó van siempre en texto. */
export function Plant({ size, grown = 1, bloom = 0, dry, width = 44, flower }: PlantProps) {
  const g = 0.14 + 0.86 * Math.min(1, Math.max(0, grown)); // al empezar ya asoma
  const stem = STEM[size];
  const top = (at: number) => GROUND - stem * g * at;
  const leaves = Array.from({ length: Math.max(2, Math.floor(stem / SPACING)) }, (_, i) => ({ at: 1 - (i * SPACING) / stem, side: i % 2 ? -1 : 1 })).filter((l) => l.at > 0.15);
  const spots = flower && !FLOWERS[size].length ? FLOWERS[3] : FLOWERS[size];
  const flowers = dry ? 0 : Math.max(0, (g - 0.86) / 0.14);
  return (
    <svg className="plant" data-dry={dry || undefined} data-bloom={bloom} viewBox="0 0 60 104" width={width} height={(width * 104) / 60} aria-hidden="true">
      <g className="plant-body">
        <path className="plant-part" d={`M30 ${GROUND}V${GROUND - stem}`} stroke="var(--leaf)" strokeWidth="4" strokeLinecap="round"
          style={{ transformOrigin: `30px ${GROUND}px`, transform: `scaleY(${g})` }} />
        {FLOWERS[size].slice(1).map(([at, x], i) => (
          <path key={i} className="plant-part" d={`M0 0q${x * 0.8} -2 ${x} -12`} fill="none" stroke="var(--leaf)" strokeWidth="3.2" strokeLinecap="round"
            style={{ transform: `translate(30px, ${top(at - 0.14)}px) scale(${g})` }} />
        ))}
        {leaves.map(({ at, side }, i) => {
          const droop = dry ? Math.min(52, stem * g * at * 1.5) : 0; // las de abajo no se hunden en el suelo
          // Cada hoja abre cuando el tallo pasa por ella.
          const open = Math.min(1, Math.max(i < 2 ? 0.45 : 0, (g - at * 0.55) / 0.4)) * (0.72 + 0.2 * (1 - at));
          return (
            <path key={i} className="plant-part" d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" fill="var(--leaf)"
              style={{ transform: `translate(30px, ${top(at)}px) scale(${side * open}, ${open}) rotate(${droop}deg)` }} />
          );
        })}
        {spots.map(([at, x], i) => (
          <g key={i} className="plant-part" fill="var(--bloom)" style={{ transform: `translate(${30 + x}px, ${top(at) - (x ? 8 : 5)}px) scale(${flowers * (x ? 0.72 : 1) * (flower ?? 1)})` }}>
            {PETALS.map((a) => <circle key={a} r="5" cy="-5.5" transform={`rotate(${a})`} />)}
            <circle r="3.2" fill="var(--surface)" />
          </g>
        ))}
      </g>
      <path d={`M14 ${GROUND + 1}h32`} stroke="var(--line)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
