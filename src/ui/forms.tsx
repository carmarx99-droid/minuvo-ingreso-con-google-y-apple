import type { ReactNode } from 'react';
import type { Grown } from '../domain/index.ts';

/** Una hoja: dónde nace, hacia qué lado, su tamaño y cuánto gira (en positivo baja). */
export type LeafAt = readonly [x: number, y: number, side: 1 | -1, size: number, turn?: number];

/** Lo que cambia cuando Brote crece con los retos que termina. En sus mismas coordenadas. */
interface Form {
  /** El cuerpo. */
  skin: string;
  /** Hasta dónde llega el dibujo: a cada lado del centro, y abajo. */
  half: number;
  floor: number;
  /** Cuánto más grande se ve en el mismo lugar. */
  scale: number;
  /** Los objetos se corren para no quedar debajo del brazo. */
  aside: readonly [x: number, y: number];
  /** Brazo y pierna izquierdos, con su sombra; los derechos son su reflejo. */
  arm?: readonly [shape: string, shade: string];
  leg?: readonly [shape: string, shade: string];
  /** Con planta propia: ya no depende de los días activos. */
  plant?: { top: number; back?: ReactNode; leaves: readonly LeafAt[]; small?: readonly LeafAt[]; wood: ReactNode; flowers: readonly (readonly [x: number, y: number, size: number])[] };
  /** Cuánto de lo que pide un sombrero sube la planta: el tronco grueso se apoya en él. */
  lift?: number;
  /** Lo que se le ajusta a la ropa, por lugar. */
  fit?: Partial<Record<'head' | 'face' | 'neck', string>>;
}
const ROUND = 'M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z';
const twig = (d: string, width: number) => <path d={d} strokeWidth={width} />;

