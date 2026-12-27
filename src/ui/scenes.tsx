import type { CSSProperties, ReactNode } from 'react';
import { LIGHTS, sunAt, type LocalTime, type Scene as SceneId } from '../domain/index.ts';

/*
 * Los paisajes de la cabecera de Hoy, como papel recortado. Decorativos: lo que dicen está en texto.
 * Se dibujan en 860 de ancho y un teléfono ve los 430 del centro. Los colores salen del ambiente.
 */
const W = 860, H = 260;
type Spot = readonly [x: number, y: number];

const Layer = ({ depth, children }: { depth: 1 | 2 | 3 | 4; children: ReactNode }) => (
  <svg className="scene-layer" data-depth={depth} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" fill="none">{children}</svg>
);
/** Algo que se enciende al avanzar. Van en orden, de a uno. */
const Lit = ({ n, lit, at: [x, y], children }: { n: number; lit: number; at: Spot; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}><g className="lit" data-on={n < lit || undefined} style={{ transitionDelay: `${n * 45}ms` }}>{children}</g></g>
);
const PETALS = [0, 72, 144, 216, 288];
const FLOWERS = ['var(--bloom-lilac)', 'var(--brote-bloom)', 'var(--bloom-rose)', 'var(--wear-mustard)'];
const flower = (n: number) => FLOWERS[n % FLOWERS.length]!;
const Flower = ({ n, r = 4.4 }: { n: number; r?: number }) => (
  <g fill={flower(n)}>{PETALS.map((a) => <circle key={a} r={r} cy={-r * 1.1} transform={`rotate(${a})`} />)}<circle r={r * 0.66} fill="var(--surface)" /></g>
);
/** El montículo de papel donde se para Brote: la página nace de él. */
const Mound = () => <Layer depth={4}><path d={`M0 ${H}V246C170 250 270 240 332 222S396 207 430 207 500 210 534 224 700 250 ${W} 243V${H}Z`} fill="var(--bg)" /></Layer>;

