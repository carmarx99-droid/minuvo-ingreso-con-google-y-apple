import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export { T };
export const W = 1080, H = 1920, FPS = 30;
// ---------- tiempo y curvas ----------
export const lim = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const tramo = (t: number, a: number, b: number) => lim((t - a) / (b - a || 1e-6));
export const sale = (x: number) => 1 - Math.pow(1 - lim(x), 4);            // entra rápido y frena
export const ida = (x: number) => { x = lim(x); return x < .5 ? 8 * x ** 4 : 1 - Math.pow(-2 * x + 2, 4) / 2; };
export const suave = (x: number) => { x = lim(x); return x * x * (3 - 2 * x); };
/** Resorte con rebote: 0 → 1 pasándose un poco. `x` en segundos. */
export const salto = (x: number, vel = 14, amort = .42) => x <= 0 ? 0 : 1 - Math.exp(-amort * vel * x) * (Math.cos(vel * Math.sqrt(1 - amort * amort) * x) + (amort / Math.sqrt(1 - amort * amort)) * Math.sin(vel * Math.sqrt(1 - amort * amort) * x));
export const mez = (a: number, b: number, x: number) => a + (b - a) * x;
export const azar = (s: number) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// ---------- lienzos ----------
export const lienzo = document.getElementById('c') as HTMLCanvasElement;
export const g2 = lienzo.getContext('2d', { willReadFrequently: false })!;
const gl = document.createElement('canvas');
export const R = new T.WebGLRenderer({ canvas: gl, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NoToneMapping;
export let ESC = 1;
export function tamano(k: number) { ESC = k; lienzo.width = W * k; lienzo.height = H * k; R.setSize(W * k, H * k, false); enfoque.hacer(W * k, H * k); }
const pm = new T.PMREMGenerator(R); const entorno = pm.fromScene(new RoomEnvironment(), .03).texture;
// ---------- profundidad de campo ----------
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), camQ = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), escQ = new T.Scene(); escQ.add(quad);
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const PROF = 'uniform float cn,cf,foco,abre;uniform sampler2D prof;float dist(vec2 p){float z=texture2D(prof,p).x;float n=z*2.-1.;return 2.*cn*cf/(cf+cn-n*(cf-cn));}float coc(vec2 p){float d=dist(p);return clamp(abs(d-foco)/d*abre,0.,1.);}';
export const enfoque = {
  rt: null as unknown as T.WebGLRenderTarget, chico: null as unknown as T.WebGLRenderTarget,
  borra: new T.ShaderMaterial({ vertexShader: VS, uniforms: { t: { value: null }, prof: { value: null }, cn: { value: .1 }, cf: { value: 40 }, foco: { value: 6 }, abre: { value: 1 }, px: { value: new T.Vector2() } },
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 px;${PROF}void main(){float c0=coc(v);vec3 s=texture2D(t,v).rgb;float w=1.;float d0=dist(v);for(int i=1;i<22;i++){float f=float(i);float r=sqrt(f/22.);float a=f*2.39996;vec2 o=vec2(cos(a),sin(a))*r*px*17.;vec2 q=v+o*max(c0,.0);float cq=coc(q);float k=(dist(q)>d0-.15)?1.:cq;k*=.25+cq;vec3 col=min(texture2D(t,q).rgb,vec3(4.));s+=col*k;w+=k;}gl_FragColor=vec4(s/w,c0);}` }),
  junta: new T.ShaderMaterial({ vertexShader: VS, uniforms: { t: { value: null }, b: { value: null }, vin: { value: .32 }, tinte: { value: new T.Color(1, 1, 1) } },
    fragmentShader: `varying vec2 v;uniform sampler2D t,b;uniform float vin;uniform vec3 tinte;
    vec3 neutro(vec3 c){float sc=.8-.04;float de=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<sc)return c;float d=1.-sc;float np=1.-d*d/(p+d-sc);c*=np/p;float g=1.-1./(de*(p-np)+1.);return mix(c,vec3(np),g);}
    void main(){vec4 bl=texture2D(b,v);vec3 c=mix(texture2D(t,v).rgb,bl.rgb,smoothstep(.04,.3,bl.a));vec2 p=(v-.5)*vec2(.8,1.);c*=1.-vin*smoothstep(.25,.75,length(p));c=neutro(c*tinte);c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}` }),
  hacer(w: number, h: number) { const o = { type: T.HalfFloatType, samples: 4 }; this.rt = new T.WebGLRenderTarget(w, h, o); this.rt.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.chico = new T.WebGLRenderTarget(w >> 1, h >> 1, { type: T.HalfFloatType }); },
};
function pasa(m: T.ShaderMaterial, a: T.WebGLRenderTarget | null) { quad.material = m; R.setRenderTarget(a); R.render(escQ, camQ); }
// ---------- materiales ----------
const con = <M extends T.Material>(m: M, tx: string) => { m.userData['tx'] = tx; return m; };
export const mat = {
  liso: (color: string, rough = .55, extra: object = {}) => new T.MeshStandardMaterial({ color, roughness: rough, ...extra }),
  metal: (color = '#D9DCE0', rough = .18) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough }),
  laton: () => con(new T.MeshStandardMaterial({ color: '#E2AE4A', metalness: 1, roughness: .24 }), 'cepillo'),
  esmalte: (color: string) => new T.MeshPhysicalMaterial({ color, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 }),
  tela: (color: string) => con(new T.MeshPhysicalMaterial({ color, roughness: .9, sheen: 1, sheenRoughness: .45, sheenColor: new T.Color(color).lerp(new T.Color('#fff'), .45) }), 'tela'),
  vidrio: (o = .06) => new T.MeshPhysicalMaterial({ color: '#EAF7FF', transparent: true, opacity: o, roughness: .02, metalness: 0, envMapIntensity: 2.6, clearcoat: 1, side: T.FrontSide, depthWrite: false }),
};
export function caja(w: number, h: number, d: number, m: T.Material, r = .04) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI); const b = Math.min(r * .5, d * .2); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 8, bevelOffset: -b }); g.translate(0, 0, -(d - 2 * b) / 2); return som(new T.Mesh(g, m)); }
export function som<M extends T.Object3D>(m: M) { m.traverse((o) => { o.castShadow = true; o.receiveShadow = true; }); return m; }
export function pintada(w: number, h: number, f: (g: CanvasRenderingContext2D) => void, color = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
export const F = (p: number, s: number) => `${p} ${s}px Gabarito`;
// ---------- escena ----------
export const esc = new T.Scene(); esc.environment = entorno; esc.environmentIntensity = .5;
export const cam = new T.PerspectiveCamera(28, W / H, .1, 40);
export const luz = new T.SpotLight('#FFF1DC', 210, 22, .42, .75, 2); luz.position.set(2.2, 7.4, 5.2); luz.target.position.set(0, 1.3, 0); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); luz.shadow.bias = -.0004; luz.shadow.normalBias = .02; luz.shadow.radius = 5; esc.add(luz, luz.target);
export const contra = new T.PointLight('#FFFFFF', 22, 9, 2); contra.position.set(-2.6, 3.2, 1.2); esc.add(contra);
export const PARED: Record<string, [pared: string, piso: string, tinta: string, acento: string]> = {
  fucsia: ['#D4147A', '#8A0A4E', '#FFFFFF', '#FFE04A'], gris: ['#C3C9D3', '#838B99', '#1A2030', '#D81E2C'], durazno: ['#FFC49B', '#D98A57', '#3A1A08', '#FFFFFF'],
  terracota: ['#D9512C', '#8E2F18', '#FFF6EC', '#FFD25E'], lila: ['#B59BF0', '#7A5CC4', '#22104A', '#FFFFFF'], turquesa: ['#0F9DA6', '#086069', '#FFFFFF', '#FFD25E'], rosa: ['#F49AB4', '#C65A7C', '#3A0D1E', '#FFFFFF'], mostaza: ['#F2B01E', '#B87707', '#2B1A02', '#FFFFFF'],
  azul: ['#2456D6', '#14307F', '#FFFFFF', '#FFD25E'], ciruela: ['#4B1E5E', '#2A0F38', '#FFFFFF', '#FFB38A'], verde: ['#12714D', '#0A4530', '#FFFFFF', '#FFD25E'],
  cielo: ['#8CCBEB', '#4A93BB', '#0B2C3F', '#FFFFFF'], noche: ['#1B2A63', '#0F1840', '#FFFFFF', '#8ADBBB'], rojo: ['#C41F33', '#710E1C', '#FFFFFF', '#FFD25E'], lima: ['#B9D93B', '#7E9A16', '#1C2A04', '#FFFFFF'], crema: ['#F3E4CC', '#C9A678', '#2B1B12', '#17694A'],
};
export let tinta = '#fff', acento = '#FFD25E';
const mPared = con(mat.liso('#fff', .85), 'yeso'), mMold = con(mat.liso('#fff', .7), 'yeso'), mPiso = con(mat.liso('#fff', .3), 'marmol');
const cuadros = pintada(1024, 1024, (g) => { const r = azar(4); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#D8D8D8'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * 128, j * 128, 128, 128); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.09)`; g.beginPath(); g.arc(r() * 1024, r() * 1024, 1 + r() * 4, 0, 7); g.fill(); } }); cuadros.wrapS = cuadros.wrapT = T.RepeatWrapping; cuadros.repeat.set(4, 4); mPiso.map = cuadros;
export const cuarto = new T.Group(); esc.add(cuarto);
{ const p = new T.Mesh(new T.PlaneGeometry(40, 14), mPared); p.position.set(0, 7, -2.6); p.receiveShadow = true; cuarto.add(p);
  const f = new T.Mesh(new T.PlaneGeometry(40, 24), mPiso); f.rotation.x = -Math.PI / 2; f.position.z = 4; f.receiveShadow = true; cuarto.add(f);
  const z = som(new T.Mesh(new T.BoxGeometry(40, .34, .12), mMold)); z.position.set(0, .17, -2.54); cuarto.add(z);
  for (let i = -7; i <= 7; i++) for (const [w, h, y] of [[1.9, 3.6, 2.75]] as const) { const m = new T.Group(); for (const [a, b, x, yy] of [[w, .06, 0, h / 2], [w, .06, 0, -h / 2], [.06, h, w / 2, 0], [.06, h, -w / 2, 0]] as const) { const q = new T.Mesh(new T.BoxGeometry(a + .06, b, .06), mMold); q.position.set(x, yy, 0); q.castShadow = q.receiveShadow = true; m.add(q); } m.position.set(i * 2.35, y, -2.57); cuarto.add(m); } }
