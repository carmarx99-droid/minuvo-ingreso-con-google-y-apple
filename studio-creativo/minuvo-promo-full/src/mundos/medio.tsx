import { Easing } from 'remotion';
import { C, color, En, Ficha, pop, salto, Titulo, va, vive } from '../base';
import { TINTES, Brote2D } from '../Brote2D';
import { M } from '../momentos';
import type { Mundo } from './tipos';

const T = C.tinta, N = M.minimo, E = M.enfoque, S = M.salas, G = M.metas;

const arco = (t: number) => va(t, N.salta, N.salta + 0.95, 0, 1, Easing.inOut(Easing.sin));
export const minimo: Mundo = {
  piso: 1600,
  cielo: (t) => color(t, N.descansa - 0.2, N.descansa + 0.4, color(t, N.luz, N.luz + 0.3, '#D6CBF4', '#FFE7A8'), '#2B3161'),
  suelo: (t) => color(t, N.descansa - 0.2, N.descansa + 0.4, '#8B7BC8', '#1C2147'),
  brote: (t, f) => {
    const u = arco(t), s = salto(t, N.salta, 720, 0.95), duerme = t > N.descansa, brinca = salto(t, N.cero, 130, 0.6);
    return { x: 220 + 640 * u, y: 1600, w: 290, ...(duerme ? brinca : s), paso: s.salto === 0 && t < N.salta ? f / 5 : undefined, animo: s.salto > 0 ? 'wow' : duerme ? 'paz' : t < N.solo ? 'triste' : 'feliz', brazoI: s.salto > 0 || (t > N.luz && !duerme) ? 140 : 12, brazoD: s.salto > 0 || (t > N.luz && !duerme) ? 140 : 12, giro: s.salto > 0 ? Math.sin(u * Math.PI * 2) * 12 : 0 };
  },
  Fondo: ({ t }) => {
    const luz = va(t, N.luz, N.luz + 0.4) * (1 - va(t, N.descansa - 0.2, N.descansa + 0.2)), reloj = 1 - va(t, N.descansa - 0.3, N.descansa + 0.1);
    return (
      <>
        {luz > 0 && <svg width="1080" height="1920" style={{ position: 'absolute', opacity: luz }}>{Array.from({ length: 16 }, (_, i) => <path key={i} d="M540 1370L2000 1280V1460Z" fill="#fff" opacity=".45" transform={`rotate(${i * 22.5 + t * 14} 540 1370)`} />)}</svg>}
        <En x={540} y={1370} s={pop(t, 0.3) * reloj}>
          <svg width="460" height="480" viewBox="-115 -125 230 240" style={{ overflow: 'visible' }}>
            <rect x="-16" y="-122" width="32" height="24" rx="8" fill={T} /><circle r="104" fill="#fff" stroke={T} strokeWidth="10" />
            <path d={`M0-86A86 86 0 ${va(t, N.salta, N.luz, 0.03, 0.999) > 0.5 ? 1 : 0} 1 ${Math.sin(va(t, N.salta, N.luz, 0.03, 0.999) * Math.PI * 2) * 86} ${-Math.cos(va(t, N.salta, N.luz, 0.03, 0.999) * Math.PI * 2) * 86}L0 0Z`} fill={C.menta} />
            {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0-94v12" stroke={T} strokeWidth="5" transform={`rotate(${i * 30})`} />)}
            <text y="26" textAnchor="middle" fontSize="70" fontWeight="900" fill={T} fontFamily="Gabarito">2 min</text>
          </svg>
        </En>
      </>
    );
  },
  Frente: ({ t }) => {
    const aprieta = Math.abs(t - N.toca) < 0.14 ? 1 : 0, dia = 1 - va(t, N.descansa - 0.3, N.descansa);
    return (
      <>
        <Titulo t={t} tinta={t > N.descansa ? '#fff' : T} frases={[[N.sin - 0.2, '¿Sin ganas?'], [N.solo, 'Solo 2 minutos'], [N.minimo, 'Lo mínimo cuenta'], [N.luz, 'Sin culpa'], [N.descansa, '¿Toca descansar?'], [N.nada, 'Nada vuelve a cero']]} />
        <En x={540} y={1760} s={pop(t, N.solo - 0.2) * dia * (1 - aprieta * 0.12)}><Ficha fondo={t > N.toca ? C.verde : T} tinta="#fff" t={70}>Solo 2 min</Ficha></En>
        <En x={780} y={720 - va(t, N.toca, N.toca + 0.8) * 90} s={pop(t, N.toca + 0.1) * dia} r={8}><Ficha fondo={C.miel} t={84}>+1 punto</Ficha></En>
        <En x={540} y={900 + vive(t, 14, 0.7)} s={pop(t, N.descansa + 0.2)}>
          <svg width="340" height="340" viewBox="-50 -50 100 100"><path d="M12-40A42 42 0 1 0 40 22 34 34 0 0 1 12-40Z" fill={C.miel} stroke={T} strokeWidth="3" /></svg>
        </En>
        <En x={540} y={1190} s={pop(t, N.cero - 0.2)}><Ficha t={56}>Descanso: tus días siguen ahí</Ficha></En>
        {t > N.descansa && Array.from({ length: 22 }, (_, i) => <En key={i} x={(i * 197) % 1040 + 20} y={520 + ((i * 331) % 820)} s={pop(t, N.descansa + i * 0.04) * (0.6 + 0.4 * Math.sin(t * 4 + i))}><div style={{ width: 12, height: 12, borderRadius: 8, background: '#fff' }} /></En>)}
      </>
    );
  },
};

const TIEMPOS = [2, 10, 15, 25, 50, 90];
const clima = (t: number) => (t >= E.rio ? 3 : t >= E.olas ? 2 : t >= E.lluvia ? 1 : 0);
export const enfoque: Mundo = {
  piso: 1600,
  cielo: (t) => color(t, E.rio - 0.15, E.rio + 0.25, color(t, E.olas - 0.15, E.olas + 0.25, color(t, E.lluvia - 0.15, E.lluvia + 0.25, '#CBE6F4', '#5C7796'), '#8FD3E8'), '#BFE8CF'),
  suelo: (t) => color(t, E.rio - 0.15, E.rio + 0.25, color(t, E.olas - 0.15, E.olas + 0.25, color(t, E.lluvia - 0.15, E.lluvia + 0.25, '#57B27F', '#3D5470'), '#EBCB78'), '#4F9E70'),
  brote: (t, f) => ({ x: 540, y: 1600, w: 300, audifonos: pop(t, E.audifonos - 0.1), paso: t > E.dos && t < E.campana ? f / 7 : undefined, ...(t > E.campana ? salto(t, E.campana, 130, 0.6) : {}), animo: t > E.campana ? 'feliz' : t > E.audifonos ? 'paz' : 'feliz', brazoI: t > E.campana ? 140 : 12, brazoD: t > E.campana ? 140 : 12 }),
  Fondo: ({ t }) => {
    const c = clima(t), agua = va(t, E.olas - 0.15, E.olas + 0.3);
    return (
      <svg width="1080" height="1920" style={{ position: 'absolute' }}>
        {c === 1 && Array.from({ length: 70 }, (_, i) => { const y = ((i * 211 + t * 1500) % 1200) + 420, x = (i * 157) % 1080; return <path key={i} d={`M${x} ${y}l-12 44`} stroke="#E4F2FF" strokeWidth="6" strokeLinecap="round" opacity=".7" />; })}
        {c === 1 && <g fill="#fff">{[230, 850].map((x) => <g key={x} transform={`translate(${x + vive(t, 30, 0.5, x)} 1180)`}><ellipse rx="150" ry="48" /><ellipse cx="40" cy="-36" rx="80" ry="54" /></g>)}</g>}
        {agua > 0 && [0, 1, 2].map((n) => <path key={n} transform={`translate(0 ${(1 - agua) * 500})`} d={`M0 1920V${1500 + n * 75}${Array.from({ length: 7 }, (_, q) => `q90 ${(q % 2 ? 1 : -1) * (c === 3 ? 18 : 46)} 180 0`).join('')}V1920Z`} fill={['#4FB6D6', '#3A9CC4', '#2B82AE'][n]} opacity={n ? 0.75 : 0.6} style={{ translate: `${((t * (c === 3 ? 260 : 60) * (n % 2 ? -1 : 1)) % 180) - 90}px 0` }} />)}
        {c === 3 && Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={(i * 173 + t * 240) % 1200 - 60} cy={1530 + (i % 3) * 110} rx="34" ry="10" fill="#fff" opacity=".55" />)}
      </svg>
    );
  },
  Frente: ({ t }) => {
    const k = Math.min(5, Math.max(0, Math.floor(((t - E.dos) / (E.noventa - E.dos)) * 5 + 0.001))), min = t < E.dos ? 25 : TIEMPOS[k]!, resto = t > E.campana ? 0 : min * 60 - (t > E.noventa ? Math.floor((t - E.noventa) * 40) : 0), claro = clima(t) === 1;
    return (
      <>
        <Titulo t={t} tinta={claro ? '#fff' : T} frases={[[0.2, 'A concentrarte'], [E.dos - 0.2, 'De 2 a 90 minutos'], [E.lluvia, 'Lluvia'], [E.olas, 'Olas'], [E.rio, 'Río'], [E.campana - 0.3, 'Suena la campana']]} />
        <En x={540} y={780} s={pop(t, 0.35)}>
          <svg width="500" height="500" viewBox="-125 -125 250 250"><circle r="112" fill="#fff" stroke={T} strokeWidth="6" /><circle r="96" fill="none" stroke={C.verde} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${va(t, E.dos, E.campana, 600, 2, Easing.linear)} 604`} transform="rotate(-90)" /><text y="20" textAnchor="middle" fontSize="62" fontWeight="900" fill={T} fontFamily="Gabarito">{`${String(Math.floor(resto / 60)).padStart(2, '0')}:${String(resto % 60).padStart(2, '0')}`}</text></svg>
        </En>
        {TIEMPOS.map((x, i) => <En key={x} x={122 + i * 167} y={1100} s={pop(t, 0.6 + i * 0.07) * (t >= E.dos && i === k ? 1.22 : 1)}><div style={{ width: 128, height: 100, lineHeight: '92px', textAlign: 'center', borderRadius: 40, border: `5px solid ${T}`, fontSize: 54, fontWeight: 900, color: T, background: t >= E.dos && i === k ? C.miel : '#fff', boxSizing: 'border-box' }}>{x}</div></En>)}
        <En x={820} y={1370} s={pop(t, E.campana)} r={Math.sin((t - E.campana) * 24) * 22 * Math.exp(-(t - E.campana) * 1.5)}><svg width="220" height="220" viewBox="0 0 24 24" fill={C.miel} stroke={T} strokeWidth="1.400" strokeLinejoin="round"><path d="M12 3a6 6 0 0 1 6 6c0 5 2 7 2 7H4s2-2 2-7a6 6 0 0 1 6-6zM10 20h4" /></svg></En>
      </>
    );
  },
};

/** Los demás de la sala: dónde caen, de qué color. */
const GENTE = [[165, 1600, TINTES.cielo], [915, 1600, TINTES.rosa], [300, 1600, TINTES.lila], [780, 1600, TINTES.durazno], [540, 1070, TINTES.miel]] as const;
export const salas: Mundo = {
  piso: 1600,
  cielo: () => '#F8BFB0',
  suelo: () => '#C8705C',
  brote: (t) => {
    const a = t > S.choca - 0.15 && t < S.choca + 0.45, b = t > S.choca2 - 0.15;
    return { x: 540, y: 1600, w: 230, ...salto(t, b ? S.choca2 : S.choca, 150, 0.55), animo: a || b ? 'feliz' : t < S.sala ? 'triste' : 'guino', brazoI: a || b ? 130 : 12, brazoD: a || b ? 130 : 12 };
  },
  Fondo: ({ t, f }) => (
    <>
      <En x={540} y={1090} s={pop(t, S.sala)}><div style={{ width: 400, height: 34, borderRadius: 20, background: '#fff', border: `5px solid ${T}` }} /></En>
      {GENTE.map(([x, y, tinte], i) => {
        const en = S.llegan[i]!, u = va(t, en, en + 0.5, 0, 1, Easing.out(Easing.quad)), desde = x < 540 ? -200 : x > 540 ? 1280 : x;
        if (t < en) return null;
        const choca = t > S.choca - 0.15 && t < S.choca + 0.45 || t > S.choca2 - 0.15;
        const s = u < 1 ? { salto: Math.sin(u * Math.PI) * 300 + (i === 4 ? (1 - u) * 400 : 0) } : salto(t, (t > S.choca2 - 0.2 ? S.choca2 : S.choca) + i * 0.03, 130, 0.55);
        return <Brote2D key={i} f={f + i * 47} x={desde + (x - desde) * u} y={y} w={i === 4 ? 150 : 140} {...s} tinte={tinte} animo={i % 2 ? 'feliz' : 'guino'} brazoI={choca ? 140 : 14} brazoD={choca ? 140 : 14} giro={choca ? (x < 540 ? 10 : -10) : 0} mira={x < 540 ? 0.8 : -0.8} />;
      })}
    </>
  ),
  Frente: ({ t }) => (
    <>
      <Titulo t={t} tinta={T} frases={[[S.solo - 0.2, '¿Solo te distraes?'], [S.sala - 0.2, 'Arma una sala'], [S.dos, 'De 2 a 6'], [S.amigos, 'Tus amigos, gratis'], [S.choca, 'Avanzan contigo']]} />
      <En x={540} y={640} s={pop(t, S.sala)}><Ficha t={58}>En la sala: {1 + S.llegan.filter((x) => t >= x + 0.45).length} de 6</Ficha></En>
      {[S.choca, S.choca2].map((c) => [420, 660].map((x) => <En key={`${c}-${x}`} x={x} y={1290} s={pop(t, c) * (1 - va(t, c + 0.25, c + 0.5))}><svg width="170" height="170" viewBox="-50 -50 100 100">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-22V-46" stroke="#fff" strokeWidth="9" strokeLinecap="round" transform={`rotate(${i * 45})`} />)}</svg></En>))}
    </>
  ),
};

const CUADROS = ['#17694A', '#4F9E70', '#A9D9B4', '#F8DC8F', '#D8654F'];
export const metas: Mundo = {
  piso: 1650,
  cielo: () => '#D9F0E0',
  suelo: () => '#2F7D57',
  brote: (t, f) => ({ x: 540, y: 1652, w: 250, paso: f / 6, animo: t > G.paso ? 'guino' : 'feliz', mira: 0, brazoI: t > G.ano && t < G.paso ? 150 : 12, brazoD: t > G.ano && t < G.paso ? 150 : 12 }),
  Fondo: ({ t }) => (
    <svg width="1080" height="1920" style={{ position: 'absolute', overflow: 'visible' }}>
      {Array.from({ length: 14 }, (_, i) => { const x = ((((i * 100 - t * 260) % 1400) + 1400) % 1400) - 160; return <rect key={i} x={x} y="1662" width="84" height="84" rx="20" fill={CUADROS[(i * 3) % 5]} stroke={T} strokeWidth="5" />; })}
      {[95, 215, 335, 745, 865, 985].map((x, i) => { const g = pop(t, G.flor + i * 0.14, 9), h = (120 + (i % 3) * 55) * g; return g <= 0 ? null : <g key={x} transform={`translate(${x} 1650)`}><path d={`M0 0Q${vive(t, 14, 0.8, i)} ${-h / 2} 0 ${-h}`} stroke="#17694A" strokeWidth="12" fill="none" strokeLinecap="round" /><g transform={`translate(0 ${-h}) scale(${g}) rotate(${vive(t, 10, 0.7, i)})`} fill={[C.miel, '#E9A25F', '#F8BFB0'][i % 3]} stroke={T} strokeWidth="4">{[0, 1, 2, 3, 4].map((p) => <circle key={p} r="27" cx={Math.cos(p * 1.2566) * 33} cy={Math.sin(p * 1.2566) * 33} />)}<circle r="19" fill="#fff" /></g></g>; })}
    </svg>
  ),
  Frente: ({ t }) => {
    const sale = va(t, G.ano - 0.35, G.ano);
    return (
      <>
        <Titulo t={t} tinta={T} frases={[[G.siembra - 0.2, 'Siembra tus metas'], [G.flor - 0.1, 'Cada meta, una flor'], [G.animo - 0.2, 'Tu ánimo'], [G.cumple - 0.2, 'Tu cumplimiento'], [G.ano - 0.25, 'Tu año en colores'], [G.paso - 0.1, 'Paso a paso']]} />
        <En x={540} y={660 - sale * 900} s={pop(t, G.animo - 0.2)}>
          <div style={{ width: 860, height: 220, borderRadius: 60, background: '#fff', border: `5px solid ${T}`, display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
            {[C.coral, '#F3BD98', C.miel, C.menta, '#7FC497'].map((c, i) => <svg key={c} width="130" height="130" viewBox="-20 -20 40 40" style={{ transform: `scale(${1 + (i === 3 ? 0.22 * pop(t, G.animo + 0.25) : 0)})` }}><circle r="17" fill={c} stroke={T} strokeWidth="2" /><circle cx="-6" cy="-4" r="2.200" fill={T} /><circle cx="6" cy="-4" r="2.200" fill={T} /><path d={`M-7 7Q0 ${[0, 4, 7, 11, 15][i]} 7 7`} stroke={T} strokeWidth="2.400" fill="none" strokeLinecap="round" /></svg>)}
          </div>
        </En>
        <En x={540} y={980 - sale * 1200} s={pop(t, G.cumple - 0.2)}>
          <div style={{ width: 860, height: 300, borderRadius: 60, background: '#fff', border: `5px solid ${T}`, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', padding: '0 40px 40px', boxSizing: 'border-box' }}>
            {[0.5, 0.72, 0.6, 0.86, 0.74, 0.95, 0.9].map((h, i) => <div key={i} style={{ width: 70, height: 220 * h * va(t, G.cumple + i * 0.05, G.cumple + 0.4 + i * 0.05), borderRadius: 24, background: h > 0.8 ? C.verde : '#7FC497', border: `4px solid ${T}` }} />)}
          </div>
        </En>
        {t > G.ano - 0.1 && <div style={{ position: 'absolute', left: 91, top: 530, width: 898, height: 766, borderRadius: 50, background: '#fff', border: `5px solid ${T}`, boxSizing: 'border-box', transform: `scale(${pop(t, G.ano - 0.1)})` }} />}
        {t > G.ano && Array.from({ length: 168 }, (_, i) => { const x = i % 14, y = Math.floor(i / 14), k = pop(t, G.ano + 0.1 + x * 0.07 + y * 0.012); return k <= 0 ? null : <div key={i} style={{ position: 'absolute', left: 120 + x * 60, top: 560 + y * 59, width: 52, height: 52, borderRadius: 14, background: CUADROS[[0, 1, 2, 1, 0, 2, 3, 1, 0, 4, 1, 2, 0, 1, 3][(i * 7 + y * 3) % 15]!], transform: `scale(${k})` }} />; })}
      </>
    );
  },
};