/* ---------- Invernadero de Luz ---------- */
const POTS: Spot[] = [[340, 228], [522, 229], [296, 238], [566, 238], [252, 244], [610, 244]];
const HUNG: Spot[] = [[308, 92], [552, 92]];
const PANES = [292, 346, 514, 568];
/** Nave de vidrio con punta. */
const nave = (x: number, w: number, top: number, wall: number) => `M${x} ${H}V${wall}C${x} ${wall - 58} ${x + w * 0.3} ${top + 16} ${x + w / 2} ${top}C${x + w * 0.7} ${top + 16} ${x + w} ${wall - 58} ${x + w} ${wall}V${H}Z`;
const Greenhouse = ({ lit }: { lit: number }) => (
  <>
    <Layer depth={1}><path d="M0 190C120 140 210 170 330 158S560 120 660 158 800 176 860 150V260H0Z" fill="var(--hill-far)" /></Layer>
    <Layer depth={2}>
      {[[-10, 210], [660, 210]].map(([x, w]) => <path key={x} d={nave(x!, w!, 104, 178)} className="glass" />)}
      <path d={nave(236, 388, 40, 138)} className="glass" />
      <g className="ribs">
        {PANES.map((x) => <path key={x} d={`M${x} ${H}V${x < 330 || x > 530 ? 84 : 57}`} />)}
        <path d="M430 42V94M238 138H622M238 192H622M292 84C340 102 520 102 568 84" />
        <path d="M95 106V260M-10 178H200M765 106V260M660 178H870" />
      </g>
      {HUNG.map((at, i) => (
        <g key={i}>
          <path d={`M${at[0]} 76V${at[1] + 8}`} stroke="var(--frame)" strokeWidth="2" />
          <path d={`M${at[0] - 13} ${at[1] + 8}h26l-5 14h-16z`} fill="var(--wear-shade)" />
          <path d={`M${at[0] - 11} ${at[1] + 9}q-9 9-5 24M${at[0] + 11} ${at[1] + 9}q9 11 4 29M${at[0]} ${at[1] + 20}q-2 9 1 17`} stroke="var(--brote-leaf)" strokeWidth="3" strokeLinecap="round" />
          <Lit n={6 + i} lit={lit} at={[at[0], at[1] + 3]}><Flower n={i + 2} r={5} /><g transform="translate(-13 9) scale(.7)"><Flower n={i} /></g><g transform="translate(14 11) scale(.7)"><Flower n={i + 1} /></g></Lit>
        </g>
      ))}
    </Layer>
    <Layer depth={3}>
      {POTS.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x} ${y - 20}v-9M${x} ${y - 27}c-1-6-7-8-13-7 1 6 6 9 13 7ZM${x} ${y - 27}c1-6 7-8 13-7-1 6-6 9-13 7Z`} stroke="var(--brote-leaf)" strokeWidth="2.6" strokeLinejoin="round" fill="var(--brote-leaf)" />
          <Lit n={i} lit={lit} at={[x, y - 22]}>
            <path d={`M0 0V-${26 + (i % 3) * 7}M0-12c-2-7-8-9-15-8 1 7 7 10 15 8ZM0-18c2-7 8-9 15-8-1 7-7 10-15 8Z`} stroke="var(--brote-leaf)" strokeWidth="2.8" strokeLinejoin="round" fill="var(--brote-leaf)" />
            <g transform={`translate(0 -${30 + (i % 3) * 7})`}><Flower n={i} r={5} /></g>
          </Lit>
          <path d={`M${x - 14} ${y - 20}h28v6h-28z`} fill="var(--wear-shade)" /><path d={`M${x - 12} ${y - 14}h24l-4 24h-16z`} fill="var(--wear-coral)" />
        </g>
      ))}
    </Layer>
  </>
);

/* ---------- Estanque Sereno ---------- */
const PADS: Spot[] = [[352, 176], [512, 180], [294, 196], [570, 200], [246, 168], [616, 170], [318, 154], [546, 152]];
const Pond = ({ lit }: { lit: number }) => (
  <>
    <Layer depth={1}>
      <path d="M0 132C90 84 190 118 290 104S480 76 590 104 780 92 860 118V150H0Z" fill="var(--hill-far)" />
      <path d="M0 140C120 112 220 136 330 128S560 112 680 130 800 122 860 134V150H0Z" fill="var(--hill)" />
    </Layer>
    <Layer depth={2}>
      <path d={`M0 138H${W}V${H}H0Z`} fill="var(--water)" />
      <g stroke="var(--frame)" strokeWidth="2" strokeLinecap="round" opacity=".55"><path d="M120 158h64M236 146h40M566 146h54M664 160h80M392 150h76M60 190h44M752 196h52" /></g>
      {[[402, 190, 0], [604, 224, 1.8], [262, 226, 3.6]].map(([x, y, late]) => (
        <ellipse key={x} className="ripple" cx={x} cy={y} rx="46" ry="11" stroke="var(--frame)" strokeWidth="2" style={{ animationDelay: `${late}s` }} />
      ))}
    </Layer>
    <Layer depth={3}>
      {[[212, 1], [228, 0.8], [652, 1], [636, 0.72], [90, 1.1], [770, 1]].map(([x, s]) => (
        <g key={x} transform={`translate(${x} 158) scale(${s})`} stroke="var(--brote-leaf)" strokeWidth="3" strokeLinecap="round"><path d="M0 0V-52M9 2V-38M-8 2V-30" /><path d="M0-52v-13M9-38v-11" stroke="var(--wear-shade)" strokeWidth="6" /></g>
      ))}
      {PADS.map(([x, y], i) => (
        <g key={i} className="floats" style={{ animationDelay: `${-i * 0.9}s` }}>
          <g transform={`translate(${x} ${y}) scale(${0.72 + (y - 150) / 110})`}>
            <path d="M0 0L23-6A26 9 0 1 1 17-7Z" fill="var(--brote-leaf)" />
            <path className="bud" d="M0-3c-5-4-4-11 0-15 4 4 5 11 0 15Z" fill={flower(i)} opacity=".75" />
            <Lit n={i} lit={lit} at={[0, -3]}>
              <g fill={flower(i)}>
                <path d="M0 0c-13 1-19-5-20-12 8-1 16 3 20 12ZM0 0c13 1 19-5 20-12-8-1-16 3-20 12Z" opacity=".8" />
                <path d="M0 0c-9-3-13-10-11-18 7 2 11 9 11 18ZM0 0c9-3 13-10 11-18-7 2-11 9-11 18Z" /><path d="M0 0c-6-6-6-15 0-22 6 7 6 16 0 22Z" fill="var(--surface)" opacity=".85" />
              </g>
            </Lit>
          </g>
        </g>
      ))}
    </Layer>
  </>
);

/* ---------- Cielo Nocturno ---------- */
const STARS: readonly (readonly [number, number, number])[] = [
  [232, 28, 1.6], [262, 74, 1.1], [396, 22, 1.4], [448, 60, 1.1], [486, 26, 1.7], [532, 92, 1.2], [574, 36, 1.5], [604, 78, 1.8], [634, 22, 1.1], [500, 124, 1], [240, 122, 1.4], [380, 96, 1],
  [40, 34, 1.6], [84, 88, 1.2], [132, 24, 1.3], [170, 66, 1.7], [204, 104, 1.1], [672, 58, 1.5], [712, 28, 1.2], [748, 92, 1.6], [796, 40, 1.4], [832, 78, 1.1],
];
/** Un brote dibujado con estrellas: tallo y dos hojas. */
const SPROUT: Spot[] = [[316, 132], [314, 100], [310, 68], [284, 50], [262, 60], [284, 78], [336, 44], [360, 52]];
const LINES = ['M316 132 314 100', 'M314 100 310 68', 'M310 68 284 50', 'M284 50 262 60', 'M262 60 284 78 310 68', 'M310 68 336 44', 'M336 44 360 52 310 68'];
const FLIES: Spot[] = [[372, 176], [494, 170], [330, 196], [540, 198], [286, 184], [588, 182], [250, 206], [622, 208]];
const Night = ({ lit }: { lit: number }) => (
  <>
    <Layer depth={1}>
      <g fill="var(--night-ink)">{STARS.map(([x, y, r], i) => <circle key={i} className="star" cx={x} cy={y} r={r} style={{ animationDelay: `${-(i % 7) * 0.8}s` }} />)}</g>
      <g stroke="var(--night-ink)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">{LINES.map((d, i) => <path key={d} d={d} className="link" pathLength="1" data-on={i + 1 < lit || undefined} />)}</g>
      {SPROUT.map((at, i) => (
        <g key={i} transform={`translate(${at[0]} ${at[1]})`} className="point" data-on={i < lit || undefined}>
          <circle r="7" fill="var(--sun)" opacity=".28" /><path d="M0-5.500 1.500-1.500 5.500 0 1.500 1.500 0 5.500-1.500 1.500-5.500 0-1.500-1.500Z" fill="var(--night-ink)" />
        </g>
      ))}
      {lit === LIGHTS && <path className="shooting" d="M470 34l54 22" stroke="var(--night-ink)" strokeWidth="2.4" strokeLinecap="round" />}
    </Layer>
    <Layer depth={2}><path d="M0 206C110 150 200 190 300 176S470 148 580 180 760 160 860 190V260H0Z" fill="var(--night-far)" /></Layer>
    <Layer depth={3}>
      <path d="M0 228C130 196 230 224 330 206S560 200 660 220 800 206 860 222V260H0Z" fill="var(--night-hill)" />
      {FLIES.map((at, i) => (
        <Lit key={i} n={i} lit={lit} at={at}><g className="fly" style={{ animationDelay: `${-i * 1.3}s` }}><circle r="8" fill="var(--wear-mustard)" opacity=".34" /><circle r="3" fill="var(--wear-straw)" /></g></Lit>
      ))}
    </Layer>
  </>
);

/* ---------- Bosque de Niebla ---------- */
/** Un pino de tres pisos, de papel. */
const pine = (x: number, y: number, h: number) => {
  const w = h * 0.24;
  const floor = (top: number, half: number, low: number) => `M${x} ${y - h * top}L${x + half} ${y - h * low}H${x - half}Z`;
  return `${floor(1, w * 0.62, 0.62)}${floor(0.8, w * 0.84, 0.36)}${floor(0.56, w, 0.08)}M${x - 2} ${y - h * 0.09}h4v${h * 0.12}h-4z`;
};
const FAR = [[30, 78], [74, 96], [118, 70], [160, 92], [206, 74], [246, 98], [288, 80], [330, 104], [372, 82], [412, 100], [456, 84], [498, 106], [540, 78], [582, 98], [624, 82], [668, 102], [710, 76], [752, 96], [796, 80], [838, 98]];
const MID = [[10, 122], [92, 140], [148, 112], [222, 146], [276, 120], [338, 128], [522, 130], [582, 118], [636, 148], [706, 116], [768, 140], [846, 120]];
const NEAR = [[176, 176], [238, 158], [624, 164], [690, 182], [56, 170], [806, 168]];
const FLOOR: Spot[] = [[350, 224], [508, 225], [306, 234], [552, 235], [270, 240], [592, 240], [328, 242], [530, 243]];
const Forest = ({ lit }: { lit: number }) => (
  <>
    <Layer depth={1}><path d={FAR.map(([x, h]) => pine(x!, 188, h!)).join('')} fill="var(--hill-far)" /><path d="M0 176H860V260H0Z" fill="var(--hill-far)" /></Layer>
    <i className="fog" data-at="1" />
    <Layer depth={2}><path d={MID.map(([x, h]) => pine(x!, 212, h!)).join('')} fill="var(--hill)" /><path d="M0 198H860V260H0Z" fill="var(--hill)" /></Layer>
    <i className="fog" data-at="2" />
    <Layer depth={3}>
      <path d={NEAR.map(([x, h]) => pine(x!, 244, h!)).join('')} className="near" /><path d="M0 228C200 222 330 234 430 232S700 222 860 228V260H0Z" className="near" />
      {FLOOR.map((at, i) => (
        <Lit key={i} n={i} lit={lit} at={at}><path d="M0 4V-12M0-2q-7-1-9-7M0-2q7-1 9-7" stroke="var(--brote-leaf)" strokeWidth="2.4" strokeLinecap="round" /><g transform="translate(0 -15)"><Flower n={i} r={3.8} /></g></Lit>
      ))}
    </Layer>
  </>
);

const DRAW: Record<SceneId, (p: { lit: number }) => ReactNode> = { greenhouse: Greenhouse, pond: Pond, night: Night, forest: Forest };

export interface SceneProps {
  id: SceneId;
  /** Cuántas cosas están encendidas, de 0 a 8. */
  lit: number;
  /** La hora mueve el sol o la luna. */
  time: LocalTime;
  /** Cada vez que sube, la luz del paisaje respira una vez. */
  cheer?: number;
  /** Miniatura: sin movimiento ni montículo. */
  still?: boolean;
  children?: ReactNode;
}
export function Scene({ id, lit, time, cheer = 0, still, children }: SceneProps) {
  const { x, y, moon } = sunAt(time);
  const night = moon || id === 'night'; // en el Cielo Nocturno siempre va la luna
  const Art = DRAW[id];
  return (
    <div className="scene" data-scene={id} data-lit={lit} data-moon={night || undefined} data-still={still || undefined}
      style={{ '--sx': x.toFixed(3), '--sy': y.toFixed(3), '--p': (lit / LIGHTS).toFixed(3) } as CSSProperties}>
      <div className="scene-art" aria-hidden="true">
        <i className="orb" />
        <Art lit={lit} />
        {cheer > 0 && <i key={cheer} className="shine" />}
        {!still && <Mound />}
      </div>
      {children}
    </div>
  );
}
