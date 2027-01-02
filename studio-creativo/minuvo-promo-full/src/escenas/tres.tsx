import type { ReactNode } from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';
import { Abre, Brote, C, Chispas, Cubre, En, entra, Ficha, golpe, P, Titular, va, vive } from '../base';
import { Telefonos } from '../Telefono';

const RAFAGA = [['respira', 'Respira'], ['bocabajo', 'Boca abajo'], ['cierre', 'Cierre del día'], ['calendario', 'Calendario'], ['revision', 'Revisión semanal'], ['invernadero', 'Tu invernadero'], ['resumen', 'Tu resumen del año'], ['brote', 'Viste a Brote'], ['apariencia', 'Seis ambientes'], ['estricto', 'Retos con premios'], ['pila/001', 'Misión de hoy'], ['terminado', 'Presume tu reto']] as const;
const RESTO = ['Pendientes e ideas', 'Repaso con tarjetas', 'Postales de viaje', 'Metas', 'Días buenos', 'Tu ritmo por día', 'En quién te conviertes', 'Tu año con 10 minutos', 'Áreas y sistemas'];
const FONDO = [C.cielo, C.miel, C.noche, C.menta, C.lila, C.coral];
export const Ademas = () => {
  const f = useCurrentFrame(), t0 = 30, i = Math.min(11, Math.floor((f - t0) / 12)), u = f - t0 - i * 12;
  return (
    <Abre x={540} y={960}>
      <Cubre color={f < t0 ? C.verde : FONDO[i % 6]!}>
        {f < t0 ? <Titular y={660} t={250} color={C.blanco} partes={[['Y', 0], ['todavía', 8], ['hay', 17], ['más', 24, C.miel, C.mielTinta]]} /> : <>
          <En x={540} y={960} s={1.14 - 0.14 * va(u, 0, 8)} r={(i % 2 ? 4 : -4) * (1 - va(u, 0, 7)) + (i % 2 ? 2 : -2)}><div style={{ width: 790, height: 1698, borderRadius: 96, padding: 20, background: C.tinta, boxShadow: '0 60px 110px rgb(0 0 0 / .35)' }}><Img src={staticFile(`app/${RAFAGA[i]![0]}.${RAFAGA[i]![0].includes('/') ? 'jpg' : 'png'}`)} style={{ width: 750, height: 1658, objectFit: 'cover', objectPosition: 'top', borderRadius: 78, display: 'block' }} /></div></En>
          <En x={540} y={1230} s={entra(u, -2, { d: 10, s: 300 })} r={i % 2 ? 3 : -3}><div style={{ background: C.tinta, color: C.blanco, fontSize: 104, fontWeight: 900, letterSpacing: -4, padding: '18px 48px 30px', borderRadius: 60, whiteSpace: 'nowrap', boxShadow: '0 40px 80px rgb(0 0 0 / .4)' }}>{RAFAGA[i]![1]}</div></En>
          {[0, 1].map((r) => <div key={r} style={{ position: 'absolute', top: r ? 1545 : 235, left: r ? -1900 + (f - t0) * 9 : 60 - (f - t0) * 9, display: 'flex', gap: 22, transform: `rotate(${r ? 2 : -2}deg)` }}>{[...RESTO, ...RESTO].slice(r * 5).map((x, j) => <Ficha key={j} fondo={j % 2 ? C.miel : C.blanco} tinta={j % 2 ? C.mielTinta : C.tinta} t={54}>{x}</Ficha>)}</div>)}
        </>}
      </Cubre>
    </Abre>
  );
};

