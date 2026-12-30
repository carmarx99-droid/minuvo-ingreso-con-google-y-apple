/**
 * Brote en 2D, listo para actuar. El cuerpo, las hojas, los colores y la ropa son los mismos dibujos de la app
 * (`src/ui/Brote.tsx` y `src/ui/accessories.tsx`): si cambian allá, hay que traerlos otra vez.
 * No se mueve solo: quien lo usa le dice cómo está en cada instante. Así sirve en Remotion y para dibujar cuadro a cuadro.
 */
import type { ReactNode } from 'react';

export const TONOS = { menta: '#A9D9B4', cielo: '#9CC7E8', lila: '#C3B3E6', rosa: '#EDB1C3', durazno: '#F3BD98', miel: '#EBCB78' } as const;
export type Tono = keyof typeof TONOS;
const C = {
  hoja: '#4F9E70', cara: '#16302A', flor: '#E9A25F', centro: '#F4F7F5', seco: '#A8927A',
  coral: '#D8654F', mostaza: '#E3AE45', marino: '#3F6189', crema: '#F8EEDC', paja: '#E6C883', sombra: '#B34C39', humo: '#6B7F78',
} as const;

/** Nueve bocas para hablar. La letra dice con qué sonido va cada una. */
export const BOCAS = {
  sonrisa: { d: 'M43 82q7 7.5 14 0' },                              // en reposo, contento
  MBP: { d: 'M45 84.5h10' },                                        // labios juntos: m, b, p
  A: { d: 'M42.5 80.5q7.5-2 15 0q-.5 11.5-7.5 11.500t-7.5-11.500z', llena: true },
  E: { d: 'M42 81.500q8-1.5 16 0q-1.5 7-8 7t-8-7z', llena: true },
  I: { d: 'M42 82.500q8-1 16 0q-2 4-8 4t-8-4z', llena: true },
  O: { d: 'M50 80a4.3 5.2 0 1 0 .010 0z', llena: true },
  U: { d: 'M50 82a2.7 3.2 0 1 0 .010 0z', llena: true },
  FV: { d: 'M44 83.500q6 3.5 12 0M46.5 82.500h7' },                 // f, v
  LS: { d: 'M43.5 82q6.5-1 13 0q-1.5 5-6.5 5t-6.5-5zM47 86.500q3-2 6 0', llena: true }, // l, n, d, t, s, r
} as const satisfies Record<string, { d: string; llena?: boolean }>;
export type Boca = keyof typeof BOCAS;

/** Ocho estados. «sinEnergia» acompaña: nunca se usa como castigo por no haber hecho algo. */
export const EMOCIONES = {
  calma: { ojos: 'pildora', boca: 'M45 83.500q5 3.5 10 0', hojas: 0 },
  feliz: { ojos: 'pildora', boca: 'M43 82q7 7.5 14 0', hojas: -.15 },
  orgullo: { ojos: 'arco', boca: 'M42 81q8 10.5 16 0z', hojas: -.35 },
  curioso: { ojos: 'grande', boca: 'M46.5 84.500q3.5 2 7 0', hojas: -.2 },
  concentrado: { ojos: 'corto', boca: 'M46 84.500h8', hojas: 0 },
  sorpresa: { ojos: 'grande', boca: 'M50 81.500a3 3.8 0 1 0 .010 0z', hojas: -.5 },
  sinEnergia: { ojos: 'corto', boca: 'M45 85.500q5-2 10 0', hojas: 1 },
  descanso: { ojos: 'cerrado', boca: 'M47 85h6', hojas: .25 },
} as const;
export type Emocion = keyof typeof EMOCIONES;

