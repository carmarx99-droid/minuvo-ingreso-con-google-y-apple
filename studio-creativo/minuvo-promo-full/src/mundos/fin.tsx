import type { ReactNode } from 'react';
import { Easing } from 'remotion';
import { C, color, En, Ficha, pop, salto, Titulo, va, vive } from '../base';
import { Suelto, type Premio } from '../Brote2D';
import { M } from '../momentos';
import type { Mundo } from './tipos';

const T = C.tinta, R = M.estricto, Z = M.cierre;
const ORDEN: readonly Premio[] = ['headband', 'lantern', 'laurel', 'mask', 'telescope', 'gold', 'wings', 'trophy'];
/** Arco simétrico sobre Brote, de izquierda a derecha. */
const ARCO = ORDEN.map((_, i) => { const a = ((195 - i * 30) * Math.PI) / 180; return [540 + Math.cos(a) * 425, 1230 - Math.sin(a) * 520] as const; });
/** Lo que Brote lleva puesto: uno por lugar, el último ganado. */
const puesto = (t: number) => {
  const gano = ORDEN.filter((_, i) => t >= R.premios[i]! + 0.12), ultimo = (l: Premio[]) => gano.filter((x) => l.includes(x)).slice(-1);
  const cabeza = ultimo(['headband', 'laurel', 'gold']);
  return [...ultimo(['wings']), ...cabeza, ...(cabeza[0] === 'gold' ? [] : ultimo(['mask'])), ...ultimo(['lantern', 'telescope', 'trophy'])];
};
export const estricto: Mundo = {
  piso: 1560,
  cielo: (t) => color(t, R.gana - 0.2, R.gana + 0.3, '#1B1F3B', '#3B2A63'),
  suelo: (t) => color(t, R.gana - 0.2, R.gana + 0.3, '#30386B', '#54408A'),
  brote: (t) => {
    const ultimo = R.premios.filter((x) => t >= x).slice(-1)[0], s = ultimo === undefined ? {} : salto(t, ultimo, t > R.premios[7]! ? 150 : 90, 0.4);
    return { x: 540, y: 1565, w: 330, ...s, pone: puesto(t), animo: ultimo !== undefined ? 'feliz' : t > R.cumple ? 'wow' : 'fuerza', brazoI: t > R.premios[7]! ? 145 : ultimo !== undefined ? 60 : 20, brazoD: t > R.premios[7]! ? 145 : ultimo !== undefined ? 60 : 20 };
  },
  Fondo: ({ t }) => (
    <svg width="1080" height="1920" style={{ position: 'absolute' }}>
      {Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 197) % 1060 + 10} cy={480 + ((i * 331) % 900)} r={3 + (i % 3) * 2} fill="#fff" opacity={0.25 + 0.2 * Math.sin(t * 3 + i)} />)}
      {t > R.gana && Array.from({ length: 14 }, (_, i) => <path key={i} d="M540 1250L1900 1170V1330Z" fill="#fff" opacity={0.08 * va(t, R.gana, R.gana + 0.5)} transform={`rotate(${i * 25.714 + t * 12} 540 1250)`} />)}
    </svg>
  ),
  Frente: ({ t }) => {
    const dias = Math.round(va(t, R.siete, R.noventa + 0.2, 7, 90, Easing.inOut(Easing.quad))), pct = Math.round(va(t, R.cumple + 0.15, R.cumple + 0.75, 0, 85, Easing.out(Easing.cubic))), sale = va(t, R.premios[0]! - 0.35, R.premios[0]! - 0.05);
    return (
      <>
        <Titulo t={t} tinta="#fff" frases={[[R.mano - 0.2, '¿Mano dura?'], [R.modo, 'Modo Estricto'], [R.siete - 0.1, 'De 7 a 90 días'], [R.cumple - 0.1, 'Cumple el 85 %'], [R.gana, 'Y gana premios']]} />
        <En x={540} y={710} s={pop(t, R.modo) * (1 - sale * 0.4)} o={1 - sale}>
          <svg width="440" height="440" viewBox="-110 -110 220 220">
            <circle r="92" fill="#fff" /><circle r="84" fill="none" stroke="#E3E0F2" strokeWidth="20" />
            {pct > 0 && <circle r="84" fill="none" stroke="#2FAE6C" strokeWidth="20" strokeLinecap="round" strokeDasharray={`${(527.8 * pct) / 100} 527.8`} transform="rotate(-90)" />}
            <text y={t < R.cumple ? 12 : 19} textAnchor="middle" fontSize={t < R.cumple ? 62 : 56} fontWeight="900" fill={T} fontFamily="Gabarito">{t < R.cumple ? dias : `${pct} %`}</text>
            {t < R.cumple && <text y="46" textAnchor="middle" fontSize="27" fontWeight="800" fill={T} fontFamily="Gabarito">días</text>}
          </svg>
        </En>
        {ORDEN.map((id, i) => {
          const en = R.premios[i]!, k = pop(t, en), u = va(t, en, en + 0.35, 0, 1, Easing.out(Easing.back(1.3))), [x, y] = ARCO[i]!;
          return t < en ? null : <En key={id} x={540 + (x - 540) * u} y={1230 + (y - 1230) * u + vive(t, 7, 1.1, i)} s={k} r={(1 - u) * -40}><div style={{ width: 196, height: 196, borderRadius: 100, background: '#fff', border: `6px solid ${T}`, display: 'grid', placeItems: 'center', boxShadow: `0 0 ${50 * Math.max(0, 1 - (t - en) * 2)}px 20px #FFD86B` }}><Suelto id={id} t={140} /></div></En>;
        })}
      </>
    );
  },
};