const L = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const DIBUJO: Record<string, ReactNode> = {
  Calendario: <g {...L}><rect x="3.500" y="5" width="17" height="15.500" rx="3.500" /><path d="M8 2.800v4M16 2.800v4M3.500 10.500h17" /></g>,
  Siri: <g {...L}><path d="M13 2.500L5 13.500h6L10 21.500 19 10h-6.500Z" /></g>,
  Notion: <g {...L}><path d="M6 3h9l4 4v14H6ZM9.500 11h6M9.500 15h6" /></g>,
  Anki: <g {...L}><rect x="7.500" y="3" width="13" height="13" rx="3" /><path d="M16.500 19.500A2.500 2.500 0 0 1 14 21H6a2.500 2.500 0 0 1-2.500-2.500v-8A2.500 2.500 0 0 1 4.800 8" /></g>,
};
export const Conecta = () => {
  const f = useCurrentFrame(), c = [P('conecta', 4), P('conecta', 5), P('conecta', 6), P('conecta', 8)], sin = P('conecta', 9) - 6, int = P('conecta', 11), cero = P('conecta', 12) - 4, tus = P('conecta', 14) - 6, fin = P('conecta', 18);
  const lugar = [[270, 690], [810, 690], [270, 1270], [810, 1270]] as const;
  return (
    <Abre x={540} y={960}>
      <Cubre color={C.hondo} style={{ color: C.blanco }}>
        {f < sin + 13 && <>
          <Titular y={180} t={160} color={C.blanco} partes={[['Se', 2], ['conecta', P('conecta', 1), C.menta, C.mentaTinta]]} />
          <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>{lugar.map(([x, y], i) => f < c[i]! ? null : <path key={i} d={`M540 980L${x} ${y}`} stroke={C.miel} strokeWidth="18" strokeLinecap="round" strokeDasharray="34 30" strokeDashoffset={f * 3.5} opacity={va(f, c[i]!, c[i]! + 8)} />)}</svg>
          <En x={540} y={980} s={0.84 * entra(f, 4) * (1 + c.reduce((s, x) => s + golpe(f, x, 0.07), 0))} r={vive(f, 3, 1.2)}><div style={{ width: 290, height: 290, borderRadius: 86, overflow: 'hidden', boxShadow: '0 40px 80px rgb(0 0 0 / .4)' }}><Img src={staticFile('icono.png')} style={{ width: 290, height: 290 }} /></div></En>
          {Object.entries(DIBUJO).map(([n, d], i) => f < c[i]! ? null : <En key={n} x={lugar[i]![0]} y={lugar[i]![1] + vive(f, 11, 1.1, i)} s={entra(f, c[i]!, { d: 9 })} r={vive(f, 3, 0.9, i * 2)}><div style={{ width: 400, height: 350, borderRadius: 72, background: [C.menta, C.miel, C.blanco, C.cielo][i], color: [C.mentaTinta, C.mielTinta, C.tinta, C.cieloTinta][i], display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0 40px 70px rgb(0 0 0 / .32)' }}><svg width="168" height="168" viewBox="0 0 24 24">{d}</svg><div style={{ fontSize: 66, fontWeight: 900, letterSpacing: -2 }}>{n}</div></div></En>)}
        </>}
        {f >= sin && f < cero + 13 && <div style={{ position: 'absolute', inset: 0, background: C.cielo, color: C.cieloTinta, clipPath: `inset(0 0 0 ${(1 - va(f, sin, sin + 12)) * 100}%)` }}>
          <Titular y={190} t={185} color={C.cieloTinta} partes={[['Funciona', P('conecta', 9)], ['sin', P('conecta', 10)], ['internet', int, C.cieloTinta, C.cielo]]} />
          <En x={540} y={1050} s={entra(f, sin + 6) + golpe(f, int, 0.06)} r={vive(f, 2.5, 1.4)}><svg width="760" height="760" viewBox="0 0 24 24" {...L} strokeWidth="2.3"><path d="M2.500 9a14 14 0 0 1 19 0" opacity={0.3 + 0.7 * (1 - va(f, int, int + 6))} /><path d="M5.800 12.700a9 9 0 0 1 12.400 0" opacity={0.3 + 0.7 * (1 - va(f, int, int + 6))} /><path d="M9 16.300a4.500 4.500 0 0 1 6 0" opacity={0.3 + 0.7 * (1 - va(f, int, int + 6))} /><circle cx="12" cy="19.500" r=".7" fill="currentColor" /><path d="M4 3.500L20 21" stroke={C.coral} strokeWidth="2.800" strokeDasharray="25" strokeDashoffset={25 * (1 - va(f, int, int + 10))} /></svg></En>
          <En x={800} y={1400} s={entra(f, int + 8, { d: 9 })} r={-5}><Ficha fondo={C.verde} t={62}>Igual funciona</Ficha></En>
        </div>}
        {f >= cero && f < tus + 17 && <div style={{ position: 'absolute', inset: 0, background: C.coral, clipPath: `inset(${(1 - va(f, cero, cero + 12)) * 100}% 0 0 0)` }}>
          <En x={540} y={790} s={1.5 - 0.5 * va(f, cero + 2, cero + 12) + (f - cero) * 0.0009} r={golpe(f, cero + 10, 3)}><div style={{ fontSize: 1020, fontWeight: 900, lineHeight: 0.76, color: C.blanco }}>0</div></En>
          {Array.from({ length: 9 }, (_, i) => { const u = va(f, cero + 14 + i * 3, cero + 50 + i * 3); return <En key={i} x={540 + Math.cos(i * 0.7) * (150 + u * 760)} y={790 + Math.sin(i * 0.7) * (150 + u * 900)} s={(1 - u) * 1.1} r={u * 200}><svg width="130" height="130" viewBox="0 0 24 24" {...L} stroke={C.tinta}><path d="M2 12s3.800-6.500 10-6.500S22 12 22 12s-3.800 6.500-10 6.500S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg></En>; })}
          <En x={540} y={1330} s={entra(f, P('conecta', 13), { d: 10 })} r={-3}><Ficha fondo={C.tinta} t={118}>rastreadores</Ficha></En>
        </div>}
        {f >= tus && <div style={{ position: 'absolute', inset: 0, background: C.menta, clipPath: `circle(${va(f, tus, tus + 16) * 2250}px at 540px 790px)` }}>
          <Titular y={170} t={150} color={C.mentaTinta} partes={[['Tus datos,', tus + 6], ['en tu', P('conecta', 16)], ['dispositivo', fin, C.verde, C.blanco]]} />
          <Telefonos poses={[{ y: 1085 + (1 - entra(f, tus + 2, { d: 14 })) * 900, s: 0.85, ry: vive(f, 12, 1) + (1 - va(f, tus, tus + 34)) * 180, rz: -4, src: 'app/hoy-manana.png' }]} />
          <En x={790} y={1260} s={entra(f, fin - 6, { d: 8 })} r={7 + vive(f, 2, 1.3)}><div style={{ width: 330, height: 330, borderRadius: 999, background: C.verde, display: 'grid', placeItems: 'center', color: C.blanco, boxShadow: '0 50px 80px rgb(10 50 30 / .45)' }}><svg width="190" height="190" viewBox="0 0 24 24" {...L} strokeWidth="2.500"><rect x="4.500" y="10.500" width="15" height="10.500" rx="3" fill={C.miel} stroke={C.miel} /><path d={`M8 10.500V7.500a4 4 0 0 1 8 0v${f > fin + 2 ? 3 : 0}`} /></svg></div></En>
        </div>}
      </Cubre>
    </Abre>
  );
};

export const Planes = () => {
  const f = useCurrentFrame(), g = P('planes', 0), plus = P('planes', 3) - 4, a = [P('planes', 7), P('planes', 9), P('planes', 14)], gar = P('planes', 17);
  const plan = [['Mensual', 'US$7.99', 'al mes', 'COP 24.900', C.blanco, C.tinta], ['Anual', 'US$44.99', 'al año', 'COP 129.000', C.verde, C.blanco], ['Pase Fundador', 'US$54.99', 'un solo pago, 20 cupos', 'COP 159.000', C.mielTinta, C.miel]] as const;
  return (
    <Abre x={540} y={960}>
      <Cubre color={C.menta}>
        {f < plus + 17 && <>
          <Titular y={640} t={240} color={C.mentaTinta} partes={[['Empieza', g], ['gratis', P('planes', 1), C.verde, C.blanco]]} />
          <En x={540} y={1260} s={entra(f, P('planes', 1) + 8)} r={-2}><Ficha fondo={C.blanco} tinta={C.tinta} t={60}>Sin tarjeta y sin crear cuenta</Ficha></En>
          <Chispas x={540} y={960} t={P('planes', 1)} n={16} />
        </>}
        {f >= plus && <div style={{ position: 'absolute', inset: 0, background: C.miel, clipPath: `circle(${va(f, plus, plus + 16) * 2250}px at 540px 960px)` }}>
          <Titular y={165} t={140} color={C.mielTinta} partes={f < gar - 20 ? [['Con', plus + 4], ['Plus', P('planes', 3), C.verde, C.blanco], ['lo abres', P('planes', 4)], ['todo', P('planes', 6)]] : [['15 días', gar - 16, C.verde, C.blanco], ['de garantía', P('planes', 19)], ['web', P('planes', 22)]]} />
          {plan.map(([n, usd, cada, cop, bg, tx], i) => { const t = a[i]!, k = entra(f, t - 4, { d: 11, s: 140 }), y = [640, 940, 1260][i]!; return f < t - 4 ? null : (
            <En key={n} z={i === 1 ? 4 : 2} x={540 + (1 - k) * (i % 2 ? 900 : -900)} y={y + vive(f, 6, 1.1, i)} s={(i === 1 ? 1.03 : 0.95) + vive(f, 0.008, 2, i)} r={[-2, 1.5, -1.5][i]! + (1 - k) * 20}>
              <div style={{ width: 920, height: 270, background: bg, color: tx, borderRadius: 60, padding: '30px 50px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 44px 76px rgb(80 40 5 / .32)' }}>
                <div><div style={{ fontSize: 54, fontWeight: 800 }}>{n}</div><div style={{ fontSize: 116, fontWeight: 900, letterSpacing: -5, lineHeight: 1 }}>{usd}</div><div style={{ fontSize: 42, fontWeight: 700 }}>{cada}</div></div>
                <div style={{ textAlign: 'right' }}>{i === 1 && <div style={{ background: C.miel, color: C.mielTinta, fontSize: 38, fontWeight: 900, padding: '8px 24px 12px', borderRadius: 40, marginBottom: 16, display: 'inline-block' }}>Ahorras 53 %</div>}<div style={{ fontSize: 38, fontWeight: 700 }}>En Colombia</div><div style={{ fontSize: 58, fontWeight: 900, letterSpacing: -2, whiteSpace: 'nowrap' }}>{cop}</div></div>
              </div></En>); })}
        </div>}
        <Chispas x={540} y={700} t={gar - 10} n={18} fuerza={800} />
      </Cubre>
    </Abre>
  );
};

export const Cierre = () => {
  const f = useCurrentFrame(), dos = P('cierre', 1), gr = P('cierre', 3), web = P('cierre', 5), late = 1 + 0.03 * Math.max(0, Math.sin((f / 30) * Math.PI * 2));
  return (
    <Abre x={880} y={950}>
      <Cubre color={C.hondo}>
        {Array.from({ length: 18 }, (_, j) => <div key={j} style={{ position: 'absolute', left: 540, top: 1000, width: 2200, height: 180, background: '#135A42', transformOrigin: '0 50%', transform: `translateY(-90px) rotate(${j * 20 + f * 0.3}deg)`, clipPath: 'polygon(0 50%,100% 0,100% 100%)' }} />)}
        <Titular y={170} t={178} color={C.blanco} partes={[['Prueba', P('cierre', 0)], ['2 minutos', dos, C.miel, C.mielTinta], ['gratis', gr]]} />
        <Brote de={f < web + 20 ? 'salto' : 'saluda'} t={f < web + 20 ? 2 : web + 20} bucle={f >= web + 20} x={540} piso={1290} w={830} s={0.5 + 0.5 * entra(f, 0, { d: 10 })} />
        <En x={540} y={1400} s={entra(f, web - 3, { d: 9 }) * late} z={60}><div style={{ background: C.blanco, color: C.hondo, fontSize: 150, fontWeight: 900, letterSpacing: -6, padding: '22px 72px 42px', borderRadius: 120, whiteSpace: 'nowrap', boxShadow: '0 50px 90px rgb(0 0 0 / .4)' }}>minuvo.app</div></En>
        {f > web + 24 && <En x={540} y={1560} s={entra(f, web + 24)}><div style={{ color: C.menta, fontSize: 50, fontWeight: 700, whiteSpace: 'nowrap' }}>Para los días sin ganas</div></En>}
        <Chispas x={540} y={1100} t={web} n={24} fuerza={820} />
      </Cubre>
    </Abre>
  );
};
