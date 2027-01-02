import { C, color, En, Ficha, pop, salto, Titulo, va, vive } from '../base';
import { M } from '../momentos';
import type { Mundo } from './tipos';

const T = C.tinta, K = M.culpa, VEL = 620;
const Obstaculo = ({ n }: { n: number }) => (
  <svg width="220" height="230" viewBox="0 0 220 230" style={{ overflow: 'visible' }}>
    {n === 0 ? <g><rect x="100" y="150" width="20" height="80" fill={T} /><rect x="20" y="40" width="180" height="140" rx="30" fill="#C9CFCB" stroke={T} strokeWidth="8" /><text x="110" y="150" textAnchor="middle" fontSize="120" fontWeight="900" fill={T} fontFamily="Gabarito">0</text></g>
      : n === 2 ? <g fill="#C9CFCB" stroke={T} strokeWidth="8">{[0, 1, 2].map((i) => <rect key={i} x={20 + i * 8} y={180 - i * 55} width="170" height="50" rx="14" />)}</g>
      : <g><circle cx="110" cy="135" r="92" fill={C.rojo} stroke={T} strokeWidth="8" /><text x="110" y="168" textAnchor="middle" fontSize="92" fontWeight="900" fill="#fff" fontFamily="Gabarito">{n === 1 ? '99+' : '!'}</text></g>}
  </svg>
);
export const culpa: Mundo = {
  piso: 1600,
  cielo: (t) => color(t, K.brote - 0.2, K.brote + 0.5, '#B9BFC4', C.cielo),
  suelo: (t) => color(t, K.brote - 0.2, K.brote + 0.5, '#7C8682', '#57B27F'),
  brote: (t, f) => {
    const saltos = K.saltos.map((j) => salto(t, j, 400)), j = saltos.find((x) => x.salto > 0 || x.sy !== 1) ?? saltos[0]!;
    const es = va(t, K.brote - 0.15, K.brote + 0.35), quieto = t > K.brote && t < K.salir, hola = salto(t, K.brote, 170, 0.6);
    const base = quieto ? hola : j;
    return { x: 300 + 240 * es - 160 * va(t, K.salir, K.salir + 0.8), y: 1600, w: 330 + 110 * es - 90 * va(t, K.salir, K.salir + 0.8), ...base, paso: quieto || base.salto > 0 ? undefined : f / 5, animo: base.salto > 0 ? 'wow' : t < K.brote ? 'triste' : t < K.salir ? 'feliz' : 'guino', brazoD: quieto ? 150 + Math.sin(t * 13) * 22 : base.salto > 0 ? 130 : 12, brazoI: base.salto > 0 ? 130 : 12, mira: t < K.brote ? 1 : 0 };
  },
  Fondo: ({ t }) => {
    const fuera = va(t, K.brote - 0.25, K.brote + 0.3);
    return (
      <>
        <En x={840} y={900 + fuera * 1300} s={pop(t, K.lista - 0.1)} r={3 + fuera * 30}>
          <div style={{ width: 380, height: 700, overflow: 'hidden', borderRadius: 40, background: '#E3E6E4', border: `6px solid ${T}` }}>
            <div style={{ transform: `translateY(${-((t * 180) % 110)}px)` }}>{Array.from({ length: 9 }, (_, i) => <div key={i} style={{ height: 110, display: 'flex', alignItems: 'center', gap: 22, padding: '0 30px' }}><div style={{ width: 46, height: 46, borderRadius: 12, border: '6px solid #8D9591' }} /><div style={{ height: 22, borderRadius: 11, background: '#8D9591', width: 120 + ((i * 67) % 130) }} /></div>)}</div>
          </div>
        </En>
        {['Te atrasaste', '3 sin hacer', 'Otra vez hoy'].map((x, i) => <En key={x} x={310 + (i % 2) * 50} y={620 + i * 150 - (1 - pop(t, K.notis + i * 0.22)) * 500 + vive(t, 7, 1.4, i) - fuera * 1500} r={i % 2 ? 4 : -4} o={t > K.notis + i * 0.22 ? 1 : 0}><Ficha fondo={C.rojo} tinta="#fff" t={50}>● {x}</Ficha></En>)}
      </>
    );
  },
  Frente: ({ t }) => (
    <>
      {K.saltos.map((j, n) => { const x = 300 + (j + 0.4 - t) * VEL; return x < -250 || x > 1330 || t > K.brote - 0.1 ? null : <En key={j} x={x} y={1490} r={n % 2 ? vive(t, 7, 3) : 0}><Obstaculo n={n} /></En>; })}
      <Titulo t={t} tinta={T} frases={[[0.25, '¿Te suena?'], [K.racha - 0.3, 'Otra racha rota'], [K.lista - 0.3, 'Otra lista eterna'], [K.culpa - 0.5, 'Y otra vez, la culpa'], [K.brote, 'Él es Brote'], [K.salir, 'Vamos a salir de ahí']]} />
      <En x={540} y={1760} s={pop(t, K.brote + 0.5)}><Ficha fondo={C.hondo} tinta="#fff" t={56}>de Minuvo</Ficha></En>
    </>
  ),
};