export type Accesorio = 'beanie' | 'straw' | 'crown' | 'glasses' | 'shades' | 'scarf' | 'bowtie' | 'medal' | 'cup' | 'books' | 'can';
interface Prenda { dibujo: ReactNode; /** Cuánto sube la planta para asomar por encima. */ sube?: number }
/** Uno por lugar. La app tiene además una prenda sorpresa: no se muestra en videos. */
const LUGAR: Record<Accesorio, 'cabeza' | 'cara' | 'cuello' | 'lado'> = {
  beanie: 'cabeza', straw: 'cabeza', crown: 'cabeza', glasses: 'cara', shades: 'cara', scarf: 'cuello', bowtie: 'cuello', medal: 'cuello', cup: 'lado', books: 'lado', can: 'lado',
};
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const petals = [[28, 57], [38.5, 51.6], [50, 49.6], [61.5, 51.6], [72, 57]] as const;

const ROPERO: Record<Accesorio, Prenda> = {
  beanie: {
    sube: 17,
    dibujo: (
      <>
        <path d="M27 57C26 41 37 35 50 35S74 41 73 57Z" fill={C.coral} />
        <path d="M39 38.500C36 43 35 48 35 53M50 36.500V52M61 38.500C64 43 65 48 65 53" stroke={C.sombra} strokeWidth="1.6" {...line} />
        <path d="M25 55.500Q50 47 75 55.5" stroke={C.crema} strokeWidth="8" {...line} />
      </>
    ),
  },
  straw: {
    sube: 17,
    dibujo: (
      <>
        <ellipse cx="50" cy="55" rx="36" ry="6.5" fill={C.paja} />
        <path d="M33 55C33 41 39 35 50 35S67 41 67 55Q50 60 33 55Z" fill={C.paja} />
        <path d="M33.2 49.500Q50 55 66.8 49.500L67 55Q50 60 33 55Z" fill={C.coral} />
      </>
    ),
  },
  crown: {
    sube: 5,
    dibujo: (
      <>
        <path d="M27 58Q50 41 73 58" stroke={C.hoja} strokeWidth="3" {...line} />
        {petals.map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`} fill={i % 2 ? C.coral : C.crema}>
            <circle r="3.2" cy="-3" /><circle r="3.2" cx="2.9" cy="-.900" /><circle r="3.2" cx="1.8" cy="2.5" />
            <circle r="3.2" cx="-1.8" cy="2.5" /><circle r="3.2" cx="-2.9" cy="-.900" />
            <circle r="2" fill={C.mostaza} />
          </g>
        ))}
      </>
    ),
  },
  glasses: {
    dibujo: (
      <g stroke={C.marino} strokeWidth="2.6" {...line}>
        <circle cx="38" cy="73.7" r="8.8" /><circle cx="62" cy="73.7" r="8.8" />
        <path d="M46.8 72.500q3.2-2.4 6.4 0M29.2 72.200L21 70M70.8 72.200L79 70" />
      </g>
    ),
  },
  shades: {
    dibujo: (
      <>
        <path d="M20 68.500L28 67.500H72L80 68.5" stroke={C.cara} strokeWidth="2.8" {...line} />
        <path d="M27.5 67.500H48V71C48 77 44 80.5 38 80.500S27.5 77 27.5 71ZM52 67.500H72.500V71C72.5 77 68 80.5 62 80.500S52 77 52 71Z" fill={C.cara} />
        <path d="M32 71.500L36.5 71M56.5 71.500L61 71" stroke={C.crema} strokeWidth="1.8" {...line} />
      </>
    ),
  },
  scarf: {
    dibujo: (
      <>
        <path d="M27 86L9.5 90 12.5 100.5 28 95Z" fill={C.sombra} stroke={C.sombra} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 92.500L16.3 98.5" stroke={C.crema} strokeWidth="2.2" {...line} />
        <path d="M21 85.500Q50 98 79 85.500L76.8 92.500Q50 104.5 23.2 92.500Z" fill={C.coral} stroke={C.coral} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M33 90.300L35 96.800M44.5 92.300L45.2 98.600M55.5 92.300L54.8 98.600M67 90.300L65 96.8" stroke={C.crema} strokeWidth="2.2" {...line} />
      </>
    ),
  },
  bowtie: {
    dibujo: (
      <>
        <path d="M50 95.500L38.5 89.800Q36.5 95.5 38.5 101.200ZM50 95.500L61.5 89.800Q63.5 95.5 61.5 101.200Z" fill={C.marino} stroke={C.marino} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="50" cy="95.5" r="3.2" fill={C.mostaza} />
      </>
    ),
  },
  medal: {
    dibujo: (
      <>
        <path d="M30 86L50 92L70 86" stroke={C.marino} strokeWidth="4" {...line} />
        <circle cx="50" cy="94.3" r="6.5" fill={C.mostaza} />
        <path d="M46.8 94.500l2.3 2.3 4.2-4.6" stroke={C.crema} strokeWidth="2" {...line} />
      </>
    ),
  },
  cup: {
    dibujo: (
      <>
        <path d="M91.5 82q-2-2.5 0-5t0-5M98.5 82q-2-2.5 0-5t0-5" stroke={C.humo} strokeWidth="1.8" {...line} />
        <path d="M105 89h2.500a3.3 3.3 0 0 1 0 6.600H103.5" stroke={C.coral} strokeWidth="2.6" {...line} />
        <path d="M86 86H104.500V93.500A7.5 7.5 0 0 1 97 101H93.500A7.5 7.5 0 0 1 86 93.500Z" fill={C.coral} />
        <path d="M86 89.500H104.5" stroke={C.crema} strokeWidth="2.2" fill="none" />
      </>
    ),
  },
  books: {
    dibujo: (
      <>
        <rect x="86" y="94.5" width="25" height="6.5" rx="1.5" fill={C.marino} />
        <rect x="88" y="88" width="21" height="6.5" rx="1.5" fill={C.coral} />
        <rect x="86.5" y="81.5" width="23" height="6.5" rx="1.5" fill={C.mostaza} />
        <path d="M91 97.800H107M92 91.200H105M91 84.800H105.5" stroke={C.crema} strokeWidth="1.5" {...line} />
      </>
    ),
  },
  can: {
    dibujo: (
      <>
        <path d="M96 87C96 78.5 108 78.5 108 87" stroke={C.marino} strokeWidth="2.6" {...line} />
        <path d="M95.5 97L88 86.5" stroke={C.marino} strokeWidth="3.6" {...line} />
        <path d="M84.5 88L90.5 83.5" stroke={C.marino} strokeWidth="3" {...line} />
        <path d="M94 86H110L111.5 101H92.500Z" fill={C.marino} stroke={C.marino} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M94.5 92H109.8" stroke={C.mostaza} strokeWidth="2.4" {...line} />
      </>
    ),
  },
};

/** Hojas por etapa, de recién sembrado a planta alta. */
const TALLO = [13, 17, 23, 29, 35] as const;
const HOJAS: readonly (readonly [a: number, lado: 1 | -1, talla: number])[][] = [
  [[1, -1, .8], [1, 1, .8]],
  [[1, -1, 1], [1, 1, 1]],
  [[1, -1, 1], [1, 1, 1], [.45, 1, .7]],
  [[1, -1, 1.05], [1, 1, 1.05], [.55, 1, .8], [.35, -1, .7]],
  [[1, -1, 1.1], [1, 1, 1.1], [.62, 1, .9], [.45, -1, .85], [.2, 1, .65]],
];

export interface BroteRigProps {
  tono?: Tono; emocion?: Emocion; accesorios?: readonly Accesorio[]; etapa?: 0 | 1 | 2 | 3 | 4; flor?: boolean;
  /** Mientras habla. Sin boca, usa la de la emoción. */
  boca?: Boca | undefined;
  /** Hacia dónde mira, de -1 a 1 en cada eje. */
  mirada?: readonly [x: number, y: number];
  /** 0 abiertos, 1 cerrados. */
  parpadeo?: number;
  /** Escala del cuerpo, con los pies quietos. Sale de `aplasta()`. */
  escala?: readonly [x: number, y: number];
  /** Grados. Llega `T.hojas` segundos después que el cuerpo. */
  inclina?: number; balanceoHojas?: number;
  /** 0 arriba, 1 caídas. Se suma a las de la emoción. */
  caidaHojas?: number;
  /** Sombra de contacto: 0 en el aire, 1 apoyado. */
  apoyo?: number;
  ancho?: number;
}

export function BroteRig({ tono = 'menta', emocion = 'calma', accesorios = [], etapa = 1, flor = false, boca, mirada = [0, 0], parpadeo = 0,
  escala = [1, 1], inclina = 0, balanceoHojas = 0, caidaHojas = 0, apoyo = 1, ancho = 480 }: BroteRigProps) {
  const e = EMOCIONES[emocion], habla: { d: string; llena?: boolean } | undefined = boca && BOCAS[boca];
  const sube = Math.max(0, ...accesorios.map((a) => ROPERO[a].sube ?? 0)), cima = 52 - TALLO[etapa], cae = Math.max(-.6, Math.min(1.2, e.hojas + caidaHojas));
  const de = (l: (typeof LUGAR)[Accesorio]) => accesorios.filter((a) => LUGAR[a] === l).map((a) => <g key={a}>{ROPERO[a].dibujo}</g>);
  const [mx, my] = mirada, abre = Math.max(.08, 1 - parpadeo), gris = emocion === 'sinEnergia';
  const alto = e.ojos === 'grande' ? 5.2 : e.ojos === 'corto' ? 2 : 3.5, relleno = habla ? habla.llena : emocion === 'orgullo' || emocion === 'sorpresa';
  const hoja = ([a, lado, talla]: readonly [number, 1 | -1, number], i: number) => (
    <path key={i} d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" fill={C.hoja}
      transform={`translate(50 ${56 - TALLO[etapa] * a - (a === 1 ? 4 : 0)}) scale(${lado * talla} ${talla}) rotate(${cae * 46 + balanceoHojas * lado * (1 + i * .15)})`} />
  );
  return (
    <svg viewBox="-12 -24 136 136" width={ancho} height={ancho} aria-hidden="true" overflow="visible">
      <ellipse cx="50" cy="102" rx={30 * (.6 + .4 * apoyo)} ry={3.4} fill="#0C2A20" opacity={.08 + .2 * apoyo} />
      <g transform={`translate(50 101) rotate(${inclina}) scale(${escala[0]} ${escala[1]}) translate(-50 -101)`}>
        <g transform={`translate(0 ${-sube})`}>
          <g transform={`rotate(${balanceoHojas * .35} 50 56)`}>
            <path d={`M50 56V${cima}`} stroke={C.hoja} strokeWidth="4" strokeLinecap="round" />
            {HOJAS[etapa]!.map(hoja)}
            {flor && (
              <g transform={`translate(50 ${cima - 7})`} fill={C.flor}>
                <circle r="4.6" cy="-5" /><circle r="4.6" cx="4.8" cy="-1.5" /><circle r="4.6" cx="3" cy="4" /><circle r="4.6" cx="-3" cy="4" /><circle r="4.6" cx="-4.8" cy="-1.5" />
                <circle r="3" fill={C.centro} />
              </g>
            )}
          </g>
        </g>
        <path d="M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z" fill={TONOS[tono]} />
        {gris && <path d="M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z" fill={C.seco} opacity=".3" />}
        <g transform={`translate(${mx * 3.2} ${my * 2.4})`} stroke={C.cara} strokeLinecap="round" fill="none">
          {e.ojos === 'arco' ? <path d="M34 75q4-5.5 8 0M58 75q4-5.5 8 0" strokeWidth="3.4" />
            : e.ojos === 'cerrado' ? <path d="M34 75q4 3.5 8 0M58 75q4 3.5 8 0" strokeWidth="3.4" />
              : <g strokeWidth="5.6">{[38, 62].map((x) => <path key={x} d={`M${x} ${73.75 - alto * abre / 2}v${alto * abre}`} />)}</g>}
        </g>
        <path d={habla?.d ?? e.boca} transform={`translate(${mx * 2.2} ${my * 1.6})`} fill={relleno ? C.cara : 'none'} stroke={C.cara} strokeWidth={relleno ? 1.6 : 3} strokeLinecap="round" strokeLinejoin="round" />
        {de('cara')}{de('cuello')}{de('cabeza')}
      </g>
      {de('lado')}
    </svg>
  );
}
