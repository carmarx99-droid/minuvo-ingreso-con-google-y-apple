import type { ReactNode } from 'react';
import type { AccessoryId } from '../domain/index.ts';

interface Drawing {
  art: ReactNode;
  /** Va detrás del cuerpo. */
  behind?: ReactNode;
  /** Cuánto sube la planta para asomar por encima. */
  lift?: number;
  /** Cuánto sobresale a cada lado: el dibujo se ensancha para que no quede cortado al compartirlo. */
  wide?: number;
}
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
/** Lo mismo a los dos lados. */
const both = (half: ReactNode) => <>{half}<g transform="translate(100 0) scale(-1 1)">{half}</g></>;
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
    wide: 13,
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

  // ---------- Los premios del Modo Estricto ----------

  headband: {
    lift: 2,
    art: (
      <>
        <path d="M77 62.500L91 57.500 88 65ZM77 64L89.500 69 83.500 72Z" fill="var(--wear-navy)" stroke="var(--wear-navy)" strokeWidth="1.500" strokeLinejoin="round" />
        <path d="M22 63.500Q50 53 78 63.500" stroke="var(--wear-navy)" strokeWidth="7" {...line} />
        <path d="M23 63.200Q50 53 77 63.200" stroke="var(--wear-mustard)" strokeWidth="1.800" {...line} />
      </>
    ),
  },
  moon: {
    art: (
      <>
        <path d="M27.500 87Q50 98 72.500 87" stroke="var(--wear-navy)" strokeWidth="2.200" {...line} />
        <path d="M52.600 89A6.600 6.600 0 1 0 56.800 98.200 5.300 5.300 0 1 1 52.600 89Z" fill="var(--wear-mustard)" stroke="var(--wear-mustard)" strokeWidth="1.200" strokeLinejoin="round" />
      </>
    ),
  },
  lantern: {
    art: (
      <>
        <path d="M92.500 81.500C92.500 72.500 103.500 72.500 103.500 81.500" stroke="var(--wear-navy)" strokeWidth="2.200" {...line} />
        <path d="M89.500 85H106.500L105 97H91Z" fill="var(--wear-straw)" />
        <path d="M98 87C101.500 90.500 101.800 93 100.500 95 99.300 96.700 96.700 96.700 95.500 95 94.200 93 95.500 91.500 98 87Z" fill="var(--wear-coral)" />
        <path d="M89.500 85L91 97M106.500 85L105 97" stroke="var(--wear-navy)" strokeWidth="2" {...line} />
        <path d="M91 80.500H105L108 85.500H88ZM89 96.500H107V101H89Z" fill="var(--wear-navy)" stroke="var(--wear-navy)" strokeWidth="1.200" strokeLinejoin="round" />
      </>
    ),
  },
  laurel: {
    lift: 4,
    art: both(
      <>
        <path d="M26.500 65C25 56 33 49.500 45 48.500" stroke="var(--wear-straw)" strokeWidth="2.200" {...line} />
        {([[23.500, 62, -98], [30.500, 60.500, -40], [25.500, 54.500, -72], [34.500, 55, -24], [31.500, 48.800, -52], [40, 51.500, -8], [39.500, 45.500, -26]] as const).map(([x, y, turn]) => (
          <path key={x} d="M-5.200 0Q0-4.600 5.200 0 0 4.600-5.200 0Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill="var(--wear-mustard)" />
        ))}
      </>,
    ),
  },
  mask: {
    art: (
      <>
        <path fillRule="evenodd" fill="var(--wear-navy)" d="M19 69C29 62.500 41 63.500 50 68.500 59 63.500 71 62.500 81 69 80 78 71 83 62 81.500 57 80.500 53 78.500 50 77 47 78.500 43 80.500 38 81.500 29 83 20 78 19 69ZM38 67.300A5.400 6.300 0 1 0 38 79.900 5.400 6.300 0 1 0 38 67.300ZM62 67.300A5.400 6.300 0 1 0 62 79.900 5.400 6.300 0 1 0 62 67.300Z" />
        <path d="M23.500 69.500Q27 67 31 66.600M76.500 69.500Q73 67 69 66.600" stroke="var(--wear-mustard)" strokeWidth="1.800" {...line} />
      </>
    ),
  },
  telescope: {
    art: (
      <>
        <path d="M97 88L89.500 101M97 88V101M97 88L104.500 101" stroke="var(--wear-navy)" strokeWidth="2.600" {...line} />
        <g transform="translate(97 85) rotate(-32)">
          <rect x="-13.500" y="-3" width="8" height="6" rx="1.500" fill="var(--wear-navy)" />
          <rect x="-7" y="-4" width="13" height="8" fill="var(--wear-mustard)" />
          <rect x="5" y="-5.500" width="9.500" height="11" rx="1.500" fill="var(--wear-coral)" />
          <path d="M-1.500-4V4" stroke="var(--wear-cream)" strokeWidth="1.800" fill="none" />
        </g>
        <circle cx="97" cy="88" r="2.600" fill="var(--wear-navy)" />
      </>
    ),
  },
  gold: {
    lift: 13,
    art: (
      <>
        <path d="M29.500 57.500L26.500 42.500 38.500 48.500 50 37 61.500 48.500 73.500 42.500 70.500 57.500Q50 50 29.500 57.500Z" fill="var(--wear-mustard)" stroke="var(--wear-mustard)" strokeWidth="2" strokeLinejoin="round" />
        <path d="M30.500 55.300Q50 48 69.500 55.300" stroke="var(--wear-straw)" strokeWidth="2" {...line} />
        <g fill="var(--wear-straw)"><circle cx="26.500" cy="41.500" r="2.600" /><circle cx="50" cy="36" r="3" /><circle cx="73.500" cy="41.500" r="2.600" /></g>
        <path d="M50 43.500L52.800 47 50 50.500 47.200 47Z" fill="var(--wear-coral)" />
      </>
    ),
  },
  wings: {
    wide: 16,
    behind: both(
      <>
        <path d="M32 92C22 94 13 91 9 84 17 81 27 83 34 87Z" fill="var(--wear-mustard)" />
        <path d="M32 88C19 88 8 82 4 72 15 71 27 76 34 83Z" fill="var(--wear-straw)" />
        <path d="M32 84C17 80 4 70 1 55 14 57 28 66 35 78Z" fill="var(--wear-mustard)" />
      </>,
    ),
    art: (
      <>
        <path d="M24 88.500Q50 100 76 88.500" stroke="var(--wear-mustard)" strokeWidth="2.200" {...line} />
        <path d="M50 90L54 94.700 50 99.400 46 94.700Z" fill="var(--wear-straw)" stroke="var(--wear-mustard)" strokeWidth="1.600" strokeLinejoin="round" />
      </>
    ),
  },
  trophy: {
    art: (
      <>
        <path d="M89.500 78.500C83 77.500 84 87.500 92 87.500M106.500 78.500C113 77.500 112 87.500 104 87.500" stroke="var(--wear-mustard)" strokeWidth="2.400" {...line} />
        <path d="M88.500 75H107.500C107.500 85 104 90.500 98 90.500S88.500 85 88.500 75Z" fill="var(--wear-mustard)" />
        <path d="M98 90V96" stroke="var(--wear-mustard)" strokeWidth="3.600" {...line} />
        <path d="M91.500 95.500H104.500L106 101H90Z" fill="var(--wear-navy)" stroke="var(--wear-navy)" strokeWidth="1.200" strokeLinejoin="round" />
        <path d="M98 77.300L99.400 80.200 102.600 80.600 100.300 82.900 100.800 86.100 98 84.600 95.200 86.100 95.700 82.900 93.400 80.600 96.600 80.200Z" fill="var(--wear-cream)" />
      </>
    ),
  },
};