export const FORMS: Record<Grown, Form> = {
  0: { skin: ROUND, half: 36, floor: 102, scale: 1, aside: [0, 0] },
  1: {
    skin: ROUND, half: 36, floor: 107, scale: 1.08, aside: [0, 4.6],
    leg: ['M35.500 97C36 102.800 38 105.800 40.500 105.800 43.300 105.800 44.900 103.300 45.200 99Z', 'M38.500 99.600Q41 103 44.700 103.300L45.200 99Z'],
  },
  2: {
    skin: ROUND, half: 40, floor: 109.5, scale: 1.18, aside: [5.5, 7.4],
    arm: ['M18.300 77.800C14.500 81.800 12.700 85.500 12.700 88 12.700 92.200 16.700 93 21 89L25 86Z', 'M19 83Q17.700 86.300 18.700 89.800L22 87.600Z'],
    leg: ['M35.500 97C36.500 104.500 39 108.500 41.200 108.500 43.800 108.500 44.800 105 45.200 99Z', 'M39.500 100Q41.600 103.200 44.700 104.100L45.200 99Z'],
    plant: {
      top: 9,
      leaves: [[46.700, 37.600, -1, 1], [53.500, 37.300, 1, 1, 4.600], [52.500, 25, 1, 0.750, -21]],
      small: [[48.800, 25.900, -1, 0.425, -24]],
      wood: (
        <>
          {twig('M50 58V40.500', 3.6)}{twig('M50 43.500C49.600 40.800 48.200 39 46.300 37.300', 2.4)}{twig('M50 43.500C50.400 40.800 51.800 39 53.900 37', 2.4)}
          {twig('M50 42C50 34 51 28.500 53 24.300', 2.4)}{twig('M50.800 31C50.500 28.800 49.800 27.300 48.700 25.700', 1.5)}
        </>
      ),
      flowers: [[49.500, 13, 0.900]],
    },
  },
  3: {
    skin: 'M50 49c17.500 0 28.500 13 28.500 29S67 101.800 50 101.800 21.500 93 21.500 78 32.500 49 50 49Z', half: 41, floor: 110, scale: 1.34, aside: [4, 8],
    arm: ['M21.500 77.700C17 82 14.800 87 14.800 90.300 14.800 94.500 18.200 94.500 19.400 91.200 20 93.200 21.600 92.600 21.600 89.600L25 86Z', 'M22 82.600Q20.700 86 21.600 89.600L25 86Z'],
    leg: ['M35.400 98C35.800 101.500 36.300 103.500 36.900 105.200 34.400 106.200 33.900 109 37.700 109 41.500 109.200 44 108.600 44.400 107L45.200 98Z', 'M39.500 101Q41.500 104 44.700 105.100L45.200 99Z'],
    plant: {
      top: -9,
      back: (
        <g className="brote-sprout">
          {twig('M35.300 13.600L33.200 11', 1.1)}{twig('M65 15.800L66.800 13', 1.1)}
        </g>
      ),
      small: [[32.900, 10.900, -1, 0.220, -57], [32.900, 10.900, -1, 0.235, 12], [66.900, 12.800, 1, 0.214, -57], [66.900, 12.800, 1, 0.230, 12]],
      leaves: [
        [29.900, 29.200, -1, 0.500, 32], [71.700, 29.900, 1, 0.480, 14],
        [43.700, 35.500, -1, 0.830, 38], [55.500, 36.500, 1, 0.870, 30],
        [46.700, 26.200, -1, 1], [53.500, 25.800, 1, 1, 4.600],
        [49.200, 14.700, -1, 0.680, -15], [52.500, 13.500, 1, 0.750, -21],
        [49.200, 2.400, -1, 0.510, -23], [50.700, 2.200, 1, 0.300, -28],
      ],
      wood: (
        <>
          <path stroke="none" d="M48.060 43.300L48.200 32C48.600 26 49.300 22 50.500 16H51.900C51.500 22 51.200 27 51.600 32L52.700 43.300C52.900 46 53 48.500 53.400 49.800 53.900 51 54.600 51.600 55.400 52 57 52.800 57.600 53.800 57 54 56 54.200 53.500 53 52 52.700 51.200 52.600 51.100 52.900 51.500 53.600 52.200 55 52.300 56 51.900 56.300 51.400 56.500 51.200 55.800 50.600 55 49.800 54 49 53.400 48.300 52.700 47.500 52.100 45.500 52.900 44 53.300 42.700 53.600 42 53.300 42.600 52.800 44 51.800 45.900 51.300 46.700 49.600 47.600 47.800 48 45.500 48.060 43.300Z" />
          {twig('M49.300 42C48.200 38.800 46.400 36.800 43.300 35.600', 2.2)}{twig('M51.500 42C52.200 39.200 53.800 37.600 55.900 36.500', 2.2)}
          {twig('M49.700 32C49 29.500 48 27.800 46.300 26.200', 2.2)}{twig('M50.400 32C51 29.500 52 27.800 53.900 25.800', 2.2)}
          {twig('M50.700 27C51 21 51.600 16.500 52.900 13', 2)}{twig('M50.700 20C50.400 17.500 49.900 16 49 14.300', 1.5)}
          {twig('M51.300 17C51.500 10.500 50.800 6 49.100 2.200', 1.4)}{twig('M50.900 8C50.500 5.500 50.500 4 50.800 2', 1)}
          {twig('M37.600 31.700C35 29.900 32.500 29.200 29.500 29.200', 1.2)}{twig('M67.500 31.700C69 30.600 70.300 30 72 29.700', 1.2)}
        </>
      ),
      flowers: [[49.800, -8, 0.850], [37.500, 30, 0.550], [63.500, 31, 0.550]],
    },
    lift: 0.45,
    fit: {
      head: 'translate(50 60) scale(.84) translate(-50 -58.500)',
      face: 'translate(50 74) scale(.95) translate(-50 -74)',
      neck: 'translate(50 93) scale(.92) translate(-50 -92)',
    },
  },
};
