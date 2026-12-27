import type { ReactNode } from 'react';
import type { AccessoryId } from '../domain/index.ts';

interface Drawing {
  art: ReactNode;
  /** Va detrás del cuerpo. */
  behind?: ReactNode;
  /** Cuánto sube la planta para asomar por encima. */
  lift?: number;
}
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const petals = [[28, 57], [38.5, 51.6], [50, 49.6], [61.5, 51.6], [72, 57]] as const;

/** En las coordenadas de Brote: el cuerpo va de x 18 a 82 y de y 46 a 101. */
export const DRAWINGS: Record<AccessoryId, Drawing> = {
  beanie: {
    lift: 17,
    art: (
      <>
        <path d="M27 57C26 41 37 35 50 35S74 41 73 57Z" fill="var(--wear-coral)" />
        <path d="M39 38.500C36 43 35 48 35 53M50 36.500V52M61 38.500C64 43 65 48 65 53" stroke="var(--wear-shade)" strokeWidth="1.6" {...line} />
        <path d="M25 55.500Q50 47 75 55.500" stroke="var(--wear-cream)" strokeWidth="8" {...line} />
      </>
    ),
  },
  straw: {
    lift: 17,
    art: (
      <>
        <ellipse cx="50" cy="55" rx="36" ry="6.500" fill="var(--wear-straw)" />
        <path d="M33 55C33 41 39 35 50 35S67 41 67 55Q50 60 33 55Z" fill="var(--wear-straw)" />
        <path d="M33.200 49.500Q50 55 66.800 49.500L67 55Q50 60 33 55Z" fill="var(--wear-coral)" />
      </>
    ),
  },
  crown: {
    lift: 5,
    art: (
      <>
        <path d="M27 58Q50 41 73 58" stroke="var(--brote-leaf)" strokeWidth="3" {...line} />
        {petals.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`} fill={i % 2 ? 'var(--wear-coral)' : 'var(--wear-cream)'}>
            <circle r="3.200" cy="-3" /><circle r="3.200" cx="2.900" cy="-.900" /><circle r="3.200" cx="1.800" cy="2.500" />
            <circle r="3.200" cx="-1.800" cy="2.500" /><circle r="3.200" cx="-2.900" cy="-.900" />
            <circle r="2" fill="var(--wear-mustard)" />
          </g>
        ))}
      </>
    ),
  },
  glasses: {
    art: (
      <g stroke="var(--wear-navy)" strokeWidth="2.600" {...line}>
        <circle cx="38" cy="73.700" r="8.800" /><circle cx="62" cy="73.700" r="8.800" />
        <path d="M46.800 72.500q3.200-2.400 6.400 0M29.200 72.200L21 70M70.800 72.200L79 70" />
      </g>
    ),
  },
  shades: {
    art: (
      <>
        <path d="M20 68.500L28 67.500H72L80 68.500" stroke="var(--brote-face)" strokeWidth="2.800" {...line} />
        <path d="M27.500 67.500H48V71C48 77 44 80.500 38 80.500S27.500 77 27.500 71ZM52 67.500H72.500V71C72.500 77 68 80.500 62 80.500S52 77 52 71Z" fill="var(--brote-face)" />
        <path d="M32 71.500L36.500 71M56.500 71.500L61 71" stroke="var(--wear-cream)" strokeWidth="1.800" {...line} />
      </>
    ),
  },
  scarf: {
    art: (
      <>
        <path d="M27 86L9.500 90 12.500 100.500 28 95Z" fill="var(--wear-shade)" stroke="var(--wear-shade)" strokeWidth="1.500" strokeLinejoin="round" />
        <path d="M14 92.500L16.300 98.500" stroke="var(--wear-cream)" strokeWidth="2.200" {...line} />
        <path d="M21 85.500Q50 98 79 85.500L76.800 92.500Q50 104.500 23.200 92.500Z" fill="var(--wear-coral)" stroke="var(--wear-coral)" strokeWidth="1.500" strokeLinejoin="round" />
        <path d="M33 90.300L35 96.800M44.500 92.300L45.200 98.600M55.500 92.300L54.800 98.600M67 90.300L65 96.800" stroke="var(--wear-cream)" strokeWidth="2.200" {...line} />
      </>
    ),
  },
  cape: {
    behind: <path d="M24 66C10 78 5 92 3 102.500Q14 106 24 102.500H76Q86 106 97 102.500C95 92 90 78 76 66Z" fill="var(--wear-coral)" />,
    art: (
      <>
        <path d="M22.500 88.500Q50 101 77.500 88.500" stroke="var(--wear-coral)" strokeWidth="4" {...line} />
        <circle cx="50" cy="95" r="4.200" fill="var(--wear-mustard)" />
      </>
    ),
  },
  bowtie: {
    art: (
      <>
        <path d="M50 95.500L38.500 89.800Q36.500 95.500 38.500 101.200ZM50 95.500L61.500 89.800Q63.500 95.500 61.500 101.200Z" fill="var(--wear-navy)" stroke="var(--wear-navy)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="50" cy="95.500" r="3.200" fill="var(--wear-mustard)" />
      </>
    ),
  },
  medal: {
    art: (
      <>
        <path d="M30 86L50 92L70 86" stroke="var(--wear-navy)" strokeWidth="4" {...line} />
        <circle cx="50" cy="94.300" r="6.500" fill="var(--wear-mustard)" />
        <path d="M46.800 94.500l2.300 2.300 4.200-4.600" stroke="var(--wear-cream)" strokeWidth="2" {...line} />
      </>
    ),
  },
  cup: {
    art: (
      <>
        <path d="M91.500 82q-2-2.500 0-5t0-5M98.500 82q-2-2.500 0-5t0-5" stroke="var(--control)" strokeWidth="1.800" {...line} />
        <path d="M105 89h2.500a3.300 3.300 0 0 1 0 6.600H103.500" stroke="var(--wear-coral)" strokeWidth="2.600" {...line} />
        <path d="M86 86H104.500V93.500A7.500 7.500 0 0 1 97 101H93.500A7.500 7.500 0 0 1 86 93.500Z" fill="var(--wear-coral)" />
        <path d="M86 89.500H104.500" stroke="var(--wear-cream)" strokeWidth="2.200" fill="none" />
      </>
    ),
  },
  books: {
    art: (
      <>
        <rect x="86" y="94.500" width="25" height="6.500" rx="1.500" fill="var(--wear-navy)" />
        <rect x="88" y="88" width="21" height="6.500" rx="1.500" fill="var(--wear-coral)" />
        <rect x="86.500" y="81.500" width="23" height="6.500" rx="1.500" fill="var(--wear-mustard)" />
        <path d="M91 97.800H107M92 91.200H105M91 84.800H105.500" stroke="var(--wear-cream)" strokeWidth="1.500" {...line} />
      </>
    ),
  },
  can: {
    art: (
      <>
        <path d="M96 87C96 78.500 108 78.500 108 87" stroke="var(--wear-navy)" strokeWidth="2.600" {...line} />
        <path d="M95.500 97L88 86.500" stroke="var(--wear-navy)" strokeWidth="3.600" {...line} />
        <path d="M84.500 88L90.500 83.500" stroke="var(--wear-navy)" strokeWidth="3" {...line} />
        <path d="M94 86H110L111.500 101H92.500Z" fill="var(--wear-navy)" stroke="var(--wear-navy)" strokeWidth="1.500" strokeLinejoin="round" />
        <path d="M94.500 92H109.800" stroke="var(--wear-mustard)" strokeWidth="2.400" {...line} />
      </>
    ),
  },
};