export function sala(k: string) { const [p, f, t, a] = PARED[k]!; mPared.color.set(p); mMold.color.set(p).multiplyScalar(1.12); mPiso.color.set(f); esc.background = new T.Color(p); tinta = t; acento = a; }
// ---------- mobiliario ----------
export function pedestal(alto = 1, ancho = 1.5, color = '#FBF6EC') { const g = new T.Group(); const c = caja(ancho, alto - .1, ancho, con(mat.liso(color, .5), 'terrazo'), .03); c.position.y = (alto - .1) / 2; const t = caja(ancho + .1, .1, ancho + .1, con(mat.liso(color, .4), 'terrazo'), .03); t.position.y = alto - .05; const b = caja(ancho + .06, .1, ancho + .06, mat.laton(), .02); b.position.y = .05; g.add(c, t, b); return g; }
export function vitrina(w = 1.4, h = 1.6, conBrillo = true) { const g = new T.Group(); const v = new T.Mesh(new T.BoxGeometry(w, h, w), mat.vidrio()); v.position.y = h / 2; v.renderOrder = 5; g.add(v); const m = mat.laton(), a = .028;
  for (const y of [a / 2, h]) for (const [x, z, ww, d] of [[0, w / 2, w + a, a], [0, -w / 2, w + a, a], [w / 2, 0, a, w], [-w / 2, 0, a, w]] as const) { const q = new T.Mesh(new T.BoxGeometry(ww, a, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const q = new T.Mesh(new T.BoxGeometry(a, h, a), m); q.position.set(x * w / 2, h / 2, z * w / 2); q.castShadow = true; g.add(q); }
  if (conBrillo) { const tx = pintada(256, 256, (c) => { c.clearRect(0, 0, 256, 256); const d = c.createLinearGradient(40, 0, 210, 170); d.addColorStop(0, 'rgba(255,255,255,0)'); d.addColorStop(.3, 'rgba(255,255,255,.34)'); d.addColorStop(.42, 'rgba(255,255,255,.05)'); d.addColorStop(.5, 'rgba(255,255,255,.22)'); d.addColorStop(.6, 'rgba(255,255,255,0)'); c.fillStyle = d; c.fillRect(0, 0, 256, 256); }); const b = new T.Mesh(new T.PlaneGeometry(w * .97, h * .97), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: .5 })); b.position.set(0, h / 2, w / 2 + .004); b.renderOrder = 6; g.add(b); }
  return g; }
