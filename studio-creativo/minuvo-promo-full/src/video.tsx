/** El comercial: tramos 3D de Blender y el interior del celular en 2D limpio, sin contornos. */
import { Audio } from '@remotion/media';
import type { ReactNode } from 'react';
import { AbsoluteFill, Composition, Easing, Img, registerRoot, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { C, En, FPS, pop, Titulo, va, vive } from './base';
import { DURA, E, ESCENAS, RECORRIDOS, TRES, Z, type Recorrido, type Toma } from './guion';

const n3 = (n: number) => String(n).padStart(3, '0');
const SUAVE = '0 30px 60px rgb(30 60 45 / .22), 0 8px 18px rgb(30 60 45 / .14)';
const ALTO: Record<string, number> = { 't-hoy': 2367, 't-enfoque': 2610, 't-crecer': 4066, 't-progreso': 5661, 't-mas': 3278 };
const CLIP: Record<string, number> = { 'minimo/': 121, 'descanso/': 73, 'sala/': 98 };
const LARGO = { saluda: 60, salto: 48, giro: 48, duerme: 60, campeon: 54, sky: 45, lilac: 45, rose: 45 };

const Brote3D = ({ clip, x, piso, w, t }: { clip: keyof typeof LARGO; x: number; piso: number; w: number; t: number }) => {
  const e = pop(t, 0.15, 9), h = w * 1.5;
  return (
    <>
      <div style={{ position: 'absolute', left: x - w * 0.3, top: piso - w * 0.07, width: w * 0.6, height: w * 0.14, borderRadius: '50%', background: 'rgb(25 50 35 / .28)', filter: 'blur(10px)', transform: `scale(${e})` }} />
      <Img src={staticFile(`brote/${clip}/${n3(Math.floor(Math.max(0, t) * 30) % LARGO[clip])}.png`)} style={{ position: 'absolute', left: x - w / 2, top: piso - h * 0.9 + vive(t, 6, 0.8), width: w, height: h, transform: `scale(${e})`, transformOrigin: '50% 90%' }} />
    </>
  );
};
/** Fondo desenfocado: da profundidad sin competir. */
const Fondo = ({ color, bola, t }: { color: string; bola: [string, string]; t: number }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 18%, #ffffff 0%, ${color} 55%)` }}>
    {([[110, 620, 170, 0], [990, 430, 120, 1], [1010, 1380, 230, 0], [60, 1650, 140, 1]] as const).map(([x, y, r, k], i) => <div key={i} style={{ position: 'absolute', left: x - r + vive(t, 26, 0.35, i), top: y - r + vive(t, 30, 0.3, i * 2), width: r * 2, height: r * 2, borderRadius: '50%', background: bola[k], filter: 'blur(14px)', opacity: 0.85 }} />)}
  </AbsoluteFill>
);

const PW = 600, PH = 1290, K = PW / 900, ARRIBA = 545;
/** Dónde queda la cámara en una toma. */
const mira = (x: Toma) => {
  const alto = (ALTO[x.img] ?? 1935) * K, y = x.y * K, rueda = Math.min(Math.max(0, y - PH * 0.45), Math.max(0, alto - PH));
  const fy = y - rueda, punto = ARRIBA + 18 + fy, z = x.z;
  return { rueda, z, punto, ty: z > 1 ? (1160 - punto) * Math.min(1, (z - 1) * 2.6) : 0 };
};
const Pantalla = ({ x, rueda, t }: { x: Toma; rueda: number; t: number }) => {
  const n = CLIP[x.img], src = n ? `app/${x.img}${n3(Math.min(n, Math.floor(Math.max(0, t - x.t) * 30) + 1))}.jpg` : `app/${x.img}.png`;
  return <Img src={staticFile(src)} style={{ position: 'absolute', left: 0, top: -rueda, width: PW }} />;
};
const Tour = ({ r, t }: { r: Recorrido; t: number }) => {
  const i = r.tomas.reduce((a, x, k) => (t >= x.t ? k : a), 0), x = r.tomas[i]!, antes = r.tomas[i - 1] ?? x;
  const u = va(t, x.t, x.t + 0.5, 0, 1, Easing.bezier(0.34, 1.35, 0.5, 1)), a = mira(antes), b = mira(x), m = (p: number, q: number) => p + (q - p) * u;
  const igual = antes.img === x.img, z = m(a.z, b.z), punto = m(a.punto, b.punto), entra = pop(t, 0, 13), toque = t - x.t - 0.35;
  return (
    <>
      <Fondo color={r.fondo} bola={r.bola} t={t} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: 500, bottom: 0, overflow: 'hidden', maskImage: 'linear-gradient(transparent, black 50px)' }}>
        <div style={{ position: 'absolute', left: 0, top: -500, width: 1080, height: 1920, transform: `translateY(${m(a.ty, b.ty) + (1 - entra) * 700}px) scale(${z + 0.012 * Math.sin(t * 0.9)})`, transformOrigin: `540px ${punto}px` }}>
          <div style={{ position: 'absolute', left: 540 - PW / 2 - 18, top: ARRIBA, width: PW + 36, height: PH + 36, borderRadius: 92, background: 'linear-gradient(135deg, #35604C, #17352A)', boxShadow: SUAVE, transform: `perspective(2400px) rotateY(${vive(t, 3.5, 0.28)}deg)` }}>
            <div style={{ position: 'absolute', left: 18, top: 18, width: PW, height: PH, borderRadius: 74, overflow: 'hidden', background: '#F2F7F5' }}>
              {!igual && u < 1 && <div style={{ position: 'absolute', inset: 0, transform: `translateX(${-u * 30}%)` }}><Pantalla x={antes} rueda={a.rueda} t={t} /></div>}
              <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#F2F7F5', transform: igual ? undefined : `translateX(${(1 - Math.min(1, u)) * 100}%)` }}><Pantalla x={x} rueda={igual ? m(a.rueda, b.rueda) : b.rueda} t={t} /></div>
              {x.z > 1 && toque > 0 && toque < 0.5 && <div style={{ position: 'absolute', left: PW / 2 - 60, top: b.punto - ARRIBA - 18 - 60, width: 120, height: 120, borderRadius: '50%', background: 'rgb(255 190 60 / .45)', transform: `scale(${0.3 + toque * 2.4})`, opacity: 1 - toque * 2 }} />}
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(${118 + vive(t, 8, 0.3)}deg, transparent 38%, rgb(255 255 255 / .13) 45%, transparent 55%)` }} />
            </div>
          </div>
        </div>
      </div>
      <Brote3D clip={r.brote} x={540 + r.lado * 400} piso={1880} w={300} t={t} />
      <Titulo t={t} tinta={C.tinta} frases={r.titulos} />
    </>
  );
};
const Salas = ({ t }: { t: number }) => (
  <>
    <Tour r={{ ...RECORRIDOS.salas!, lado: -1 }} t={t} />
    {(['sky', 'lilac', 'rose'] as const).map((c, i) => (t > 1 + i * 0.4 ? <Brote3D key={c} clip={c} x={[520, 730, 930][i]!} piso={1895} w={270} t={t - 1 - i * 0.4} /> : null))}
  </>
);

const PREMIOS = ['lantern', 'moon', 'headband', 'laurel', 'gold', 'mask', 'telescope', 'wings', 'trophy'] as const;
const Estricto = ({ t }: { t: number }) => {
  const juego = va(t, E.cumple - 0.25, E.cumple + 0.15), pct = Math.round(va(t, E.cumple, E.cumple + 0.6, 0, 85, Easing.out(Easing.cubic))), sale = va(t, E.gana - 0.15, E.gana + 0.2);
  return (
    <>
      <Fondo color="#D9D0F5" bola={['#D6CBF4', '#F8DC8F']} t={t} />
      {juego < 1 && <En x={540} y={1150 + juego * 1500} s={pop(t, 0.05, 13) * (1 + 0.04 * va(t, 0, E.cumple))} r={vive(t, 2, 0.5)}><div style={{ width: 636, height: 1326, borderRadius: 92, padding: 18, background: '#1F3A2F', boxShadow: SUAVE }}><Img src={staticFile(`app/estricto${t > E.dias ? '-1' : ''}.png`)} style={{ width: 600, height: 1290, borderRadius: 74 }} /></div></En>}
      {t > E.cumple - 0.1 && <En x={540} y={820 - sale * 60} s={pop(t, E.cumple - 0.1)} o={1 - sale}>
        <svg width="620" height="620" viewBox="-110 -110 220 220"><circle r="96" fill="#fff" /><circle r="84" fill="none" stroke="#ECE8FA" strokeWidth="18" /><circle r="84" fill="none" stroke="#2FAE6C" strokeWidth="18" strokeLinecap="round" strokeDasharray={`${(527.8 * pct) / 100 + 0.01} 527.8`} transform="rotate(-90)" /><text y="18" textAnchor="middle" fontSize="54" fontWeight="900" fill={C.tinta} fontFamily="Gabarito">{pct} %</text></svg>
      </En>}
      {t > E.cumple - 0.1 && <Brote3D clip={t > E.gana ? 'campeon' : 'saluda'} x={540} piso={1720} w={560} t={t - E.cumple + 0.1} />}
      {PREMIOS.map((id, j) => {
        const en = E.gana + 0.15 + j * 0.08, a = ((202 - j * 28) * Math.PI) / 180, k = pop(t, en), x = 540 + Math.cos(a) * 425, y = 1240 - Math.sin(a) * 530;
        return t < en ? null : <En key={id} x={540 + (x - 540) * k} y={1240 + (y - 1240) * k + vive(t, 8, 0.9, j)} s={k}><div style={{ width: 200, height: 200, borderRadius: '50%', background: '#fff', boxShadow: SUAVE, display: 'grid', placeItems: 'center' }}><Img src={staticFile(`premios/${id}/${n3((Math.floor(t * 30) + j * 5) % 48)}.png`)} style={{ width: 190, height: 190 }} /></div></En>;
      })}
      <Titulo t={t} tinta={C.tinta} frases={[[0.15, '¿Quieres un reto?'], [E.mano, 'Modo Estricto'], [E.dias, 'De 7 a 90 días'], [E.cumple, 'Cumple el 85 %'], [E.gana, 'Gana premios']]} />
    </>
  );
};

const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const CONECTA: readonly [string, string, ReactNode][] = [
  ['Calendario', '#BFE8CF', <g {...L}><rect x="3.500" y="5" width="17" height="15.500" rx="3.500" /><path d="M8 2.800v4M16 2.800v4M3.500 10.500h17" /></g>],
  ['Siri', '#F8DC8F', <path {...L} d="M13 2.500L5 13.500h6L10 21.500 19 10h-6.500Z" />],
  ['Notion', '#FFFFFF', <path {...L} d="M6 3h9l4 4v14H6ZM9.500 11h6M9.500 15h6" />],
  ['Anki', '#CBE6F4', <g {...L}><rect x="7.500" y="3" width="13" height="13" rx="3" /><path d="M16.500 19.500A2.500 2.500 0 0 1 14 21H6a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 4.800 8" /></g>],
];
const PLANES = [['Mensual', 'USD 7.99', 'al mes', 'COP 24.900', '#fff'], ['Anual', 'USD 44.99', 'al año', 'COP 129.000', '#BFE8CF'], ['Pase Fundador', 'USD 54.99', 'un solo pago', 'COP 159.000', '#F8DC8F']] as const;
const Chip = ({ children, fondo = '#fff', tinta = C.tinta, t = 56 }: { children: ReactNode; fondo?: string; tinta?: string; t?: number }) => <div style={{ background: fondo, color: tinta, fontSize: t, fontWeight: 800, padding: `${t * 0.35}px ${t * 0.75}px ${t * 0.42}px`, borderRadius: t * 1.4, boxShadow: SUAVE, whiteSpace: 'nowrap' }}>{children}</div>;
const Cierre = ({ t }: { t: number }) => {
  const apps = 1 - va(t, Z.tus - 0.2, Z.tus), priv = 1 - va(t, Z.gratis - 0.2, Z.gratis), planes = 1 - va(t, Z.prueba - 0.25, Z.prueba), fin = t >= Z.prueba - 0.1;
  return (
    <>
      <Fondo color={fin ? '#BFE8CF' : t > Z.gratis ? '#FFEFCF' : t > Z.tus ? '#D6E9F5' : '#E2F2E6'} bola={['#BFE8CF', '#F8DC8F']} t={t} />
      {t < Z.gratis && <Brote3D clip={t > Z.tus ? 'duerme' : 'saluda'} x={540} piso={1700} w={520} t={t} />}
      {CONECTA.map(([n, c, d], i) => { const [x, y] = [[230, 720], [850, 720], [230, 1060], [850, 1060]][i]!; return <En key={n} x={x!} y={y! + vive(t, 14, 0.8, i * 1.7)} s={pop(t, Z.iconos[i]!) * apps} r={vive(t, 3, 0.6, i)}><div style={{ width: 290, height: 270, borderRadius: 70, background: c, boxShadow: SUAVE, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 50, fontWeight: 800, color: C.tinta }}><svg width="124" height="124" viewBox="0 0 24 24">{d}</svg>{n}</div></En>; })}
      <En x={540} y={720} s={pop(t, Z.tus + 0.1) * priv}><svg width="300" height="330" viewBox="0 0 24 26" style={{ filter: 'drop-shadow(0 20px 24px rgb(30 60 45 / .25))' }}><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="#17694A" strokeWidth="2.800" strokeLinecap="round" /><rect x="3" y="11" width="18" height="14" rx="4.500" fill="#F8DC8F" /><circle cx="12" cy="17" r="2.200" fill="#17694A" /><rect x="11.200" y="18" width="1.600" height="3.600" rx=".8" fill="#17694A" /></svg></En>
      <En x={540} y={990} s={pop(t, Z.sinR) * priv} r={-3}><Chip fondo={C.hondo} tinta="#fff" t={66}>Sin rastreadores</Chip></En>
      <En x={540} y={1140} s={pop(t, Z.internet) * priv} r={3}><Chip>Funciona sin internet</Chip></En>
      {t > Z.gratis && t < Z.plus + 0.1 && <><Brote3D clip="salto" x={540} piso={1600} w={640} t={t - Z.gratis} /><En x={540} y={640} s={pop(t, Z.gratis + 0.2)}><Chip t={56}>Sin tarjeta y sin crear cuenta</Chip></En></>}
      {PLANES.map(([n, usd, cada, cop, bg], i) => { const k = pop(t, Z.plus + i * 0.14, 12); return (
        <En key={n} x={540 + (1 - k) * (i % 2 ? 1100 : -1100)} y={640 + i * 280 + vive(t, 6, 0.7, i)} s={planes} o={k > 0 ? 1 : 0}>
          <div style={{ width: 960, height: 245, borderRadius: 66, background: bg, boxShadow: SUAVE, boxSizing: 'border-box', padding: '0 50px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: C.tinta }}>
            <div><div style={{ fontSize: 48, fontWeight: 800 }}>{n}</div><div style={{ fontSize: 94, fontWeight: 900, letterSpacing: -3, lineHeight: 1, whiteSpace: 'nowrap' }}>{usd}</div><div style={{ fontSize: 36, fontWeight: 700 }}>{cada}</div></div>
            <div style={{ textAlign: 'right' }}><div style={{ fontSize: 36, fontWeight: 700 }}>En Colombia</div><div style={{ fontSize: 60, fontWeight: 900, whiteSpace: 'nowrap' }}>{cop}</div></div>
          </div>
        </En>); })}
      <En x={540} y={1500} s={pop(t, Z.garantia) * planes}><Chip fondo={C.verde} tinta="#fff" t={50}>Web: 15 días de garantía</Chip></En>
      {fin && <Brote3D clip="campeon" x={540} piso={1760} w={680} t={t - Z.prueba} />}
      <En x={540} y={720} s={pop(t, Z.prueba + 0.5) * (1 + 0.025 * Math.max(0, Math.sin(t * 6)))}><div style={{ background: '#fff', color: C.hondo, fontSize: 156, fontWeight: 900, letterSpacing: -5, padding: '24px 70px 46px', borderRadius: 130, whiteSpace: 'nowrap', boxShadow: SUAVE }}>minuvo.app</div></En>
      {fin && Array.from({ length: 36 }, (_, i) => { const u = (t - Z.prueba) * (0.6 + (i % 5) * 0.12); return <div key={i} style={{ position: 'absolute', left: (i * 137) % 1080 + vive(t, 22, 1.2, i), top: ((i * 89 + u * 520) % 1450) + 470, width: 18, height: 28, borderRadius: 9, background: ['#F8DC8F', '#F8BFB0', '#D6CBF4', '#fff'][i % 4], transform: `rotate(${u * 240 + i * 30}deg)`, opacity: va(t, Z.prueba, Z.prueba + 0.4) }} />; })}
      <Titulo t={t} tinta={C.tinta} frases={[[0.15, 'Se conecta'], [Z.tus, 'Tus datos, en tu dispositivo'], [Z.gratis, 'Empieza gratis'], [Z.plus, 'Con Plus, todo'], [Z.prueba, 'Prueba 2 minutos gratis']]} />
    </>
  );
};

const Escena = ({ id, dura }: { id: string; dura: number }) => {
  const t = useCurrentFrame() / FPS, tres = TRES[id];
  if (tres) {
    const ahora = tres.titulos.find(([a, , b]) => t >= a - 0.08 && t < b);
    return (
      <AbsoluteFill>
        <Img src={staticFile(`muestra/${n3(Math.min(tres.a, tres.de + Math.floor(t * 30)))}.png`)} style={{ width: 1080, height: 1920 }} />
        {ahora && <AbsoluteFill style={{ opacity: 1 - va(t, ahora[2] - 0.15, ahora[2]) }}><Titulo t={t} tinta={C.tinta} frases={[[ahora[0], ahora[1]]]} /></AbsoluteFill>}
        {/* corte de la pantalla del celular hacia adentro */}
        {id === 'cima' && <AbsoluteFill style={{ background: '#FFF3DF', opacity: va(t, dura - 0.22, dura) }} />}
        {id === 'pila' && <AbsoluteFill style={{ background: '#FFF3DF', opacity: 1 - va(t, 0, 0.3) }} />}
      </AbsoluteFill>
    );
  }
  // el interior entra desde la derecha, como salió el anterior
  const entra = va(t, 0, 0.32, 1, 0, Easing.out(Easing.cubic));
  return (
    <AbsoluteFill style={{ transform: `translateX(${entra * 100}%)`, filter: entra > 0.02 ? `blur(${entra * 12}px)` : undefined, overflow: 'hidden' }}>
      {id === 'salas' ? <Salas t={t} /> : id === 'estricto' ? <Estricto t={t} /> : id === 'cierre' ? <Cierre t={t} /> : <Tour r={RECORRIDOS[id]!} t={t} />}
    </AbsoluteFill>
  );
};
const Promo = () => (
  <AbsoluteFill style={{ background: '#FFF3DF', fontFamily: 'Gabarito' }}>
    {ESCENAS.map((e, i) => { const de = Math.round(e.desde * FPS), sig = ESCENAS[i + 1]; return <Sequence key={e.id} name={e.id} from={de} durationInFrames={Math.round((e.desde + e.dura) * FPS) - de + (sig && !TRES[sig.id] ? 20 : 0)}><Escena id={e.id} dura={e.dura} /></Sequence>; })}
    <Audio src={staticFile('audio/maestra.wav')} />
  </AbsoluteFill>
);
registerRoot(() => <Composition id="MinuvoPromo" component={Promo} durationInFrames={Math.round(DURA * FPS)} fps={FPS} width={1080} height={1920} />);
