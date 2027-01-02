import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, continueRender, delayRender, Easing, Img, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';
import tiempos from './tiempos.json';

export const FPS = 60;
export const C = { tinta: '#12201A', hondo: '#0E4634', verde: '#17694A', menta: '#C4E9CB', mentaTinta: '#0C3B28', miel: '#FFD9A6', mielTinta: '#3B1F06', cielo: '#CBE6F4', cieloTinta: '#0E3346', lila: '#DCCFF6', lilaTinta: '#2C1B52', coral: '#D8654F', flor: '#E9A25F', hoja: '#4F9E70', noche: '#1B1F3B', blanco: '#FFFFFF' } as const;
export type Id = (typeof tiempos.escenas)[number]['id'];
export const ESCENAS = tiempos.escenas as unknown as { id: string; desde: number; dura: number; palabras: [string, number, number][] }[];
export const DURA = Math.round(tiempos.dura * FPS);
const de = (id: string) => ESCENAS.find((e) => e.id === id)!;
/** El cuadro, dentro de su escena, en que empieza la palabra `k`. */
export const P = (id: string, k: number) => Math.round(de(id).palabras[k]![1] * FPS);
export const largo = (id: string) => Math.round(de(id).dura * FPS);

const fuente = new FontFace('Gabarito', `url(${staticFile('gabarito.woff2')}) format('woff2')`, { weight: '400 900' });
const espera = delayRender('letra');
fuente.load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); continueRender(espera); }, () => { continueRender(espera); });

export const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Entra con rebote, de 0 a 1, desde el cuadro `t`. */
export const entra = (f: number, t: number, o: { d?: number; s?: number; m?: number } = {}) => spring({ frame: f - t, fps: FPS, config: { damping: o.d ?? 11, stiffness: o.s ?? 190, mass: o.m ?? 0.6 } });
export const va = (f: number, a: number, b: number, x = 0, y = 1, e: (n: number) => number = Easing.bezier(0.7, 0, 0.1, 1)) => interpolate(f, [a, b], [x, y], { ...lim, easing: e });
/** Un temblor que se apaga: el golpe de cámara. */
export const golpe = (f: number, t: number, fuerza = 16) => (f < t ? 0 : Math.sin((f - t) * 1.35) * fuerza * Math.exp(-(f - t) / 7));
/** Algo siempre respira. */
export const vive = (f: number, a = 6, v = 1, d = 0) => Math.sin((f / FPS) * Math.PI * v + d) * a;

export const Cubre = ({ color, children, style }: { color: string; children?: ReactNode; style?: CSSProperties }) => <AbsoluteFill style={{ background: color, fontFamily: 'Gabarito', overflow: 'hidden', ...style }}>{children}</AbsoluteFill>;
export const En = ({ x, y, s = 1, r = 0, o = 1, children, z, style }: { x: number; y: number; s?: number; r?: number; o?: number; z?: number; children: ReactNode; style?: CSSProperties }) => (
  <div style={{ position: 'absolute', left: x, top: y, zIndex: z, opacity: o, transform: `translate(-50%,-50%) scale(${Math.max(0, s)}) rotate(${r}deg)`, ...style }}>{children}</div>
);
const regla = document.createElement('canvas').getContext('2d')!;
/** El tamaño más grande, hasta `t`, con el que el titular cabe en dos renglones. */
function cabe(textos: readonly string[], t: number, ancho = 960) {
  for (; t > 60; t -= 4) {
    regla.font = `900 ${t}px Gabarito`;
    let renglones = 1, x = 0, sobra = false;
    for (const p of textos) { const w = regla.measureText(p).width * 0.98 + t * 0.1; sobra ||= w > ancho; if (x > 0 && x + w + t * 0.24 > ancho) { renglones++; x = 0; } x += (x ? t * 0.24 : 0) + w; }
    if (renglones <= 2 && !sobra) break;
  }
  return t;
}
/** Titular que cae palabra por palabra, cada una en su cuadro. */
export const Titular = ({ partes, y, color, t: tope = 130, sale }: { partes: readonly (readonly [texto: string, cuadro: number, fondo?: string, tinta?: string])[]; y: number; color: string; t?: number; sale?: number }) => {
  const f = useCurrentFrame(), t = cabe(partes.map((p) => (p[2] ? `${p[0]}n` : p[0])), tope), fuera = sale === undefined ? 0 : va(f, sale, sale + 10);
  return (
    <div style={{ position: 'absolute', zIndex: 30, left: 40, right: 40, top: y, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `${t * 0.06}px ${t * 0.24}px`, color, fontSize: t, fontWeight: 900, lineHeight: 0.98, letterSpacing: -t * 0.03, transform: `translateY(${-fuera * 500}px)`, opacity: 1 - fuera }}>
      {partes.map(([texto, en, fondo, tinta], i) => {
        const k = entra(f, en);
        return <span key={i} style={{ display: 'inline-block', whiteSpace: 'nowrap', opacity: f >= en ? 1 : 0, transform: `translateY(${(1 - k) * 70}px) scale(${0.55 + 0.45 * k}) rotate(${(1 - k) * (i % 2 ? 9 : -9)}deg)`, background: fondo, color: tinta, padding: fondo ? `${t * 0.02}px ${t * 0.2}px ${t * 0.07}px` : 0, borderRadius: t * 0.28 }}>{texto}</span>;
      })}
    </div>
  );
};
export const Ficha = ({ children, fondo = C.tinta, tinta = C.blanco, t = 52, style }: { children: ReactNode; fondo?: string; tinta?: string; t?: number; style?: CSSProperties }) => (
  <div style={{ background: fondo, color: tinta, fontSize: t, fontWeight: 800, padding: `${t * 0.32}px ${t * 0.62}px`, borderRadius: t, whiteSpace: 'nowrap', letterSpacing: -t * 0.015, boxShadow: '0 22px 44px rgb(10 30 20 / .24)', ...style }}>{children}</div>
);