const P = M.pila;
const TAREAS = [['Leer 20 páginas', C.menta], ['Gimnasio', C.miel], ['Ordenar el cuarto', C.coral], ['Curso de inglés', C.lavanda]] as const;
const FILA = (i: number) => 1040 + i * 156;
const Lapiz = () => <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke={T} strokeWidth="2" strokeLinejoin="round" opacity=".45"><path d="M4 20l1-4L16.500 4.500l3 3L8 19zM14.500 6.500l3 3" /></svg>;
const Tarjeta = ({ texto, fondo, sub, brillo = 0 }: { texto: string; fondo: string; sub?: string; brillo?: number }) => (
  <div style={{ width: 470, height: 138, borderRadius: 40, background: fondo, border: `5px solid ${T}`, boxSizing: 'border-box', padding: '0 30px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: `0 10px 0 rgb(18 32 26 / .18), 0 0 ${brillo * 60}px ${brillo * 16}px #FFC94D` }}>
    <div style={{ color: T, fontSize: 40, fontWeight: 800, lineHeight: 1.05 }}>{texto}{sub && <div style={{ fontSize: 28, fontWeight: 700, opacity: 0.65 }}>{sub}</div>}</div><Lapiz />
  </div>
);
/** Posición de la tarjeta `i` en el segundo `t`: arrancada de Hoy y dejada en Mañana. */
const carta = (t: number, i: number) => {
  const u = va(t, P.pasan[i]! + 0.1, P.pasan[i]! + 0.62);
  return { x: 295 + 490 * u, y: FILA(i) - Math.sin(u * Math.PI) * 110, r: Math.sin(u * Math.PI) * 9, u };
};
const dedo = (t: number): { x: number; y: number; o: number; toca: number } => {
  // primero mueve el control de energía; después arrastra las tarjetas; al final confirma
  if (t < P.cabe + 0.1) { const x = 210 + 330 * va(t, P.media - 0.25, P.media + 0.1) + 330 * va(t, P.alta - 0.25, P.alta + 0.1) - 660 * va(t, P.cabe - 0.5, P.cabe - 0.05); return { x, y: 590, o: va(t, P.cuanta, P.cuanta + 0.3), toca: t > P.baja - 0.1 ? 1 : 0 }; }
  const i = P.pasan.findIndex((p) => t < p + 0.72);
  if (i >= 0) { const c = carta(t, i), llega = va(t, P.pasan[i]! - 0.16, P.pasan[i]! + 0.08), antes = i ? { x: 785, y: FILA(i - 1) } : { x: 210, y: 590 }; return { x: antes.x + (c.x - antes.x) * llega, y: antes.y + (c.y - antes.y) * llega, o: 1, toca: t > P.pasan[i]! + 0.08 && c.u < 0.99 ? 1 : 0 }; }
  const u = va(t, P.confirma - 0.4, P.confirma);
  return { x: 785, y: FILA(3) + (FILA(4) - FILA(3)) * u, o: 1 - va(t, P.confirma + 0.4, P.confirma + 0.7), toca: Math.abs(t - P.confirma - 0.08) < 0.15 ? 1 : 0 };
};
export const pila: Mundo = {
  piso: 1850,
  cielo: () => C.crema,
  suelo: () => '#E9D9BB',
  brote: (t) => {
    const s = salto(t, P.menos, 190), d = dedo(t), listo = t > P.confirma;
    return { x: 295, y: 1082, w: 270, ...s, animo: listo ? 'feliz' : t > P.inneg ? 'guino' : 'wow', mira: listo ? 0 : d.x > 420 ? 1 : -0.4, brazoI: listo ? 145 : 55, brazoD: listo ? 145 : 55 };
  },
  Frente: ({ t }) => {
    const d = dedo(t), nivel = t > P.cabe - 0.2 ? 0 : t > P.alta - 0.1 ? 2 : t > P.media - 0.1 ? 1 : 0, kx = t < P.cabe + 0.1 ? d.x : 210, fijo = pop(t, P.inneg);
    return (
      <>
        <Titulo t={t} tinta={T} frases={[[P.cuanta - 0.4, '¿Cuánta energía?'], [P.cabe, 'De hoy a mañana'], [P.inneg - 0.15, 'Innegociable: se queda'], [P.confirma - 0.15, 'Tú confirmas'], [P.menos - 0.1, 'Menos peso']]} />
        <En x={540} y={590} s={pop(t, 0.2)}>
          <div style={{ width: 900, height: 120, borderRadius: 70, background: '#fff', border: `5px solid ${T}`, display: 'flex', position: 'relative' }}>
            <div style={{ position: 'absolute', left: kx - 90 - 145, top: 8, width: 290, height: 94, borderRadius: 50, background: [C.cielo, C.miel, C.coral][nivel] }} />
            {['Baja', 'Media', 'Alta'].map((x) => <div key={x} style={{ flex: 1, position: 'relative', textAlign: 'center', lineHeight: '106px', fontSize: 52, fontWeight: 800, color: T }}>{x}</div>)}
          </div>
        </En>
        {['Hoy', 'Mañana'].map((x, i) => <En key={x} x={295 + i * 490} y={910} s={pop(t, 0.35 + i * 0.1)}><Ficha fondo={T} tinta="#fff" t={44}>{x}</Ficha></En>)}
        {[0, 1, 2, 3].map((i) => <div key={i} style={{ position: 'absolute', left: 550, top: FILA(i) - 69, width: 470, height: 138, borderRadius: 40, border: '5px dashed rgb(18 32 26 / .22)', boxSizing: 'border-box' }} />)}
        <En x={295} y={FILA(4)} s={pop(t, 0.9) * (1 + fijo * 0.03)}><Tarjeta texto="Enviar la propuesta" sub={t > P.inneg ? 'Innegociable' : undefined} fondo="#fff" brillo={fijo * (0.55 + 0.25 * Math.sin(t * 5))} /></En>
        {TAREAS.map(([n, c], i) => { const p = carta(t, i); return <En key={n} x={p.x} y={p.y} r={p.r} s={pop(t, 0.35 + i * 0.13)}><Tarjeta texto={n} fondo={c} /></En>; })}
        <En x={785} y={FILA(4)} s={pop(t, P.inneg + 0.4) * (1 - 0.08 * va(t, P.confirma, P.confirma + 0.1) * (1 - va(t, P.confirma + 0.1, P.confirma + 0.25)))}><Ficha fondo={t > P.confirma + 0.1 ? C.verde : T} tinta="#fff" t={50}>{t > P.confirma + 0.1 ? '✓ Listo' : 'Confirmar'}</Ficha></En>
        {d.o > 0 && <svg width="150" height="190" viewBox="0 0 100 126" style={{ position: 'absolute', left: d.x - 52, top: d.y - 8, opacity: d.o, overflow: 'visible', transform: `scale(${1 - d.toca * 0.1})`, transformOrigin: '52px 8px' }}>
          {d.toca > 0 && <circle cx="34" cy="10" r="26" fill="none" stroke="#FFB020" strokeWidth="6" />}
          <path d="M26 14c0-11 17-11 17 0v38c4-7 15-6 16 1 4-6 14-5 15 3 5-4 14-2 14 7v22c0 24-14 39-36 39-18 0-27-8-36-25L5 77c-5-10 7-17 14-9l7 9z" fill="#FFD9B8" stroke={T} strokeWidth="5" strokeLinejoin="round" />
        </svg>}
      </>
    );
  },
};
