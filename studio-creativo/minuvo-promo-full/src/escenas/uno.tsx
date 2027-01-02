import { interpolate, useCurrentFrame } from 'remotion';
import { Abre, Brote, C, Chispas, Cubre, En, entra, Ficha, golpe, largo, lim, P, Titular, va, vive } from '../base';
import { dedo, graba, Telefonos } from '../Telefono';
import tMin from '../../public/app/minimo.json';
import tDes from '../../public/app/descanso.json';

const LISTA = ['Correr 10 km', 'Inglés', 'Meditar 1 hora', 'Ordenar TODO', 'Leer 50 páginas', 'Dieta nueva', 'Gimnasio', 'Diario', 'Madrugar', 'Curso online', 'Cero azúcar', 'Agua: 3 litros', 'Correos', 'Aprender piano', 'Estirar', 'Empezar el lunes'];
export const Gancho = () => {
  const f = useCurrentFrame(), rota = P('gancho', 2), lista = P('gancho', 3), culpa = P('gancho', 6), cae = P('gancho', 10), g = golpe(f, rota, 34) + golpe(f, cae, 44);
  const n = f < rota ? Math.min(47, 31 + Math.floor(f / 2)) : 0, k = entra(f, rota, { d: 9 });
  return (
    <Cubre color={C.tinta} style={{ color: C.blanco }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translate(${g}px,${g * 0.6}px) scale(${1 + f / 4200})` }}>
        {f < lista && <>
          <En x={540} y={470} s={entra(f, -6)}><div style={{ fontSize: 120, fontWeight: 800 }}>Tu racha</div></En>
          <En x={540} y={930} s={f < rota ? 1 + vive(f, 0.02, 8) : 0.7 + 0.45 * k} r={f < rota ? 0 : -7}><div style={{ fontSize: 820, fontWeight: 900, lineHeight: 0.8, letterSpacing: -40, color: f < rota ? C.miel : C.coral }}>{n}</div></En>
          {f >= rota && Array.from({ length: 14 }, (_, i) => { const u = f - rota, a = i * 2.4; return <En key={i} x={540 + Math.cos(a) * u * 21} y={930 + Math.sin(a) * u * 17 + u * u * 0.5} r={u * (i % 2 ? 11 : -9)}><div style={{ width: 46 + (i % 4) * 22, height: 42, background: C.miel, borderRadius: 8 }} /></En>; })}
        </>}
        {f >= lista && f < culpa + 20 && <div style={{ position: 'absolute', left: 110, top: 420 - va(f, lista, culpa + 20, 0, 3900, (x) => x ** 1.5), width: 1000, transform: 'skewY(-5deg)', transformOrigin: '0 0' }}>
          {[...LISTA, ...LISTA, ...LISTA].map((x, i) => <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 34, fontSize: 96, fontWeight: 800, height: 142, color: i % 5 === 2 ? C.coral : C.blanco }}><i style={{ width: 66, height: 66, borderRadius: 20, border: `8px solid ${i % 5 === 2 ? C.coral : '#5E7068'}`, flex: 'none' }} />{x}</div>)}
        </div>}
        {f >= lista && f < culpa && <div style={{ position: 'absolute', left: -60, right: -60, top: -60, height: 540, background: `linear-gradient(${C.tinta} 78%, transparent)` }} />}
        {f >= lista && f < culpa && <Titular y={170} t={170} color={C.blanco} partes={[['Otra', lista], ['lista', lista + 7], ['eterna', P('gancho', 5), C.coral, C.blanco]]} />}
        {f >= culpa && <div style={{ position: 'absolute', inset: 0, background: C.coral, clipPath: `inset(${(1 - va(f, culpa, culpa + 14)) * 100}% 0 0 0)` }}>
          <En x={540} y={560} s={entra(f, culpa + 3)} r={vive(f, 1.2, 2)}><div style={{ fontSize: 150, fontWeight: 900, color: C.tinta, whiteSpace: 'nowrap' }}>y otra vez</div></En>
          <En x={540} y={940} s={f < cae ? 0 : 2.3 - 1.3 * va(f, cae, cae + 7)} r={-5 + golpe(f, cae, 4)}><div style={{ fontSize: 272, fontWeight: 900, letterSpacing: -14, lineHeight: 1, color: C.blanco, whiteSpace: 'nowrap' }}>la culpa</div></En>
        </div>}
      </div>
    </Cubre>
  );
};

export const Brotes = () => {
  const f = useCurrentFrame(), sale = P('brote', 3) - 6, dia = P('brote', 7), no = P('brote', 13), fin = P('brote', 16);
  const m = f < dia + 14 ? 0 : f < dia + 34 ? 1 : 2, fondos = [C.cielo, C.miel, C.noche] as const;
  const llega = entra(f, 2, { d: 15, s: 70, m: 1 }), vuelo = va(f, sale, sale + 26, 0, 1), cerca = va(f, no - 4, no + 30);
  return (
    <Abre y={940}>
      <Cubre color={C.cielo}>
        {[1, 2].map((i) => <div key={i} style={{ position: 'absolute', inset: 0, background: fondos[i], clipPath: `circle(${va(f, dia + (i === 1 ? 14 : 34), dia + (i === 1 ? 30 : 50)) * 2200}px at 860px 330px)` }} />)}
        <En x={860} y={330 - vive(f, 14, 1.3)} s={entra(f, 12)} r={f * 0.4}><div style={{ width: 210, height: 210, borderRadius: 999, background: m === 2 ? '#F8EEDC' : m === 1 ? C.flor : '#F7C25B', boxShadow: `0 0 0 34px ${m === 2 ? 'rgb(248 238 220 / .14)' : 'rgb(255 246 214 / .6)'}` }} /></En>
        {f < dia ? <Titular y={190} t={165} color={C.cieloTinta} partes={[['Este', P('brote', 1)], ['es', P('brote', 1) + 8], ['Brote', P('brote', 3), C.verde, C.blanco]]} />
          : f < no - 2 && <En x={400} y={330} s={entra(f, dia + [0, 14, 34][m]!)} r={-3}><div style={{ fontSize: 190, fontWeight: 900, letterSpacing: -7, color: m === 2 ? C.blanco : m ? C.mielTinta : C.cieloTinta }}>{['Mañana', 'Tarde', 'Noche'][m]}</div></En>}
        {f >= no && <Titular y={170} t={150} color={C.blanco} partes={[['¡No', no], ['cabe!', no + 9, C.miel, C.mielTinta]]} />}
        <Telefonos poses={[{ y: 1080 + (1 - llega) * 1500 + cerca * 130, s: 0.85 - cerca * 0.06, ry: (1 - llega) * -330 + vive(f, 7, 0.8) + cerca * 20, rx: 6 - 6 * llega + vive(f, 2, 1.1), rz: -4 + vive(f, 1.5, 0.7) - cerca * 6, src: `app/hoy-${['manana', 'tarde', 'noche'][m]}.png` }]} />
        {f >= sale && f < no && <Brote de={f < dia ? 'salto' : 'saluda'} t={f < dia ? sale : dia} x={540 - 190 * vuelo} piso={850 + 590 * vuelo} w={640} s={0.16 + 0.9 * vuelo + Math.sin(vuelo * Math.PI) * 0.25} r={-14 * Math.sin(vuelo * Math.PI)} sombra={vuelo} />}
        {f >= no && <Brote de="giro" t={no - 14} x={350 + 190 * cerca} piso={1440 + 190 * cerca} w={640} s={1.06 + 0.52 * cerca + golpe(f, fin, 0.03)} />}
        <Chispas x={480} y={1000} t={sale + 24} n={14} />
      </Cubre>
    </Abre>
  );
};

const TAREAS = ['Responder correos', 'Ordenar el escritorio', 'Comprar mercado', 'Llamar al banco'];
export const Pila = () => {
  const f = useCurrentFrame(), pasa = P('pila', 5) + 21, fija = P('pila', 18), fin = largo('pila');
  // la batería baja mientras se dice cuánta energía hay; las tareas se van cuando se nombran
  const t = interpolate(f, [0, 30, P('pila', 4), pasa, pasa + 110, fija - 20, fija + 20, fin + 16], [0.3, 0.6, 1.35, 1.7, 3.35, 4.1, 4.3, 5.1], lim);
  const e = interpolate(t, [0.7, 3.4], [95, 6], lim), tono = e > 66 ? '#2F855A' : e > 33 ? '#A87814' : '#C0703C', k = entra(f, 4, { d: 14, s: 110 });
  return (
    <Abre x={540} y={1100}>
      <Cubre color={C.miel}>
        <En x={980} y={1180} r={-16 + vive(f, 2)} s={entra(f, 10)}><div style={{ width: 760, height: 760, borderRadius: 999, background: '#F7C688' }} /></En>
        {f < pasa - 8 ? <Titular y={170} t={150} color={C.mielTinta} partes={[['¿Cuánta', P('pila', 1)], ['energía', P('pila', 2)], ['tienes?', P('pila', 3)]]} /> : f < fija - 6
          ? <Titular y={170} t={185} color={C.mielTinta} partes={[['Hoy', pasa - 6], ['→', pasa], ['Mañana', pasa + 6, C.mielTinta, C.miel]]} />
          : <Titular y={170} t={150} color={C.mielTinta} partes={[['Lo', fija - 6], ['innegociable', fija, C.verde, C.blanco], ['se', fija + 21], ['queda', fija + 29]]} />}
        <Telefonos poses={[{ x: 395 - 55 * va(f, pasa - 10, pasa + 20), y: 1085 + (1 - k) * 1200, s: 0.85 - 0.05 * va(f, pasa - 10, pasa + 20), ry: 17 - 7 * va(f, pasa - 10, pasa + 20) + vive(f, 3, 0.9) + (1 - k) * 120, rx: 2, rz: -3 + vive(f, 1, 0.7), src: graba('pila', t), color: C.mielTinta }]} />
        {/* La pila, fuera del teléfono */}
        {f < pasa + 6 && <En x={800} y={960} s={entra(f, P('pila', 2)) * (1 - va(f, pasa - 6, pasa + 6))} r={6 + vive(f, 3, 1.5)}>
          <div style={{ width: 250, height: 470, borderRadius: 62, border: `20px solid ${C.mielTinta}`, background: C.blanco, position: 'relative', boxShadow: '0 40px 70px rgb(80 40 5 / .35)' }}>
            <div style={{ position: 'absolute', top: -56, left: 65, width: 80, height: 38, borderRadius: '16px 16px 0 0', background: C.mielTinta }} />
            <div style={{ position: 'absolute', left: 14, right: 14, bottom: 14, height: `${8 + e * 0.86}%`, borderRadius: 34, background: tono }} />
          </div></En>}
        {/* De una en una: salen de la pantalla, con perspectiva, a su propia columna */}
        {TAREAS.map((x, i) => { const a = pasa + i * 30, u = va(f, a, a + 22), cae = golpe(f, a + 22, 7); return f < a ? null : (
          <En key={x} z={5 + i} x={340 + 478 * u} y={1120 - 300 * Math.sin(u * Math.PI) + (880 + i * 142 - 1120) * u + cae} s={0.4 + 0.6 * u} r={-14 * (1 - u) + cae * 0.3}>
            <div style={{ width: 430, background: C.blanco, color: C.tinta, borderRadius: 30, padding: '18px 26px 20px', transform: `perspective(900px) rotateY(${-13 - 26 * (1 - u)}deg) rotateX(${3 + 14 * (1 - u)}deg)`, boxShadow: '0 4px 8px rgb(80 40 5 / .18), 0 18px 30px rgb(80 40 5 / .2), 0 44px 64px rgb(80 40 5 / .2)' }}><div style={{ fontSize: 37, fontWeight: 800, whiteSpace: 'nowrap' }}>{x}</div><div style={{ fontSize: 29, fontWeight: 600, color: '#8A5A1F' }}>Pasa a mañana</div></div>
          </En>); })}
        {f >= fija - 4 && <En z={20} x={818} y={690} s={entra(f, fija - 4, { d: 9 }) * (1 + vive(f, 0.012, 3))} r={golpe(f, fija + 6, 3)}>
          <div style={{ width: 430, background: C.verde, color: C.blanco, borderRadius: 34, padding: '22px 26px 24px', transform: 'perspective(900px) rotateY(-13deg)', boxShadow: '0 18px 30px rgb(20 50 30 / .3), 0 44px 70px rgb(20 50 30 / .3)' }}>
            <div style={{ fontSize: 37, fontWeight: 900, whiteSpace: 'nowrap' }}>Enviar la propuesta</div><div style={{ fontSize: 30, fontWeight: 700, color: C.miel }}>Innegociable: se queda</div>
          </div></En>}
        {f >= P('pila', 4) && <Brote de="cansado" t={P('pila', 4) - 20} x={140} piso={1850} w={290} s={entra(f, P('pila', 4) - 20)} z={15} />}
      </Cubre>
    </Abre>
  );
};

export const Minimo = () => {
  const f = useCurrentFrame(), dos = P('minimo', 3), cuenta = P('minimo', 8), noche = P('minimo', 9) - 8, des = P('minimo', 13), cero = P('minimo', 18), T = tMin.toques;
  const t = interpolate(f, [0, dos + 20, P('minimo', 5), cuenta - 10, cuenta, noche], [0, T[0]![0]! - 0.35, T[0]![0]! + 0.1, T[1]![0]! - 0.1, T[1]![0]!, 3.9], lim), t2 = interpolate(f, [noche, des, des + 110], [0, tDes.toques[0]![0]!, 2.3], lim);
  const n = va(f, noche, noche + 20), k = entra(f, 6, { d: 14, s: 110 });
  return (
    <Abre x={540} y={760}>
      <Cubre color={C.menta}>
        <En x={540} y={930} s={f < dos ? 0 : 1.25 - 0.25 * entra(f, dos)} o={1 - n}><div style={{ fontSize: 1500, fontWeight: 900, lineHeight: 0.8, color: '#A4D9B0' }}>2</div></En>
        <div style={{ position: 'absolute', inset: 0, background: C.noche, clipPath: `circle(${n * 2250}px at 540px 1900px)` }}>
          {Array.from({ length: 26 }, (_, i) => <En key={i} x={(i * 397) % 1080} y={(i * 263) % 1500} s={0.6 + 0.4 * Math.sin(f / 11 + i)}><div style={{ width: 12, height: 12, borderRadius: 9, background: '#F8EEDC' }} /></En>)}
        </div>
        {f < dos - 4 ? <Titular y={170} t={190} color={C.mentaTinta} partes={[['¿Sin', P('minimo', 0)], ['ganas?', P('minimo', 1), C.mentaTinta, C.menta]]} /> : f < P('minimo', 5) - 4
          ? <Titular y={170} t={180} color={C.mentaTinta} partes={[['Solo', P('minimo', 2)], ['2 minutos', dos, C.verde, C.blanco]]} /> : f < noche
            ? <Titular y={170} t={140} color={C.mentaTinta} partes={[['Lo', P('minimo', 5)], ['mínimo', P('minimo', 6), C.miel, C.mielTinta], ['también', P('minimo', 7)], ['cuenta', cuenta]]} /> : f < cero - 70
              ? <Titular y={170} t={165} color={C.blanco} partes={[['Hoy', P('minimo', 11)], ['descanso', des, C.menta, C.mentaTinta]]} />
              : <Titular y={170} t={165} color={C.blanco} partes={[['Nada', P('minimo', 15)], ['vuelve', P('minimo', 16)], ['a', P('minimo', 17)], ['cero', cero, C.coral, C.blanco]]} />}
        <Telefonos poses={[{ x: 600 - 20 * n, y: 1085 + (1 - k) * 1300, s: 0.85 + golpe(f, cuenta, 0.02), ry: -14 + vive(f, 4, 0.9) + n * 374 * (n < 1 ? 1 : 0) + (n === 1 ? 14 : 0), rz: 3 + vive(f, 1.2, 0.7), src: n < 0.5 ? graba('minimo', t) : graba('descanso', t2), dedo: n < 0.5 ? dedo(T, t) : dedo(tDes.toques, t2) }]} />
        {f < noche + 6 && <Brote de="salto" t={f < cuenta - 6 ? 9999 : cuenta - 6} x={210} piso={1470} w={480} />}
        {f < cuenta - 6 && f > 14 && <Brote de="saluda" t={14} x={210} piso={1470} w={480} s={entra(f, 14)} />}
        {f >= noche + 6 && <Brote de="duerme" t={noche + 6} bucle x={230} piso={1470} w={500} s={entra(f, noche + 8)} />}
        {f >= des && [0, 1, 2].map((i) => { const u = ((f - des + i * 26) % 78) / 78; return <En key={i} x={330 + u * 120} y={980 - u * 230} s={0.5 + u} o={Math.sin(u * Math.PI)} r={-12}><div style={{ fontSize: 96, fontWeight: 900, color: C.miel }}>z</div></En>; })}
        {f >= cuenta && f < noche + 10 && <En x={250} y={640} s={entra(f, cuenta, { d: 8 })} r={-10}><div style={{ width: 230, height: 230, borderRadius: 999, background: C.verde, display: 'grid', placeItems: 'center', boxShadow: '0 36px 60px rgb(10 50 30 / .35)' }}><svg width="140" height="140" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500" strokeDasharray="22" strokeDashoffset={22 * (1 - va(f, cuenta + 3, cuenta + 15))} /></svg></div></En>}
        <Chispas x={300} y={900} t={cuenta} n={18} />
        {f >= des + 30 && f < cero - 74 && <En x={360} y={600} s={entra(f, des + 30)} r={-4}><Ficha fondo={C.miel} tinta={C.mielTinta} t={54}>Descansar no resta</Ficha></En>}
      </Cubre>
    </Abre>
  );
};
