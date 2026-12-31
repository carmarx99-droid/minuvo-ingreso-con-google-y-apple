import { use, type CSSProperties } from 'react';
import { SLOTS, type CompanionLook, type CompanionState, type Grown } from '../domain/index.ts';
import { DRAWINGS } from './accessories.tsx';
import { FORMS, type LeafAt } from './forms.tsx';
import { OwnLook, OwnWilt } from './ownLook.ts';

/** Altura del tallo y hojas por etapa. Cada etapa agrega; ninguna quita. */
const STEM = [13, 17, 23, 29, 35] as const;
const LEAVES: readonly [at: number, side: 1 | -1, size: number][][] = [
  [[1, -1, 0.8], [1, 1, 0.8]],
  [[1, -1, 1], [1, 1, 1]],
  [[1, -1, 1], [1, 1, 1], [0.45, 1, 0.7]],
  [[1, -1, 1.05], [1, 1, 1.05], [0.55, 1, 0.8], [0.35, -1, 0.7]],
  [[1, -1, 1.1], [1, 1, 1.1], [0.62, 1, 0.9], [0.45, -1, 0.85], [0.2, 1, 0.65]],
];

export interface BroteProps extends CompanionState {
  look?: Pick<CompanionLook, 'tint' | 'wearing'> & { grown?: Grown };
  size?: number;
  /** Cada vez que sube, da un saltito. En 0 no se mueve. */
  cheer?: number;
  /** Un gesto corto: 0 saltito, 1 guiño tímido, 2 sacudida con gotas, 3 estiramiento, 4 saludo con la hoja. */
  move?: number | null;
  /** Sin ninguna animación, para miniaturas. */
  still?: boolean;
  /** Cuánto bajan las hojas, de 0 a 1. Solo mientras se mueve el control de energía, en la bienvenida y en el cierre; si se marchita por hoy bajan del todo. */
  droop?: number;
  /** El ánimo que se está eligiendo, de 1 a 5: reemplaza la expresión. */
  face?: number;
}
/** Hacia dónde saltan las gotas al sacudirse. */
const DROPS = [[-34, -16], [-22, -30], [-6, -36], [12, -34], [26, -26], [36, -12]] as const;
/** Ojos y boca de cada ánimo. El 1 acompaña, no dramatiza. */
const FACES = [
  ['M35 74q3-3 6-1M65 74q-3-3-6-1', 'M44 86q6-4.500 12 0'],
  ['M38 73v3M62 73v3', 'M45 85.500q5-2 10 0'],
  ['M38 72v3.500M62 72v3.500', 'M45 84.500h10'],
  ['M38 72v3.500M62 72v3.500', 'M44 83q6 5 12 0'],
  ['M34 75q4-5.500 8 0M58 75q4-5.500 8 0', 'M42 81q8 10.500 16 0z'],
] as const;

/**
 * La mascota en versión serena: una figura plana que respira y parpadea.
 * Es decorativa; lo que comunica está también en el texto, así que se oculta a lectores de pantalla.
 */
