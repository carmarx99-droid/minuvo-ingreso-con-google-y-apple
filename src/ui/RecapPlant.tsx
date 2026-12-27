import type { ReactNode } from 'react';
import type { RecapPlant as PlantId } from '../domain/index.ts';

const LEAF = 'M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z';
const leaf = (x: number, y: number, side: 1 | -1, size = 1, turn = 0) =>
  <path key={`${x},${y},${side}`} d={LEAF} fill="var(--brote-leaf)" transform={`translate(${x} ${y}) scale(${side * size} ${size}) rotate(${turn})`} />;
const stem = (d: string, width = 4) => <path d={d} fill="none" stroke="var(--brote-leaf)" strokeWidth={width} strokeLinecap="round" />;
const around = (n: number, draw: (angle: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw((i * 360) / n));

/** Lo que crece encima de la mascota: nace en (50, 88) y sube. */
const ART: Record<PlantId, ReactNode> = {
  sprout: <>{stem('M50 88V62')}{leaf(50, 64, 1, 1.15)}{leaf(50, 64, -1, 1.15)}</>,
  sunflower: (
    <>
      {stem('M50 88V40', 4.5)}{leaf(50, 72, 1, 0.95)}{leaf(50, 78, -1, 0.95)}
      <g transform="translate(50 28)">
        {around(14, (a) => <ellipse key={a} cy="-17" rx="5" ry="10" fill="var(--wear-mustard)" transform={`rotate(${a})`} />)}
        <circle r="12.500" fill="var(--wear-shade)" />
        {around(7, (a) => <circle key={a} cy="-7.500" r="1.300" fill="var(--wear-straw)" transform={`rotate(${a})`} />)}
      </g>
    </>
  ),
  oak: (
    <>
      <path d="M44 90C46 74 45 66 38 56L44 53 49 62V46H54V62L60 52 65 55C56 66 55 76 57 90Z" fill="var(--bloom-dry)" />
      <g fill="var(--brote-leaf)"><circle cx="28" cy="42" r="15" /><circle cx="72" cy="42" r="15" /><circle cx="38" cy="24" r="16" /><circle cx="62" cy="24" r="16" /><circle cx="50" cy="40" r="17" /></g>
      <g fill="var(--wear-mustard)"><circle cx="30" cy="38" r="2.800" /><circle cx="47" cy="22" r="2.800" /><circle cx="68" cy="33" r="2.800" /><circle cx="52" cy="45" r="2.800" /></g>
    </>
  ),
  bamboo: (
    <>
      {([[38, 34], [50, 10], [62, 26]] as const).map(([x, top]) => (
        <g key={x} stroke="var(--brote-leaf)" strokeWidth="7" strokeLinecap="round">
          {Array.from({ length: Math.floor((88 - top) / 15) }, (_, i) => <path key={i} d={`M${x} ${86 - i * 15}v-9`} />)}
        </g>
      ))}
      {leaf(53, 20, 1, 0.85, 12)}{leaf(47, 32, -1, 0.85, 12)}{leaf(65, 36, 1, 0.85, 8)}{leaf(35, 44, -1, 0.85, 8)}
    </>
  ),
  cactus: (
    <>
      <g fill="none" stroke="var(--brote-leaf)" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 86V36" strokeWidth="21" /><path d="M50 66H30V50" strokeWidth="10" /><path d="M50 58H70V40" strokeWidth="10" />
      </g>
      <path d="M46 40v3M54 48v3M46 58v3M54 68v3M46 76v3M30 53v3M70 44v3" stroke="var(--wear-cream)" strokeWidth="1.800" strokeLinecap="round" />
      <g transform="translate(50 23)" fill="var(--bloom-rose)">{around(6, (a) => <ellipse key={a} cy="-6" rx="3.600" ry="6.500" transform={`rotate(${a})`} />)}<circle r="3.200" fill="var(--wear-mustard)" /></g>
    </>
  ),
  moonflower: (
    <>
      {stem('M50 88C50 72 46 62 50 46')}{leaf(49, 74, 1, 0.9)}{leaf(48, 66, -1, 0.9)}
      <g transform="translate(50 32)">
        {around(5, (a) => <circle key={a} cy="-10" r="10.500" fill="var(--wear-cream)" transform={`rotate(${a})`} />)}
        {around(5, (a) => <path key={a} d="M0-4V-14" stroke="var(--bloom-lilac)" strokeWidth="2.400" strokeLinecap="round" transform={`rotate(${a})`} />)}
        <circle r="4.500" fill="var(--wear-mustard)" />
      </g>
      <path d="M86 6A10 10 0 1 0 94 20 8 8 0 0 1 86 6Z" fill="var(--wear-straw)" />
      <g fill="var(--wear-cream)"><circle cx="14" cy="14" r="1.700" /><circle cx="22" cy="34" r="1.200" /><circle cx="78" cy="42" r="1.500" /></g>
    </>
  ),
  vine: (
    <>
      {stem('M50 88C30 78 70 68 50 56S30 40 50 30 66 14 54 6', 3.600)}
      {stem('M46 84C26 80 14 66 22 50S14 30 22 24', 3)}{stem('M54 84C76 80 86 66 78 52S88 34 80 26', 3)}
      {leaf(56, 68, 1, 0.7)}{leaf(40, 47, -1, 0.7)}{leaf(56, 24, 1, 0.7)}{leaf(20, 58, -1, 0.65)}{leaf(20, 38, 1, 0.6)}{leaf(80, 60, 1, 0.65)}{leaf(81, 40, -1, 0.6)}
      {([[54, 6, 'coral'], [22, 23, 'mustard'], [80, 25, 'coral'], [46, 60, 'mustard']] as const).map(([x, y, c]) => (
        <g key={`${x}`} transform={`translate(${x} ${y})`} fill={`var(--wear-${c})`}>{around(5, (a) => <circle key={a} cy="-3.600" r="3.300" transform={`rotate(${a})`} />)}<circle r="2.200" fill="var(--wear-cream)" /></g>
      ))}
    </>
  ),
  fern: (
    <>
      {([[-62, 0.82], [-32, 0.96], [0, 1.08], [32, 0.96], [62, 0.82]] as const).map(([turn, size]) => (
        <g key={turn} transform={`translate(50 88) rotate(${turn}) scale(${size})`}>
          {stem('M0 0V-66', 2.600)}
          {[-16, -26, -36, -46, -56].map((y, i) => <g key={y}>{leaf(0, y, 1, 0.62 - i * 0.07, -8)}{leaf(0, y, -1, 0.62 - i * 0.07, -8)}</g>)}
          <ellipse cy="-66" rx="2.600" ry="5" fill="var(--brote-leaf)" />
        </g>
      ))}
    </>
  ),
};

/** La planta del resumen, con la mascota de maceta. Sin mascota queda una maceta lisa. Decorativa: su nombre va en texto. */
export function RecapPlant({ id, tint, face = true, width = 100 }: { id: PlantId; tint?: string; face?: boolean; width?: number }) {
  return (
    <svg data-tint={tint} viewBox="-5 -6 110 148" width={width} height={(width * 148) / 110} aria-hidden="true">
      {ART[id]}
      <g transform="translate(0 38)">
        {face ? (
          <>
            <path d="M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z" fill="var(--brote)" />
            <g fill="none" stroke="var(--brote-face)" strokeLinecap="round"><path d="M38 72v3.500M62 72v3.500" strokeWidth="5.600" /><path d="M43 82q7 7.500 14 0" strokeWidth="3" /></g>
          </>
        ) : <path d="M22 48H78L71 101H29Z" fill="var(--wear-coral)" />}
      </g>
    </svg>
  );
}