/** Placa de latón con el texto grabado. La primera línea es el nombre de la pieza. */
export function placa(lineas: string[], w = 1.16, h = .62) { const px = 1024, py = Math.round(px * h / w); const escribe = (g: CanvasRenderingContext2D, tono: string) => { g.fillStyle = tono; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = lineas.length; let y = py * (n === 1 ? .5 : .3); lineas.forEach((l, i) => { let s = i ? py * .15 : py * (n > 1 ? .27 : .4); g.font = F(i ? 600 : 900, s); while (g.measureText(l).width > px * .86) g.font = F(i ? 600 : 900, s *= .95); g.fillText(l, px / 2, y); y += i ? py * .19 : py * .27; }); };
  const map = pintada(px, py, (g) => { g.fillStyle = '#EDBC58'; g.fillRect(0, 0, px, py); g.strokeStyle = '#7A4E10'; g.lineWidth = 6; g.strokeRect(26, 26, px - 52, py - 52); for (const [x, y] of [[52, 52], [px - 52, 52], [52, py - 52], [px - 52, py - 52]]) { g.fillStyle = '#8B5A14'; g.beginPath(); g.arc(x!, y!, 13, 0, 7); g.fill(); } escribe(g, '#2B1804'); });
  const m = new T.MeshStandardMaterial({ map, metalness: .55, roughness: .36 }); const cu = mat.laton(); const b = new T.Mesh(new T.BoxGeometry(w, h, .035), [cu, cu, cu, cu, m, cu]); return som(b); }
