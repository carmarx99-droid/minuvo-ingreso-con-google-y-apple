import { T, W, H, FPS, esc, cam, luz, contra, sala, camara, mueveCam, render3D, enfoque, tamano, lienzo, g2, mat, pieza, vitrina, pedestal, placa, letrero0, Telefono, cargaClip, clips, foto, aPantalla, lim, tramo, sale, ida, suave, salto, mez, azar, som, caja, tinta, ESC } from './puente.ts';
export * from './puente.ts';
import { titulos, pintaTitulos, brote } from './capa.ts';
import { PORTADA, sale0, preparaPortada, pintaPortada } from './portadas.ts';
export const PERFIL = { alarma: { bpm: 140 }, guiada: { bpm: 108 }, silencio: { bpm: 84 }, aire: { bpm: 120 } } as const;
export type Perfil = keyof typeof PERFIL;
export type Son = [t: number, k: string, g: number, extra?: number];
export interface Ctx { b: (n: number) => number; son: (t: number, k: string, g?: number, extra?: number) => void; golpe: (t: number, g?: number) => void; dur: number; pulso: number }
export interface Video { perfil: Perfil; pulsos: number; arma: (c: Ctx) => Promise<{ mundo?: (t: number) => void | Promise<void>, capa?: (t: number) => void }>; }
export const V: Record<string, Video> = {};
let act: Awaited<ReturnType<Video['arma']>>, dur = 0, pulso = .5; export let icono: HTMLImageElement; const sonidos: Son[] = [];
export async function prepara(id: string, perfil?: Perfil, k = 1) { await new FontFace('Gabarito', 'url(gabarito.woff2)', { weight: '400 900' }).load().then((f) => document.fonts.add(f)); tamano(k); icono = await brote({ stage: 1, mood: 'happy' }); const v = V[id]!; pulso = 60 / PERFIL[perfil ?? v.perfil].bpm; dur = v.pulsos * pulso; const c: Ctx = { b: (n) => n * pulso, dur, pulso, son: (t, q, g = 1, e) => { sonidos.push([+t.toFixed(3), q, g, e]); }, golpe: (t, g = 1) => { camara.golpes.push([t, g]); } }; act = await v.arma(c); await preparaPortada(id); if (PORTADA[id]) c.son(sale0, 'brote', .9, 1); return { dur, bpm: PERFIL[perfil ?? v.perfil].bpm, perfil: perfil ?? v.perfil, cuadros: Math.round(dur * FPS), sonidos, titulos: titulos.map(({ a, b, txt }) => [a, b, txt]) }; }
export async function cuadro(t: number, cal = .95) { await act.mundo?.(t); const d = mueveCam(t); esc.updateMatrixWorld(); render3D(t, d); g2.setTransform(1, 0, 0, 1, 0, 0); g2.filter = 'none'; g2.drawImage((R0 as any), 0, 0); g2.setTransform(ESC, 0, 0, ESC, 0, 0); act.capa?.(t); pintaPortada(t); pintaTitulos(t, pulso); return lienzo.toDataURL('image/jpeg', cal).slice(23); }
import { R } from './motor.ts'; const R0 = R.domElement;
/** Teléfono cuya pantalla se pinta sola y suena en cada toque. */
export async function tel(c: Ctx, guion: [t: number, clip: string, desde?: number, vel?: number][], hasta = 1e9, color?: string) { const q = new Telefono(color); for (const [t, n, d, v] of guion) { await cargaClip(n); q.pon(t, n, d ?? 0, v ?? 1); } for (const [t] of q.toques()) if (t < hasta) c.son(t, 'toque', .8); esc.add(q.g); return q; }
/** Coloca un objeto con aparición elástica. */
export const nace = (o: T.Object3D, t: number, a: number, k = 1) => { const e = t < a ? 0 : mez(.85, 1, salto(t - a, 15, .5)); o.visible = t >= a; o.scale.setScalar(Math.max(.001, e * k)); };
/** Mano que toca puntos de la app a los 0 de `clip`. */
export const entre = (t: number, a: number, b: number) => t >= a && t < b;