export function Brote({ look: given, size = 104, cheer = 0, move = null, still, droop = 0, ...rest }: BroteProps) {
  const own = use(OwnLook), look = given ?? own;
  // Sin `look` propio es la mascota de esta persona: si hoy quedó sin fuerza, se ve así donde sea que salga.
  const weak = use(OwnWilt) && given === undefined;
  const { stage } = rest;
  const mood = weak ? 'wilted' : rest.mood, bloom = !weak && rest.bloom, face = weak ? undefined : rest.face;
  const worn = SLOTS.flatMap((slot) => look.wearing[slot] ?? []);
    const wide = Math.max(0, ...worn.map((id) => DRAWINGS[id].wide ?? 0));
  const grown = look.grown ?? 0, form = FORMS[grown], tree = form.plant;
  const lift = Math.max(0, ...worn.map((id) => DRAWINGS[id].lift ?? 0)) * (form.lift ?? 1);
  const top = tree?.top ?? 52 - STEM[stage];
  const y = top - lift - (tree ? 12 : 22); // el dibujo empieza donde termina la planta: crecer la hace más alta, no más chica
  const height = form.floor - y;
  const left = Math.max(form.half, wide && 50 - 14 + wide), right = Math.max(left, look.wearing.side ? 64 + form.aside[0] : 0);
  const width = left + right;
  const px = (size * form.scale) / 100;
  const wilted = mood === 'wilted' && face === undefined;
  const [eyes, mouth] = FACES[(wilted ? 1 : face ?? 0) - 1] ?? [];
  const fall = wilted ? 1 : droop;
  const leaf = ([x, at, side, s, turn = 0]: LeafAt, vein: boolean, key?: number) => (
    <g key={key} fill="var(--brote-leaf)" className="brote-leaf" style={{ transform: `translate(${x}px, ${at}px) scale(${side * s}, ${s}) rotate(${turn + fall * 46}deg)` }}>
      <path d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" />
      {vein && <path d="M.300-.900C4-5 9-8 14.300-8.400 9-6.600 4.500-4-.800.400Z" fill="var(--brote-face)" opacity=".18" />}
    </g>
  );
  /** La segunda es la que saluda: gira desde donde nace. Con brazos, saluda la mano. */
  const leaves: readonly LeafAt[] = tree?.leaves ?? LEAVES[stage]!.map(([at, side, s]) => [50, 56 - STEM[stage] * at - (at === 1 ? 4 : 0), side, s] as const);
  const draw = (slots: readonly (typeof SLOTS)[number][]) =>
    slots.map((slot) => {
      const id = look.wearing[slot];
      return id && <g key={id} transform={slot === 'side' ? (grown ? `translate(${form.aside.join(' ')})` : undefined) : form.fit?.[slot]}>{DRAWINGS[id].art}</g>;
    });
  const hat = look.wearing.head !== undefined;
  const plant = (
    <g transform={`translate(0 ${-lift})`}>
      <g className="brote-plant">
        {tree ? (
          <>
            <g className="brote-stem" fill="none" stroke="var(--brote-leaf)" strokeLinecap="round">{tree.back}</g>
            <g className={grown === 3 ? 'brote-sprout' : undefined}>{tree.small?.map((l, i) => leaf(l, false, i))}</g>
            {leaves.map((l, i) => leaf(l, true, i))}
            <g className="brote-stem brote-wood" fill="var(--brote-leaf)" stroke="var(--brote-leaf)" strokeLinecap="round">{tree.wood}</g>
          </>
        ) : (
          <>
            <path d={wilted ? `M50 56C50 ${top + 8} 51 ${top} 55 ${top - 1}` : `M50 56V${top}`} className="brote-stem" fill="none" stroke="var(--brote-leaf)" strokeWidth="4" strokeLinecap="round" />
            {leaves.map((l, i) => (i === 1 ? <g key={i} className="brote-wave">{leaf(l, grown > 0)}</g> : leaf(l, grown > 0, i)))}
          </>
        )}
        {bloom && (tree?.flowers ?? [[50, top - 7, 1] as const]).map(([x, at, s]) => (
          <g key={x} transform={`translate(${x} ${at}) scale(${s})`}>
            <g className="brote-bloom" fill="var(--brote-bloom)">
              <circle r="4.6" cy="-5" /><circle r="4.6" cx="4.8" cy="-1.5" /><circle r="4.6" cx="3" cy="4" />
              <circle r="4.6" cx="-3" cy="4" /><circle r="4.6" cx="-4.8" cy="-1.5" />
              <circle r="3" fill="var(--bg)" />
            </g>
          </g>
        ))}
      </g>
    </g>
  );
  const limb = (part: readonly [string, string] | undefined, name: string) => part && ([1, -1] as const).map((side) => (
    <g key={side} transform={side === 1 ? undefined : 'translate(100 0) scale(-1 1)'}>
      <g className={`${name}${side === -1 ? ' brote-hand' : ''}`}>
        <path className="brote-skin" d={part[0]} fill="var(--brote)" />
        <path d={part[1]} fill="var(--brote-leaf)" opacity=".42" />
      </g>
    </g>
  ));
  return (
    <svg className="brote" data-mood={mood} data-face={face} data-stage={stage} data-tint={look.tint} data-wearing={worn.join(' ') || undefined}
      data-still={still || undefined} data-move={move ?? undefined} data-grown={grown || undefined} viewBox={`${50 - left} ${y} ${width} ${height}`} width={px * width} height={px * height} aria-hidden="true">
      <g className="brote-move">
      <g key={cheer} className="brote-hop" data-on={cheer > 0 || undefined}>
        {worn.map((id) => <g key={id}>{DRAWINGS[id].behind}</g>)}
        <g className="brote-body">
          {limb(form.leg, 'brote-leg')}
          {limb(form.arm, 'brote-arm')}
          {grown === 3 && [[18.200, 81.300, -1, 0.270, -46], [18.200, 81.300, -1, 0.270, 26]].map((l, i) => leaf(l as unknown as LeafAt, false, i))}
          {/* El árbol echa raíces por delante; con algo en la cabeza, vuelve a salir de atrás. */}
          {(grown < 3 || hat) && plant}
          <path className="brote-skin" d={form.skin} fill="var(--brote)" />
          {grown === 3 && !hat && (
            <>
              {plant}
              <path d="M56.500 51.300Q56.600 49.400 58 48.300" className="brote-stem" fill="none" stroke="var(--brote-leaf)" strokeWidth="1" strokeLinecap="round" />
              {leaf([57.900, 48.300, 1, 0.215], false)}
            </>
          )}
          <g className="brote-eyes" fill="none" stroke="var(--brote-face)" strokeWidth="3.4" strokeLinecap="round">
            {eyes ? <path d={eyes} strokeWidth={eyes.includes('q') ? 3.4 : 5.6} /> : mood === 'rest' ? (
              <path d="M34 75q4 3.5 8 0M58 75q4 3.5 8 0" />
            ) : (
              <g strokeWidth="5.6"><path d="M38 72v3.500" /><path className="brote-wink" d="M62 72v3.500" /></g>
            )}
          </g>
          <path
            d={mouth ?? (mood === 'happy' ? 'M43 82q7 7.5 14 0' : mood === 'rest' ? 'M47 85h6' : 'M45 83.500q5 3.5 10 0')}
            fill={face === 5 ? 'var(--brote-face)' : 'none'} stroke="var(--brote-face)" strokeWidth="3" strokeLinecap="round"
          />
          {draw(['face', 'neck', 'head'])}
        </g>
      </g>
      </g>
      {move === 2 && DROPS.map(([x, dy], i) => (
        <ellipse key={i} className="brote-drop" cx="50" cy="52" rx="2.6" ry="3.4" fill={i % 2 ? 'var(--brote-leaf)' : 'var(--brote-bloom)'} style={{ '--dx': `${x}px`, '--dy': `${dy}px` } as CSSProperties} />
      ))}
      {draw(['side'])}
    </svg>
  );
}