const L = { fill: 'none', stroke: T, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const CONECTA: readonly [string, string, ReactNode][] = [
  ['Calendario', C.menta, <g {...L}><rect x="3.500" y="5" width="17" height="15.500" rx="3.500" /><path d="M8 2.800v4M16 2.800v4M3.500 10.500h17" /></g>],
  ['Siri', C.miel, <path {...L} d="M13 2.500L5 13.500h6L10 21.500 19 10h-6.500Z" />],
  ['Notion', '#fff', <path {...L} d="M6 3h9l4 4v14H6ZM9.500 11h6M9.500 15h6" />],
  ['Anki', C.cielo, <g {...L}><rect x="7.500" y="3" width="13" height="13" rx="3" /><path d="M16.500 19.500A2.500 2.500 0 0 1 14 21H6a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 4.800 8" /></g>],
];
const LUGAR = [[215, 690], [865, 690], [215, 1060], [865, 1060]] as const;
const PLANES = [['Mensual', 'USD 7.99', 'al mes', 'COP 24.900', '#fff'], ['Anual', 'USD 44.99', 'al año', 'COP 129.000', C.menta], ['Pase Fundador', 'USD 54.99', 'un solo pago', 'COP 159.000', C.miel]] as const;
export const cierre: Mundo = {
  piso: 1650,
  cielo: (t) => color(t, Z.prueba - 0.3, Z.prueba + 0.2, color(t, Z.gratis - 0.2, Z.gratis + 0.2, color(t, Z.tus - 0.2, Z.tus + 0.2, '#0E4634', '#CBE6F4'), '#FFF1D6'), '#17694A'),
  suelo: (t) => color(t, Z.prueba - 0.3, Z.prueba + 0.2, color(t, Z.gratis - 0.2, Z.gratis + 0.2, color(t, Z.tus - 0.2, Z.tus + 0.2, '#0A3527', '#7FB4D0'), '#EBCB78'), '#0E4634'),
  brote: (t, f) => {
    const planes = va(t, Z.plus - 0.35, Z.plus), fin = va(t, Z.prueba - 0.1, Z.prueba + 0.4);
    const s = t > Z.prueba + 0.3 ? salto(t, Z.prueba + 0.3 + Math.floor(Math.max(0, t - Z.prueba - 0.3) / 1.5) * 1.5, 170) : t > Z.gratis ? salto(t, Z.gratis, 200) : {};
    return { x: 540 + (planes - fin) * 250, y: 1650, w: 300 - planes * 100 + fin * 200, ...s, pone: t > Z.prueba ? ['gold'] : [], animo: t > Z.tus && t < Z.gratis ? 'paz' : t > Z.web ? 'guino' : 'feliz', brazoI: t > Z.prueba ? 140 : 14, brazoD: t > Z.prueba ? 140 + Math.sin(f / 7) * 20 : 14 };
  },
  Fondo: ({ t }) => (
    <>
      {t > Z.prueba - 0.2 && <svg width="1080" height="1920" style={{ position: 'absolute', opacity: va(t, Z.prueba - 0.2, Z.prueba + 0.3) }}>{Array.from({ length: 16 }, (_, i) => <path key={i} d="M540 1300L2100 1200V1400Z" fill="#fff" opacity=".08" transform={`rotate(${i * 22.5 + t * 16} 540 1300)`} />)}</svg>}
      <En x={540} y={1340 + va(t, Z.gratis - 0.3, Z.gratis) * 1200} s={pop(t, Z.tus)}><div style={{ width: 520, height: 780, borderRadius: 80, border: `14px solid ${T}`, background: '#fff', opacity: 0.85 }} /></En>
    </>
  ),
  Frente: ({ t }) => {
    const oscuro = t < Z.tus || t > Z.prueba - 0.1, apps = 1 - va(t, Z.tus - 0.25, Z.tus), priv = 1 - va(t, Z.gratis - 0.25, Z.gratis), planes = 1 - va(t, Z.prueba - 0.3, Z.prueba);
    return (
      <>
        <Titulo t={t} tinta={oscuro ? '#fff' : T} frases={[[0.2, 'Se conecta'], [Z.tus - 0.1, 'Tus hábitos viven en tu dispositivo'], [Z.gratis - 0.1, 'Empieza gratis'], [Z.plus - 0.2, 'Con Plus, todo'], [Z.prueba - 0.1, 'Prueba 2 minutos gratis']]} />
        {CONECTA.map(([n, c, d], i) => { const en = Z.iconos[i]!, [x, y] = LUGAR[i]!; return <En key={n} x={x} y={y + vive(t, 14, 0.9, i * 1.7)} s={pop(t, en) * apps} r={vive(t, 3, 0.8, i)}><div style={{ width: 280, height: 260, borderRadius: 62, background: c, border: `5px solid ${T}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 48, fontWeight: 800, color: T }}><svg width="120" height="120" viewBox="0 0 24 24">{d}</svg>{n}</div></En>; })}
        <En x={540} y={700} s={pop(t, Z.tus + 0.2) * priv}><svg width="250" height="270" viewBox="0 0 24 26"><path d="M7 11V8a5 5 0 0 1 10 0v3" {...L} strokeWidth="2.400" /><rect x="3.500" y="11" width="17" height="13" rx="3.500" fill={C.miel} stroke={T} strokeWidth="1.200" /><circle cx="12" cy="16.500" r="2" fill={T} /><path d="M12 17v3.500" {...L} /></svg></En>
        <En x={540} y={930} s={pop(t, Z.sinR - 0.1) * priv} r={-4}><Ficha fondo={T} tinta="#fff" t={70}>Sin rastreadores</Ficha></En>
        <En x={540} y={820} s={pop(t, Z.gratis + 0.25) * (1 - va(t, Z.plus - 0.35, Z.plus - 0.1))}><Ficha t={60}>Sin tarjeta y sin crear cuenta</Ficha></En>
        {PLANES.map(([n, usd, cada, cop, bg], i) => {
          const k = pop(t, Z.plus - 0.1 + i * 0.16, 12);
          return <En key={n} x={540 + (1 - k) * (i % 2 ? 1100 : -1100)} y={610 + i * 250 + vive(t, 5, 0.8, i)} s={planes} o={k > 0 ? 1 : 0}>
            <div style={{ width: 940, height: 222, borderRadius: 56, background: bg, border: `5px solid ${T}`, boxShadow: '0 14px 0 rgb(18 32 26 / .18)', boxSizing: 'border-box', padding: '0 46px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: T }}>
              <div><div style={{ fontSize: 46, fontWeight: 800 }}>{n}</div><div style={{ fontSize: 88, fontWeight: 900, letterSpacing: -3, lineHeight: 1, whiteSpace: 'nowrap' }}>{usd}</div><div style={{ fontSize: 34, fontWeight: 700 }}>{cada}</div></div>
              <div style={{ textAlign: 'right' }}><div style={{ fontSize: 34, fontWeight: 700 }}>En Colombia</div><div style={{ fontSize: 58, fontWeight: 900, whiteSpace: 'nowrap' }}>{cop}</div></div>
            </div></En>;
        })}
        <En x={420} y={1440} s={pop(t, Z.garantia - 0.2) * planes} r={-3}><Ficha fondo={C.verde} tinta="#fff" t={48}>Web: 15 días de garantía</Ficha></En>
        <En x={540} y={820} s={pop(t, Z.web - 0.3) * (1 + 0.03 * Math.max(0, Math.sin(t * 6.3)))}><div style={{ background: '#fff', color: C.hondo, fontSize: 150, fontWeight: 900, letterSpacing: -5, padding: '20px 66px 40px', borderRadius: 120, border: `7px solid ${T}`, whiteSpace: 'nowrap', boxShadow: '0 22px 0 rgb(0 0 0 / .25)' }}>minuvo.app</div></En>
        {t > Z.prueba + 0.2 && Array.from({ length: 40 }, (_, i) => { const u = (t - Z.prueba - 0.2) * (0.6 + (i % 5) * 0.12); return <div key={i} style={{ position: 'absolute', left: (i * 137) % 1080 + vive(t, 22, 1.2, i), top: ((i * 89 + u * 520) % 1500) + 450, width: 18, height: 28, borderRadius: 5, background: [C.miel, C.coral, C.lavanda, C.menta][i % 4], transform: `rotate(${u * 240 + i * 30}deg)`, opacity: 0.9 }} />; })}
      </>
    );
  },
};
