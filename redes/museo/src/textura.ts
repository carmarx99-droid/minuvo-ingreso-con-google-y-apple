// Texturas hechas por nosotros (sin imágenes de nadie): se proyectan por los tres lados, así que no se estiran en ninguna pieza.
import { T, azar, lim, esc } from './motor.ts';
const N = 512;
type Punto = (x: number, y: number) => [number, number, number, number]; // color (multiplica) y altura
/** Ruido que se repite sin costura. */
function ruido(sem: number, p: number) { const r = azar(sem), q = Float32Array.from({ length: p * p }, () => r()); return (x: number, y: number) => { x *= p; y *= p; const i = Math.floor(x), j = Math.floor(y), s = (k: number) => k * k * k * (k * (k * 6 - 15) + 10), u = s(x - i), v = s(y - j), g = (a: number, b: number) => q[((b % p + p) % p) * p + ((a % p + p) % p)]!; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; }
function nube(sem: number, p: number, oct = 5, cae = .5) { const c = Array.from({ length: oct }, (_, i) => ruido(sem + i * 7, p << i)); return (x: number, y: number) => { let s = 0, a = 1, n = 0; for (const f of c) { s += f(x, y) * a; n += a; a *= cae; } return s / n; }; }
function hacer(f: Punto) { const d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = f(i / N, j / N); for (let k = 0; k < 4; k++) d[(j * N + i) * 4 + k] = Math.round(lim(c[k]!) * 255); } const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }
const gris = (v: number, h: number): [number, number, number, number] => [v, v, v, h];
// tile: cuánto mide la muestra; alto: relieve en las mismas unidades; pule: cuánto cambia el brillo
const RECETA: Record<string, { f: () => Punto, tile: number, alto: number, pule: number }> = {
  yeso: { tile: 2.2, alto: .05, pule: .2, f: () => { const a = nube(3, 5, 6, .6), b = nube(41, 3, 4), m = nube(77, 2, 3); return (x, y) => { const u = x + .07 * a(x, y), pal = 1 - Math.abs(b(u, y) - .5) * 2, h = a(x, y) * .55 + Math.pow(pal, 3) * .45; return gris(.8 + .2 * m(x, y) + .1 * h, h); }; } },
  marmol: { tile: 3.1, alto: 0, pule: -.25, f: () => { const a = nube(9, 3, 5), b = nube(23, 4, 5), c = nube(55, 2, 4); return (x, y) => { const v = Math.pow(1 - Math.min(1, Math.abs(a(x + .12 * b(x, y), y) - .5) * 13), 2), w = Math.pow(1 - Math.min(1, Math.abs(b(x, y + .1 * a(x, y)) - .52) * 22), 2) * .5; return gris(.8 + .24 * c(x, y) + .28 * Math.max(v, w) * c(y, x), .5 + .4 * v); }; } },
  terrazo: { tile: 1, alto: .0012, pule: -.3, f: () => { const r = azar(31), cs = [[.79, .62, .42], [.62, .66, .64], [.86, .7, .62], [.5, .62, .55], [.93, .86, .74], [.7, .66, .6]], q = Array.from({ length: 230 }, () => ({ x: r(), y: r(), s: .008 + Math.pow(r(), 2.2) * .026, a: r() * 3.14, e: .5 + r() * .5, k: cs[Math.floor(r() * cs.length)]!, f: r() * 6 })), n = nube(5, 6, 4); return (x, y) => { for (const p of q) { let dx = x - p.x, dy = y - p.y; dx -= Math.round(dx); dy -= Math.round(dy); if (Math.abs(dx) > .05 || Math.abs(dy) > .05) continue; const u = dx * Math.cos(p.a) + dy * Math.sin(p.a), v = (-dx * Math.sin(p.a) + dy * Math.cos(p.a)) / p.e, an = Math.atan2(v, u); if (Math.hypot(u, v) < p.s * (1 + .2 * Math.sin(an * 3 + p.f) + .12 * Math.sin(an * 5 + p.f * 2))) { const m = .95 + .1 * n(x, y); return [p.k[0]! * m, p.k[1]! * m, p.k[2]! * m, .8]; } } const v = .95 + .07 * n(x, y); return [v, v, v * .99, .45]; }; } },
  tela: { tile: .3, alto: .0035, pule: .1, f: () => { const n = nube(8, 8, 3), k = 12; return (x, y) => { const i = Math.floor(x * k), j = Math.floor(y * k), u = x * k - i, v = y * k - j, sobre = (i + j) % 2 === 0, h = sobre ? Math.sin(u * Math.PI) * (.55 + .45 * Math.sin(v * Math.PI)) : Math.sin(v * Math.PI) * (.55 + .45 * Math.sin(u * Math.PI)); return gris(.7 + .3 * h + .1 * (n(x, y) - .5), h); }; } },
  cepillo: { tile: .5, alto: 0, pule: .05, f: () => { const a = ruido(12, 64), b = ruido(17, 128); return (x, y) => { const h = .5 * a(x, y) + .5 * b(x, y); return gris(.985 + .015 * h, h); }; } },
};
const hechas: Record<string, T.DataTexture> = {};
function viste(m: T.MeshStandardMaterial, k: string) { const q = RECETA[k]!; const tx = hechas[k] ??= hacer(q.f());
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { txMapa: { value: tx }, txDato: { value: new T.Vector3(1 / q.tile, q.alto, q.pule) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 txP;varying vec3 txN;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntxP=position;txN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 txP;varying vec3 txN;uniform sampler2D txMapa;uniform vec3 txDato;
vec4 txTri(vec3 p,vec3 w){p*=txDato.x;return texture2D(txMapa,p.zy)*w.x+texture2D(txMapa,p.xz)*w.y+texture2D(txMapa,p.xy)*w.z;}`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec3 txW=pow(abs(normalize(txN)),vec3(6.));txW/=txW.x+txW.y+txW.z;vec4 txC=txTri(txP,txW);diffuseColor.rgb*=txC.rgb;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(txC.a-.5)*txDato.z,.06,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if(txDato.y>0.){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=(txTri(txP+dFdx(txP),txW).a-txC.a)*txDato.y,hy=(txTri(txP+dFdy(txP),txW).a-txC.a)*txDato.y;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1)*faceDirection;normal=normalize(abs(de)*normal-sign(de)*(hx*r1+hy*r2));}`); };
  m.customProgramCacheKey = () => 'tx'; m.needsUpdate = true; }
/** Viste todo lo que tenga anotada su textura en `userData.tx`. */
const ya = new WeakSet<T.Material>();
export function texturas() { esc.traverse((o) => { const x = (o as T.Mesh).material; for (const m of Array.isArray(x) ? x : x ? [x] : []) if (m.userData['tx'] && !ya.has(m)) { ya.add(m); viste(m as T.MeshStandardMaterial, m.userData['tx']); } }); }