const LARGO: Record<string, number> = { salto: 48, giro: 48, saluda: 60, duerme: 60, campeon: 54, cansado: 60, sky: 45, lilac: 45, rose: 45 };
const cuadro = (n: number) => String(n).padStart(3, '0');
/** Brote, hecho en Blender. Proyecta su propia silueta como sombra sobre lo que tenga detrás. `piso` es donde apoya. */
export const Brote = ({ de: clip, t = 0, x, piso, w, s = 1, r = 0, sombra = 1, bucle = false, z }: { de: string; t?: number; x: number; piso: number; w: number; s?: number; r?: number; sombra?: number; bucle?: boolean; z?: number }) => {
  const f = useCurrentFrame(), n = LARGO[clip]!, k = Math.max(0, Math.floor((f - t) / 2)), i = bucle ? k % n : Math.min(n - 1, k);
  if (f < t) return null;
  const src = staticFile(`brote/${clip}/${cuadro(i)}.png`), h = w * 1.5;
  // en el cuadro de 640 × 960 el piso queda al 90 %
  const lugar: CSSProperties = { position: 'absolute', left: 0, top: 0, width: w, height: h };
  return (
    <div style={{ position: 'absolute', zIndex: z, left: x - w / 2, top: piso - h * 0.9, width: w, height: h, transform: `scale(${Math.max(0.001, s)}) rotate(${r}deg)`, transformOrigin: '50% 90%' }}>
      {sombra > 0 && <Img src={src} style={{ ...lugar, filter: 'brightness(0) blur(22px)', opacity: 0.3 * sombra, transform: `translate(${w * 0.06}px, ${w * 0.07}px)` }} />}
      <Img src={src} style={lugar} />
    </div>
  );
};
export const Premio = ({ id, x, y, w, s = 1, r = 0, fase = 0 }: { id: string; x: number; y: number; w: number; s?: number; r?: number; fase?: number }) => {
  const f = useCurrentFrame(), src = staticFile(`premios/${id}/${cuadro((Math.floor(f / 2) + fase) % 48)}.png`);
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - w / 2, width: w, height: w, transform: `scale(${Math.max(0.001, s)}) rotate(${r}deg)` }}>
      <Img src={src} style={{ position: 'absolute', width: w, height: w, filter: 'brightness(0) blur(14px)', opacity: 0.28, transform: 'translate(14px,24px)' }} />
      <Img src={src} style={{ position: 'absolute', width: w, height: w }} />
    </div>
  );
};
/** La flor de Brote, plana. */
export const Flor = ({ t = 100, c = C.flor }: { t?: number; c?: string }) => (
  <svg width={t} height={t} viewBox="-11 -11 22 22"><g fill={c}><circle r="4.8" cy="-5.2" /><circle r="4.8" cx="5" cy="-1.6" /><circle r="4.8" cx="3.1" cy="4.2" /><circle r="4.8" cx="-3.1" cy="4.2" /><circle r="4.8" cx="-5" cy="-1.6" /></g><circle r="3.1" fill="#F8EEDC" /></svg>
);
export const Hoja = ({ t = 100, c = C.hoja }: { t?: number; c?: string }) => <svg width={t} height={t * 0.75} viewBox="-1 -16 27 21"><path d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z" fill={c} /></svg>;
/** Hojas y flores que estallan desde un punto. */
export const Chispas = ({ x, y, t, n = 16, fuerza = 620 }: { x: number; y: number; t: number; n?: number; fuerza?: number }) => {
  const f = useCurrentFrame() - t;
  if (f < 0 || f > 75) return null;
  return <>{Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (i % 3) * 0.3, v = fuerza * (0.55 + ((i * 37) % 50) / 100), k = 1 - Math.exp(-f / 13), g = (f / 60) ** 2 * 620;
    return <En key={i} x={x + Math.cos(a) * v * k} y={y + Math.sin(a) * v * k + g} s={interpolate(f, [0, 6, 50, 75], [0, 1, 1, 0], lim)} r={f * (i % 2 ? 7 : -6) + i * 40}>{i % 3 ? <Hoja t={64 + (i % 4) * 14} c={[C.hoja, '#7FC497', C.verde][i % 3]} /> : <Flor t={66} c={[C.flor, C.coral, '#A893DC'][(i / 3) % 3 | 0]} />}</En>;
  })}</>;
};
/** La escena nueva se abre sobre la anterior: un solo color crece desde donde estaba la acción. */
export const Abre = ({ children, x = 540, y = 960, d = 15 }: { children: ReactNode; x?: number; y?: number; d?: number }) => {
  const f = useCurrentFrame(), r = va(f, 0, d, 0, 1, Easing.bezier(0.6, 0, 0.2, 1)) * 2250;
  return <AbsoluteFill style={f > d ? undefined : { clipPath: `circle(${r}px at ${x}px ${y}px)` }}>{children}</AbsoluteFill>;
};
/** Subtítulos: grupos cortos, y la palabra que suena se enciende. */
export const Subtitulos = ({ id, y = 1535 }: { id: string; y?: number }) => {
  const f = useCurrentFrame(), pal = de(id).palabras, grupos: [string, number, number][][] = [[]];
  for (const p of pal) {
    const g = grupos.at(-1)!;
    g.push(p);
    if (/[.?,:]$/.test(p[0]) ? g.length > 1 || /[.?]$/.test(p[0]) : g.length >= 4 && g.map((q) => q[0]).join(' ').length > 15) grupos.push([]);
  }
  const g = grupos.filter((q) => q.length), i = g.findLastIndex((q) => q[0]![1] * FPS <= f + 1), este = g[i];
  if (!este) return null;
  const a = este[0]![1] * FPS, fin = g[i + 1]?.[0]?.[1] ?? Infinity;
  if (f > Math.min(fin, este.at(-1)![2] + 0.45) * FPS) return null;
  const k = entra(f, a - 1, { d: 14, s: 260 });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: y, zIndex: 50, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: C.tinta, borderRadius: 34, padding: '14px 30px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 16px', maxWidth: 900, fontFamily: 'Gabarito', fontSize: 64, fontWeight: 800, lineHeight: 1.16, letterSpacing: -1, transform: `scale(${0.82 + 0.18 * k})`, boxShadow: '0 16px 40px rgb(0 0 0 / .25)' }}>
        {este.map(([p, d, h], n) => { const on = f >= d * FPS - 1 && f < Math.max(h, este[n + 1]?.[1] ?? h) * FPS, ya = f >= d * FPS - 1; return <span key={n} style={{ color: on ? C.miel : ya ? '#FFFFFF' : 'rgb(255 255 255 / .45)', transform: `translateY(${on ? -4 : 0}px)` }}>{p}</span>; })}
      </div>
    </div>
  );
};
