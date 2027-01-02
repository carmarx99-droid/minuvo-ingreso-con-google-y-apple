import type { CSSProperties, ReactNode } from 'react';
import { continueRender, delayRender, Easing, interpolate, interpolateColors, spring, staticFile } from 'remotion';

export const FPS = 60;
export const C = { tinta: '#12201A', hondo: '#0E4634', verde: '#17694A', menta: '#BFE8CF', miel: '#F8DC8F', coral: '#F8BFB0', lavanda: '#D6CBF4', cielo: '#CBE6F4', rojo: '#E0533D', blanco: '#FFFFFF', crema: '#FFF8EC' } as const;

const fuente = new FontFace('Gabarito', `url(${staticFile('gabarito.woff2')}) format('woff2')`, { weight: '400 900' });
const espera = delayRender('letra');
fuente.load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); continueRender(espera); }, () => { continueRender(espera); });

const lim = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** De `x` a `y` entre los segundos `a` y `b`. */
export const va = (t: number, a: number, b: number, x = 0, y = 1, e: (n: number) => number = Easing.bezier(0.6, 0, 0.2, 1)) => interpolate(t, [a, b], [x, y], { ...lim, easing: e });
export const color = (t: number, a: number, b: number, x: string, y: string) => interpolateColors(va(t, a, b), [0, 1], [x, y]);
/** Entra con rebote, de 0 a 1, en el segundo `en`. */
export const pop = (t: number, en: number, d = 10) => (t < en ? 0 : spring({ frame: (t - en) * FPS, fps: FPS, config: { damping: d, stiffness: 180, mass: 0.6 } }));
export const vive = (t: number, a = 6, v = 1, d = 0) => Math.sin(t * Math.PI * v + d) * a;
/** Un salto: altura en cada instante y lo que se estira y aplasta Brote. */
export function salto(t: number, en: number, alto: number, dura = 0.8) {
  const u = (t - en) / dura, cae = (t - en - dura) / 0.22, toma = (t - en + 0.12) / 0.12;
  if (u > 0 && u < 1) { const e = Math.abs(1 - 2 * u) * 0.14; return { salto: 4 * u * (1 - u) * alto, sx: 1 - e, sy: 1 + e }; }
  const a = cae > 0 && cae < 1 ? Math.sin(cae * Math.PI) * 0.22 : toma > 0 && toma < 1 ? Math.sin(toma * Math.PI / 2) * 0.16 : 0;
  return { salto: 0, sx: 1 + a, sy: 1 - a };
}

/** Algo centrado en (x, y). */
export const En = ({ x, y, s = 1, r = 0, o = 1, children, style }: { x: number; y: number; s?: number; r?: number; o?: number; children: ReactNode; style?: CSSProperties }) =>
  s <= 0 || o <= 0 ? null : <div style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `translate(-50%,-50%) scale(${s}) rotate(${r}deg)`, ...style }}>{children}</div>;
export const Ficha = ({ children, fondo = C.blanco, tinta = C.tinta, t = 52, style }: { children: ReactNode; fondo?: string; tinta?: string; t?: number; style?: CSSProperties }) => (
  <div style={{ background: fondo, color: tinta, fontSize: t, fontWeight: 800, padding: `${t * 0.3}px ${t * 0.6}px ${t * 0.36}px`, borderRadius: t * 1.2, border: `5px solid ${C.tinta}`, whiteSpace: 'nowrap', boxShadow: `0 12px 0 rgb(18 32 26 / .18)`, ...style }}>{children}</div>
);
/** El único texto grande de cada momento: entra palabra por palabra y la última va resaltada. */
export const Titulo = ({ t, frases, tinta }: { t: number; frases: readonly (readonly [en: number, texto: string])[]; tinta: string }) => {
  const i = frases.reduce((a, [en], k) => (t >= en - 0.08 ? k : a), -1);
  if (i < 0) return null;
  const [en, texto] = frases[i]!, palabras = texto.split(' '), sale = i + 1 < frases.length ? va(t, frases[i + 1]![0] - 0.2, frases[i + 1]![0] - 0.08) : 0;
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 150, height: 330, display: 'flex', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: '8px 26px', fontSize: texto.length > 30 ? 96 : texto.length > 18 ? 114 : 136, fontWeight: 900, letterSpacing: -3, lineHeight: 1, color: tinta, opacity: 1 - sale, transform: `translateY(${-sale * 60}px)` }}>
      {palabras.map((p, k) => { const e = pop(t, en - 0.08 + k * 0.08), fin = k === palabras.length - 1; return <span key={k + texto} style={{ display: 'inline-block', opacity: Math.min(1, e * 3), transform: `translateY(${(1 - e) * 60}px) scale(${0.6 + 0.4 * e}) rotate(${(1 - e) * (k % 2 ? 8 : -8)}deg)`, ...(fin ? { background: C.miel, color: C.tinta, padding: '0 24px 12px', borderRadius: 34 } : {}) }}>{p}</span>; })}
    </div>
  );
};
