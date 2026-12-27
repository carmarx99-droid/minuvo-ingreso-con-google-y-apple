import type { CSSProperties } from 'react';

const N = 18;
/** Siempre caen igual: el azar aquí no aporta y las capturas lo agradecen. */
const spread = (i: number, a: number) => { const x = Math.sin((i + 1) * a * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** Confeti de pétalos, hojas y semillas. Cae una vez y se va. Decorativo: el aviso lo dice en texto. */
export function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      {Array.from({ length: N }, (_, i) => (
        <i key={i} data-kind={i % 6} style={{
          '--px': `${((i + 0.5) / N - 0.5 + (spread(i, 7) - 0.5) * 0.08) * 84}vw`, '--py': `${-70 - spread(i, 5) * 70}px`, '--fall': `${150 + spread(i, 11) * 150}px`,
          '--spin': `${(i % 2 ? 1 : -1) * (160 + spread(i, 13) * 260)}deg`, animationDelay: `${spread(i, 5) * 160}ms`,
        } as CSSProperties} />
      ))}
    </div>
  );
}