/** Una pieza completa: pedestal, placa, vitrina y lo que va adentro. */
export function pieza(obj: T.Object3D | null, lineas: string[], o: { alto?: number, w?: number, h?: number, color?: string, brillo?: boolean } = {}) { const g = new T.Group(), alto = o.alto ?? 1, w = o.w ?? 1.4; const p = pedestal(alto, w + .1, o.color); g.add(p); const pl = placa(lineas); pl.position.set(0, alto * .52, (w + .1) / 2 + .02); g.add(pl); const v = vitrina(w, o.h ?? 1.6, o.brillo); v.position.y = alto; g.add(v); if (obj) { obj.position.y += alto; g.add(obj); } return { g, p, pl, v }; }
// ---------- teléfono con la app real ----------
type Clip = { n: string, dur: number, taps: [number, number, number][], marcas: Record<string, number>, f: number[] };
export const clips: Record<string, Clip> = {};
const guarda = new Map<string, Promise<ImageBitmap>>();
export const foto = (u: string) => { let p = guarda.get(u); if (!p) { p = fetch(u).then((r) => { if (!r.ok) throw new Error('falta ' + u); return r.blob(); }).then((b) => createImageBitmap(b)); guarda.set(u, p); if (guarda.size > 90) guarda.delete(guarda.keys().next().value!); } return p; };
export async function cargaClip(n: string) { if (!clips[n]) clips[n] = { n, ...(await (await fetch(`clips/${n}/m.json`)).json()) }; return clips[n]!; }
function redondo(w: number, h: number, r: number) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI); const g = new T.ShapeGeometry(s, 12); const p = g.attributes['position']!, uv = g.attributes['uv']!; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
export class Telefono {
  g = new T.Group(); c = document.createElement('canvas'); x: CanvasRenderingContext2D; tx: T.CanvasTexture; guion: [t: number, clip: string, desde: number, vel: number][] = []; fija: ImageBitmap | null = null; brillo = 1; w = 1; h = 844 / 390;
  constructor(color = '#23282C', fondo = '#23282C') { this.c.width = 780; this.c.height = 1688; this.x = this.c.getContext('2d')!; this.tx = new T.CanvasTexture(this.c); this.tx.colorSpace = T.SRGBColorSpace; this.tx.anisotropy = 8; this.tx.generateMipmaps = true; this.tx.minFilter = T.LinearMipmapLinearFilter;
    const { w, h } = this; const b = caja(w + .09, h + .09, .1, mat.metal(color, .3), .17); const neg = new T.Mesh(redondo(w + .05, h + .05, .15), mat.liso('#050607', .2)); neg.position.z = .0505; const p = new T.Mesh(redondo(w, h, .125), new T.MeshBasicMaterial({ map: this.tx })); p.position.z = .052;
    const v = new T.Mesh(redondo(w, h, .125), new T.MeshPhysicalMaterial({ color: '#000', transparent: true, opacity: .05, roughness: .03, envMapIntensity: 3, depthWrite: false })); v.position.z = .054; const tr = new T.Mesh(redondo(w + .05, h + .05, .15), mat.liso(fondo, .35)); tr.rotation.y = Math.PI; tr.position.z = -.0505;
    const cz = caja(.36, .36, .03, mat.metal(color, .35), .09); cz.position.set(.28, h / 2 - .25, -.06); for (const [a, q] of [[-.08, .08], [.08, -.08]]) { const l = new T.Mesh(new T.CylinderGeometry(.065, .065, .03, 24), mat.liso('#08090B', .08)); l.rotation.x = Math.PI / 2; l.position.set(.28 + a!, h / 2 - .25 + q!, -.085); this.g.add(l); }
    this.g.add(b, neg, p, v, tr, cz); som(b); }
  /** En `t` empieza ese clip desde su segundo `desde`, a esa velocidad. */
  pon(t: number, clip: string, desde = 0, vel = 1) { this.guion.push([t, clip, desde, vel]); this.guion.sort((a, b) => a[0] - b[0]); return this; }
  actual(t: number) { let s = this.guion[0]; for (const q of this.guion) if (q[0] <= t) s = q; if (!s) return null; const k = clips[s[1]]!; return { k, tc: Math.min(k.dur, Math.max(0, s[2] + (t - s[0]) * s[3])) }; }
  /** Todos los toques del guion, en el tiempo del video. */
  toques() { const r: [number, number, number][] = []; this.guion.forEach(([t0, n, d, v], i) => { const fin = this.guion[i + 1]?.[0] ?? 1e9; for (const [s, x, y] of clips[n]!.taps) { const t = t0 + (s - d) / v; if (t >= t0 && t < fin) r.push([t, x, y]); } }); return r; }
  async pinta(t: number) { const { x } = this; let im = this.fija; const a = this.actual(t); if (a) { let i = 0; const { f } = a.k; while (i < f.length - 1 && f[i + 1]! <= a.tc) i++; im = await foto(`clips/${a.k.n}/${String(i).padStart(4, '0')}.jpg`); } if (!im) return; x.globalAlpha = 1; x.drawImage(im, 0, 0, 780, 1688); if (this.brillo < 1) { x.fillStyle = `rgba(0,0,0,${1 - this.brillo})`; x.fillRect(0, 0, 780, 1688); }
    for (const [q, u, v] of this.toques()) { const d = t - q; if (d > 0 && d < .5) { x.strokeStyle = `rgba(23,105,74,${.75 * (1 - d / .5)})`; x.lineWidth = 10; x.beginPath(); x.arc(u * 780, v * 1688, 30 + 130 * sale(d / .5), 0, 7); x.stroke(); } } this.tx.needsUpdate = true; }
}
const _v = new T.Vector3();
/** De un punto del mundo a píxeles del video. */
export function aPantalla(o: T.Object3D, x: number, y: number, z = 0): [number, number] { _v.set(x, y, z).applyMatrix4(o.matrixWorld).project(cam); return [(_v.x * .5 + .5) * W, (-_v.y * .5 + .5) * H]; }
// ---------- cámara ----------
type Llave = [t: number, pos: [number, number, number], mira: [number, number, number], fov?: number, curva?: (x: number) => number];
export const camara = { llaves: [] as Llave[], golpes: [] as [number, number][], foco: null as null | ((t: number) => number), abre: 1.5, /** Cuándo empieza el cierre: la cámara se aleja y sube para dejarle sitio al letrero, que va por encima de lo que tapan las redes. */ cierra: 1e9, aleja: .14, alza: 75 };
export function mueveCam(t: number) { const L = camara.llaves; let i = 0; while (i < L.length - 1 && L[i + 1]![0] <= t) i++; const a = L[i]!, b = L[i + 1]; let p = a[1], m = a[2], f = a[3] ?? 28; if (b && b[0] - a[0] > .02) { const k = (b[4] ?? ida)(tramo(t, a[0], b[0])); p = a[1].map((v, j) => mez(v, b[1][j]!, k)) as typeof p; m = a[2].map((v, j) => mez(v, b[2][j]!, k)) as typeof m; f = mez(f, b[3] ?? 28, k); }
  let sx = Math.sin(t * .9) * .018 + Math.sin(t * 2.1) * .006, sy = Math.cos(t * 1.1) * .014; for (const [q, g] of camara.golpes) { const d = t - q; if (d >= 0 && d < .4) { const e = g * Math.exp(-d * 11); sx += Math.sin(d * 95) * .05 * e; sy += Math.cos(d * 80) * .06 * e; } }
  cam.fov = f; cam.position.set(p[0] + sx, p[1] + sy, p[2]); cam.lookAt(m[0] + sx * .4, m[1] + sy * .4, m[2]); const ci = suave(tramo(t, camara.cierra, camara.cierra + .4)); cam.zoom = 1 - camara.aleja * ci; cam.setViewOffset(W, H, 0, camara.alza * ci, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]); }
export function render3D(t: number, dist: number) { const e = enfoque; R.setRenderTarget(e.rt); R.render(esc, cam); const u = e.borra.uniforms; u['t']!.value = e.rt.texture; u['prof']!.value = e.rt.depthTexture; u['cn']!.value = cam.near; u['cf']!.value = cam.far; u['foco']!.value = camara.foco?.(t) ?? dist; u['abre']!.value = camara.abre; (u['px']!.value as T.Vector2).set(1 / W, 1 / H); pasa(e.borra, e.chico); e.junta.uniforms['t']!.value = e.rt.texture; e.junta.uniforms['b']!.value = e.chico.texture; pasa(e.junta, null); }
