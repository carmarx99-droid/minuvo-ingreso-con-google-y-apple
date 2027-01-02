import { Audio } from '@remotion/media';
import { AbsoluteFill, Composition, interpolateColors, staticFile, useCurrentFrame } from 'remotion';
import { FPS, va, vive } from './base';
import { Brote2D, type Brote } from './Brote2D';
import { DURA, ESCENAS } from './momentos';
import { MUNDOS } from './mundos';

/** El paso entre un mundo y el siguiente dura esto a cada lado del corte. */
const PASO = 0.5;
const Promo = () => {
  const f = useCurrentFrame(), s = f / FPS;
  // en qué mundo va la cámara: 2.5 es a medio camino entre el tercero y el cuarto
  const cam = ESCENAS.slice(1).reduce((c, e) => c + va(s, e.desde - PASO, e.desde + PASO), 0);
  const i = Math.floor(cam), k = cam - i, j = Math.min(ESCENAS.length - 1, i + 1);
  const local = (n: number) => s - ESCENAS[n]!.desde;
  const A = MUNDOS[ESCENAS[i]!.id]!, B = MUNDOS[ESCENAS[j]!.id]!;
  const mezcla = (a: string, b: string) => interpolateColors(k, [0, 1], [a, b]);
  const piso = A.piso + (B.piso - A.piso) * k;
  const a = A.brote(local(i), f), b = k > 0 ? B.brote(local(j), f) : a;
  const m = (x = 0, y = 0) => x + (y - x) * k;
  const brote: Brote = k < 0.001 ? a : {
    ...(k < 0.5 ? a : b), x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), salto: m(a.salto, b.salto) + Math.sin(k * Math.PI) * 190,
    sx: m(a.sx ?? 1, b.sx ?? 1), sy: m(a.sy ?? 1, b.sy ?? 1), paso: s * 13, brazoI: m(a.brazoI ?? 12, b.brazoI ?? 12), brazoD: m(a.brazoD ?? 12, b.brazoD ?? 12),
  };
  const visibles = ESCENAS.map((e, n) => ({ e, n })).filter(({ n }) => Math.abs(cam - n) < 0.999);
  const capa = (que: 'Fondo' | 'Frente') => visibles.map(({ e, n }) => { const Q = MUNDOS[e.id]![que]; return Q ? <AbsoluteFill key={e.id} style={{ transform: `translateX(${(n - cam) * 1080}px)` }}><Q t={local(n)} f={f} /></AbsoluteFill> : null; });
  const suelo = mezcla(A.suelo(local(i)), B.suelo(local(j)));
  return (
    <AbsoluteFill style={{ background: mezcla(A.cielo(local(i)), B.cielo(local(j))), fontFamily: 'Gabarito', overflow: 'hidden' }}>
      {/* la cámara respira */}
      <AbsoluteFill style={{ transform: `translate(${Math.sin(s * 0.9) * 5}px, ${Math.cos(s * 0.7) * 4}px) scale(${1.012 + 0.008 * Math.sin(s * 1.7)})` }}>
        <svg width="1080" height="1920" style={{ position: 'absolute', overflow: 'visible' }}>
          {[0, 1, 2, 3].map((n) => { const x = (((n * 340 - s * 26 - cam * 300) % 1360) + 1360) % 1360 - 140; return <g key={n} transform={`translate(${x} ${560 + (n % 2) * 190})`} fill="#fff" opacity=".14"><ellipse rx="110" ry="34" /><ellipse cx="46" cy="-22" rx="62" ry="38" /></g>; })}
          {[0.25, 0.55].map((v, n) => { const d = -cam * 1080 * v - s * 12 * (n + 1); return <path key={n} d={Array.from({ length: 9 }, (_, q) => { const x = ((((q * 420 + d) % 3780) + 3780) % 3780) - 840; return `M${x - 340} ${piso + 40}Q${x} ${piso - 250 + n * 110} ${x + 340} ${piso + 40}Z`; }).join('')} fill={suelo} opacity={0.3 + n * 0.25} />; })}
          <rect x="-40" y={piso} width="1160" height={1960 - piso} fill={suelo} />
          <rect x="-40" y={piso} width="1160" height="16" fill="#fff" opacity=".28" />
          {Array.from({ length: 14 }, (_, n) => { const x = ((((n * 97 - cam * 1080 - s * 60) % 1358) + 1358) % 1358) - 100; return <ellipse key={n} cx={x} cy={piso + 70 + ((n * 53) % 150)} rx={16 + (n % 3) * 8} ry="8" fill="#000" opacity=".09" />; })}
        </svg>
        {capa('Fondo')}
        <Brote2D {...brote} x={brote.x + vive(s, 3, 0.5)} f={f} />
        {capa('Frente')}
      </AbsoluteFill>
      <Audio src={staticFile('audio/maestra.wav')} />
    </AbsoluteFill>
  );
};
export const Raiz = () => <Composition id="MinuvoPromo" component={Promo} durationInFrames={Math.round(DURA * FPS)} fps={FPS} width={1080} height={1920} />;
