import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { Abre, Brote, C, Chispas, Cubre, En, entra, Ficha, Flor, golpe, Hoja, largo, lim, P, Premio, Titular, va, vive } from '../base';
import { dedo, graba, Telefonos } from '../Telefono';
import tEnf from '../../public/app/enfoque.json';

const MIN = [2, 10, 15, 25, 50, 90];
export const Enfoque = () => {
  const f = useCurrentFrame(), a = P('enfoque', 2), [ll, ol, ri] = [P('enfoque', 8), P('enfoque', 9), P('enfoque', 11)] as const, T = tEnf.toques, k = entra(f, 3, { d: 15, s: 120 });
  const t = interpolate(f, [0, a, a + 60, ll, ol, ri, largo('enfoque')], [0.1, T[0]![0]!, T[5]![0]! + 0.06, T[6]![0]!, T[7]![0]!, T[8]![0]!, 3.58], lim), n = Math.min(5, Math.floor((f - a) / 12)), agua = f >= ri ? 2 : f >= ol ? 1 : 0;
  return (
    <Abre x={600} y={1100}>
      <Cubre color={C.cielo}>
        <div style={{ position: 'absolute', inset: 0, background: '#0E3346', clipPath: `circle(${va(f, ll - 12, ll + 6) * 2250}px at 540px 1050px)` }} />
        {f >= ll - 12 && agua === 0 && Array.from({ length: 60 }, (_, i) => { const v = 40 + (i % 5) * 9, y = ((i * 331 + f * v) % 2200) - 200; return <div key={i} style={{ position: 'absolute', left: ((i * 197) % 1180) - y * 0.12, top: y, width: 7, height: 130 + (i % 4) * 30, borderRadius: 9, background: '#9CC7E8', opacity: 0.35 + (i % 3) * 0.2, transform: 'rotate(7deg)' }} />; })}
        {agua === 1 && [0, 1, 2, 3].map((i) => <svg key={i} width="1500" height="900" viewBox="0 0 1500 900" style={{ position: 'absolute', left: -200 + vive(f, 90, 1.6, i), top: 1920 - va(f, ol, ol + 14) * (1500 - i * 300) + vive(f, 26, 2, i) }}><path d={`M0 90${Array.from({ length: 6 }, (_, j) => `Q${j * 250 + 62} ${j % 1 ? 0 : 0} ${j * 250 + 125} 90T${j * 250 + 250} 90`).join('')}V900H0Z`} fill={['#2B6C8E', '#3F8FB3', '#6DB6D3', '#A9D6E2'][i]} /></svg>)}
        {agua === 2 && Array.from({ length: 9 }, (_, i) => <svg key={i} width="1500" height="200" viewBox="0 0 1500 200" style={{ position: 'absolute', left: -380 + ((f * (9 + (i % 3) * 4)) % 300), top: 130 + i * 195, opacity: 0.85 }}><path d="M0 100Q75 40 150 100T300 100T450 100T600 100T750 100T900 100T1050 100T1200 100T1350 100T1500 100" fill="none" stroke={['#4FA3A5', '#7CC4B8', '#A9D6E2'][i % 3]} strokeWidth={34 - (i % 3) * 8} strokeLinecap="round" /></svg>)}
        {f < ll - 12 ? (f < a - 2 ? <Titular y={190} t={150} color={C.cieloTinta} partes={[['Concéntrate', P('enfoque', 1) - 6]]} />
          : <En x={540} y={305} s={0.7 + 0.3 * entra(f, a + n * 12, { d: 9 })}><div style={{ fontSize: 340, fontWeight: 900, letterSpacing: -14, lineHeight: 0.9, color: C.cieloTinta, whiteSpace: 'nowrap' }}>{MIN[Math.max(0, n)]}<span style={{ fontSize: 130, letterSpacing: -3 }}> min</span></div></En>)
          : <En x={540} y={300} s={entra(f, [ll, ol, ri][agua]! - 3, { d: 9 })} r={-3}><Ficha fondo={C.blanco} tinta={C.cieloTinta} t={170}>{['Lluvia', 'Olas', 'Río'][agua]}</Ficha></En>}
        <Telefonos poses={[{ x: 540 + vive(f, 10, 0.8), y: 1085 + (1 - k) * 1300, s: 0.85 + golpe(f, ll, 0.015), ry: vive(f, 10, 0.8) + (1 - k) * -100, rx: vive(f, 2, 1.1), rz: -2 + vive(f, 1.5, 0.9), src: graba('enfoque', t), dedo: dedo(T, t), color: '#0E3346' }]} />
        {f >= a && f < ll && MIN.map((m, i) => { const u = entra(f, a + i * 12); return f < a + i * 12 ? null : <En key={m} x={[120, 965, 110, 975, 125, 955][i]!} y={[620, 720, 900, 1010, 1190, 1290][i]! + vive(f, 9, 1.4, i)} s={u * (1 - va(f, ll - 14, ll - 4))} r={(i % 2 ? 7 : -7) + vive(f, 3, 1, i)}><div style={{ width: 164, height: 164, borderRadius: 999, background: n === i ? C.verde : C.blanco, color: n === i ? C.blanco : C.cieloTinta, display: 'grid', placeItems: 'center', fontSize: 84, fontWeight: 900, boxShadow: '0 28px 50px rgb(14 51 70 / .3)' }}>{m}</div></En>; })}
      </Cubre>
    </Abre>
  );
};

export const Salas = () => {
  const f = useCurrentFrame(), arma = P('salas', 3), dos = P('salas', 6), amigos = P('salas', 9), gratis = P('salas', 13), k = entra(f, 3, { d: 15, s: 100 }), t = interpolate(f, [0, arma, amigos + 30, largo('salas') + 16], [0, 0.15, 1.9, 3.24], lim);
  const ellos = [['sky', 205, 945, arma], ['lilac', 890, 1010, P('salas', 5)], ['rose', 205, 1455, amigos]] as const;
  return (
    <Abre x={540} y={1050}>
      <Cubre color={C.lila}>
        {[0, 1, 2].map((i) => <En key={i} x={540} y={1000} s={0.6 + (((f + i * 40) % 120) / 120) * 1.4} o={1 - ((f + i * 40) % 120) / 120}><div style={{ width: 1000, height: 1000, borderRadius: 999, border: '16px solid #C3B3E6' }} /></En>)}
        {f < arma - 4 ? <Titular y={170} t={160} color={C.lilaTinta} partes={[['¿Solo', P('salas', 0)], ['te', P('salas', 1)], ['distraes?', P('salas', 2), C.coral, C.blanco]]} /> : f < amigos - 4
          ? <Titular y={170} t={160} color={C.lilaTinta} partes={[['Salas', arma], ['de', dos], ['2 a 6', dos + 6, C.lilaTinta, C.miel]]} />
          : <Titular y={170} t={160} color={C.lilaTinta} partes={[['Unirse', amigos], ['es', P('salas', 11)], ['gratis', gratis, C.verde, C.blanco]]} />}
        <Telefonos poses={[{ x: 545, y: 1070 + (1 - k) * 1300, s: 0.85, ry: vive(f, 9, 0.8) + (1 - k) * 160, rx: vive(f, 2, 1), rz: 3 + vive(f, 1.4, 0.7), src: graba('sala', t), color: '#4A3A86' }]} />
        <svg width="1080" height="1920" style={{ position: 'absolute', inset: 0 }}>{f > amigos && [['M210 890C420 1010 640 870 890 1000', 0], ['M890 1000C760 1260 420 1220 210 1440', 10]].map(([d, i]) => <path key={i} d={d as string} fill="none" stroke={C.miel} strokeWidth="14" strokeLinecap="round" strokeDasharray="26 30" strokeDashoffset={-f * 3} opacity={va(f, amigos + (i as number), amigos + 14 + (i as number)) * 0.95} />)}</svg>
        {ellos.map(([c, x, piso, a], i) => { const u = va(f, a - 6, a + 20), s = entra(f, a - 6, { d: 10, s: 130 }); return f < a - 6 ? null : <Brote key={c} de={c} t={a - 6} bucle x={540 + (x - 540) * u} piso={800 + (piso - 800) * u - Math.sin(u * Math.PI) * 220} w={440} s={0.2 + 0.8 * s} r={(1 - u) * (i % 2 ? 30 : -30)} sombra={u} />; })}
        {f >= dos && <En x={850} y={1245} s={entra(f, dos + 8)} r={5 + vive(f, 1.5, 1.2)}><Ficha fondo={C.lilaTinta} t={50}>Crear: con Plus</Ficha></En>}
        {f >= gratis - 4 && <En x={800} y={1370} s={entra(f, gratis - 4, { d: 8 })} r={-4 + vive(f, 1.5, 1.2)}><Ficha fondo={C.verde} t={56}>Unirse: gratis</Ficha></En>}
      </Cubre>
    </Abre>
  );
};

export const Crecer = () => {
  const f = useCurrentFrame(), a = [P('crecer', 0), P('crecer', 3), P('crecer', 7)] as const, flor = P('crecer', 10), jar = P('crecer', 15), q = f >= a[2] - 4 ? 2 : f >= a[1] - 4 ? 1 : 0, u = va(f, flor - 6, flor + 22);
  const src = ['app/crecer.png', 'app/rutinas.png', 'app/semana.png'], W = [C.hondo, '#7A4A12', '#0E3346'];
  return (
    <Abre x={540} y={1200}>
      <Cubre color={C.menta}>
        {f < flor - 4 && <Titular key={q} y={170} t={150} color={C.mentaTinta} partes={q === 0 ? [['Varias', a[0]], ['metas', P('crecer', 2), C.verde, C.blanco]] : q === 1 ? [['Rutinas', P('crecer', 4)], ['guiadas', P('crecer', 5), C.miel, C.mielTinta]] : [['Tu', a[2] - 3], ['semana', a[2] + 4, C.cieloTinta, C.cielo], ['armada', a[2] + 12]]} />}
        {f >= flor - 4 && <Titular y={170} t={150} color={C.mentaTinta} partes={[['Cada', flor], ['meta,', P('crecer', 11)], ['una', P('crecer', 14)], ['flor', jar, C.flor, C.mielTinta]]} />}
        <Telefonos poses={src.map((s, i) => { const k = entra(f, a[i]! - 8, { d: 13, s: 110 }), d = i - (u > 0 ? 1 - 0 : q); return { src: s, color: W[i], x: 540 + (u > 0 ? (i - 1) * 290 * u + (i - q) * 250 * (1 - u) : d * 250) + (1 - k) * 900, y: 1070 + Math.abs(d) * 50 + vive(f, 8, 1, i) - u * 40, s: (0.86 - Math.abs(d) * 0.12) * (1 - u * 0.24), ry: d * -24 + vive(f, 4, 0.9, i) + (1 - k) * 80, rz: d * 4 * (1 + u) + vive(f, 1, 0.8, i) }; }).sort((m, n) => Math.abs(n.x - 540) - Math.abs(m.x - 540)).map((p, i) => ({ ...p }))} />
        {/* El jardín crece por delante del teléfono */}
        {f >= flor && Array.from({ length: 9 }, (_, i) => { const t0 = flor + 20 + i * 7, h = entra(f, t0, { d: 10, s: 90 }), x = 60 + i * 120, alto = 250 + ((i * 83) % 230); return f < t0 ? null : (
          <div key={i} style={{ position: 'absolute', left: x - 90, bottom: 250, width: 180, height: alto, transformOrigin: '50% 100%', transform: `scaleY(${h}) rotate(${vive(f, 3.5, 1.3, i)}deg)` }}>
            <div style={{ position: 'absolute', left: 82, top: 60, bottom: -40, width: 17, borderRadius: 9, background: C.hoja }} />
            <div style={{ position: 'absolute', left: 94, top: alto * 0.52 }}><Hoja t={88} /></div><div style={{ position: 'absolute', left: 0, top: alto * 0.66, transform: 'scaleX(-1)' }}><Hoja t={88} /></div>
            <div style={{ position: 'absolute', left: 16, top: -10, transform: `rotate(${f * 0.5 + i * 30}deg)` }}><Flor t={150} c={[C.flor, C.coral, '#A893DC', '#E48BA6'][i % 4]} /></div>
          </div>); })}
        {f >= flor && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 300 * va(f, flor, flor + 24), background: '#8CC79F', borderRadius: '50% 50% 0 0 / 70px 70px 0 0' }} />}
        {f >= jar - 20 && <Brote de="salto" t={jar - 20} x={540} piso={1480} w={430} s={entra(f, jar - 20)} />}
        <Chispas x={540} y={1100} t={jar} n={14} />
      </Cubre>
    </Abre>
  );
};

const AZAR = (i: number) => { const x = Math.sin(i * 91.7) * 43758.5; return x - Math.floor(x); };
const TONO = ['#DDE9E2', '#9DCAB3', '#73AD91', '#478E6E', '#196B4B', '#04462F'];
export const Progreso = () => {
  const f = useCurrentFrame(), an = P('progreso', 2), cu = P('progreso', 4), anio = P('progreso', 7), t = interpolate(f, [0, cu - 6, cu + 50], [0, 0.72, 2.2], lim), k = entra(f, 2, { d: 15, s: 120 }), lleno = va(f, anio - 6, anio + 30);
  return (
    <Abre x={540} y={900}>
      <Cubre color="#F2F7F5">
        {f < anio - 4 && <Titular y={190} t={150} color={C.tinta} partes={f < cu - 6 ? [['Tu', P('progreso', 1)], ['ánimo', an, C.miel, C.mielTinta]] : [['Tu', P('progreso', 3)], ['cumplimiento', cu, C.verde, C.blanco]]} />}
        <Telefonos poses={[{ y: 1085 + (1 - k) * 1300, s: 0.85 + lleno * 0.3, ry: -8 + vive(f, 7, 0.9) + (1 - k) * 90, rz: -2, src: graba('progreso', t) }]} />
        {/* Ánimo contra cumplimiento */}
        {f < anio + 6 && [['Ánimo', C.flor, an], ['Cumplimiento', C.verde, cu]].map(([x, c, a], i) => f < (a as number) ? null : <En key={x as string} x={i ? 800 : 270} y={i ? 1230 : 760} s={entra(f, a as number)} r={i ? 4 : -4}>
          <div style={{ width: 430, background: C.blanco, borderRadius: 42, padding: '26px 30px', boxShadow: '0 36px 64px rgb(10 50 30 / .24)' }}><div style={{ fontSize: 46, fontWeight: 800 }}>{x}</div>
            <svg width="370" height="150" viewBox="0 0 370 150"><path d={i ? 'M8 128L62 92 118 106 172 58 228 74 282 34 362 14' : 'M8 104L62 124 118 70 172 86 228 40 282 58 362 20'} fill="none" stroke={c as string} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="520" strokeDashoffset={520 * (1 - va(f, (a as number) + 3, (a as number) + 34))} /></svg></div></En>)}
        {/* El año se sale de la pantalla; el título tiene su propio espacio arriba */}
        {f >= anio - 6 && <div style={{ position: 'absolute', inset: -40, background: '#F2F7F5', opacity: va(f, anio - 6, anio + 6) }} />}
        {f >= anio - 6 && <div style={{ position: 'absolute', left: 0, right: 0, top: 590 + (1 - lleno) * 420, bottom: 0, transform: `scale(${0.62 + 0.38 * lleno})`, transformOrigin: '50% 30%' }}>
          {Array.from({ length: 14 * 17 }, (_, i) => { const x = i % 14, y = Math.floor(i / 14), d = anio - 16 + Math.hypot(x - 6.5, y - 7.5) * 3.2, s = entra(f, d, { d: 10, s: 220 }), ola = Math.sin(f / 9 - (x + y) * 0.45) * 0.5 + 0.5; return <div key={i} style={{ position: 'absolute', left: 14 + x * 76, top: 14 + y * 76, width: 66, height: 66, borderRadius: 18, background: TONO[Math.min(5, Math.floor(AZAR(i) * 4.5 + ola * 1.5))], transform: `scale(${f < d ? 0 : s})`, boxShadow: '0 8px 14px rgb(4 50 30 / .18)' }} />; })}
        </div>}
        {f >= anio - 4 && <Titular y={170} t={180} color={C.tinta} partes={[['Tu año', anio - 4], ['en colores', anio + 6, C.miel, C.mielTinta]]} />}
      </Cubre>
    </Abre>
  );
};

// arco simétrico: de abajo a arriba crece. Corona, alas y trofeo ya los lleva puestos
const PREMIOS = [['lantern', 125, 1075, 260], ['moon', 180, 835, 295], ['headband', 345, 640, 335], ['laurel', 735, 640, 335], ['mask', 900, 835, 295], ['telescope', 955, 1075, 260]] as const;
export const Estricto = () => {
  const f = useCurrentFrame(), modo = P('estricto', 3), d = [P('estricto', 5), P('estricto', 6), P('estricto', 7), P('estricto', 9)], cumple = P('estricto', 10) + 20, pct = P('estricto', 13), y = P('estricto', 18), pre = P('estricto', 23), i = d.findLastIndex((x) => f >= x - 3), g = d.reduce((s, x) => s + golpe(f, x - 2, 26), 0) + golpe(f, pre, 40), color = va(f, pre - 2, pre + 18);
  const r = 330, L = 2 * Math.PI * r, av = va(f, cumple + 6, cumple + 42, 0, 0.85, Easing.out(Easing.cubic));
  return (
    <Abre x={540} y={960}>
      <Cubre color={C.blanco} style={{ color: '#000' }}>
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${g}px,${-g * 0.5}px)` }}>
          {f < modo - 4 && <Titular y={690} t={230} color="#000" partes={[['¿Mano', P('estricto', 1)], ['dura?', P('estricto', 2), '#000', '#fff']]} />}
          {f >= modo - 4 && f < d[0]! - 3 && <div style={{ position: 'absolute', inset: 0, background: '#000' }}><Titular y={660} t={235} color="#fff" partes={[['Modo', modo], ['Estricto', P('estricto', 4), '#fff', '#000']]} /></div>}
          {f >= d[0]! - 3 && f < cumple && <div style={{ position: 'absolute', inset: 0, background: i % 2 ? '#000' : '#fff', color: i % 2 ? '#fff' : '#000' }}>
            <En x={540} y={820} s={1.7 - 0.7 * va(f, d[i]! - 3, d[i]! + 4) + (f - d[i]!) * 0.0016}><div style={{ fontSize: 780, fontWeight: 900, letterSpacing: -50, lineHeight: 0.8 }}>{[7, 30, 60, 90][i]}</div></En>
            <En x={540} y={1260}><div style={{ fontSize: 150, fontWeight: 900 }}>días</div></En>
            <div style={{ position: 'absolute', top: 260, left: 150, right: 150, display: 'flex', gap: 20 }}>{[7, 30, 60, 90].map((n, j) => <div key={n} style={{ flex: 1, height: 26, borderRadius: 20, background: 'currentColor', opacity: j <= i ? 1 : 0.2 }} />)}</div>
          </div>}
          {f >= cumple && f < pre && <>
            <Titular y={180} t={150} color="#000" partes={[['Cumple', cumple + 6], ['el mínimo', pct - 8, '#000', '#fff']]} sale={y - 8} />
            {f < y + 10 && <En x={540} y={900} s={entra(f, cumple + 4, { d: 12 }) * (1 - va(f, y - 6, y + 8))}>
              <div style={{ position: 'relative', width: 760, height: 760 }}><svg width="760" height="760" style={{ transform: 'rotate(-90deg)' }}><circle cx="380" cy="380" r={r} fill="none" stroke="#E4E4E4" strokeWidth="74" /><circle cx="380" cy="380" r={r} fill="none" stroke="#000" strokeWidth="74" strokeDasharray={`${L * av} ${L}`} /></svg><div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 240, fontWeight: 900, letterSpacing: -10 }}>{Math.round(av * 100)}&thinsp;%</div></div></En>}
            {f >= y && <Titular y={220} t={140} color="#000" partes={[['Reto', y], ['cumplido', y + 9, '#000', '#fff']]} />}
            {f >= y - 10 && <Telefonos poses={[{ y: 1060 + (1 - entra(f, y - 10, { d: 14 })) * 1400, s: 0.88 + golpe(f, pre - 10, 0.01), ry: vive(f, 6, 1.4) + (1 - va(f, y - 10, y + 20)) * 120, rz: Math.sin(f * 1.7) * 2.2 * va(f, y + 16, pre), src: graba('premio', 0.1 + Math.max(0, f - y) / 90), color: '#111111' }]} />}
          </>}
          {f >= pre - 2 && <>
            <div style={{ position: 'absolute', inset: 0, background: C.miel, clipPath: `circle(${color * 2250}px at 540px 1000px)` }}>
              {Array.from({ length: 16 }, (_, j) => <div key={j} style={{ position: 'absolute', left: 540, top: 1000, width: 2200, height: 190, background: '#F7C688', transformOrigin: '0 50%', transform: `translateY(-95px) rotate(${j * 22.5 + f * 0.35}deg)`, clipPath: 'polygon(0 50%,100% 0,100% 100%)' }} />)}
            </div>
            <Telefonos poses={[{ y: 1060 + va(f, pre, pre + 22) * 1650, rz: -3 - 14 * va(f, pre, pre + 22), s: 0.88 - 0.06 * color, ry: vive(f, 6, 1), src: graba('premio', 0.6 + (f - y) / 60), color: '#111111' }]} />
            <Chispas x={540} y={1060} t={pre} n={28} fuerza={900} />
            <Brote de="campeon" t={pre} x={540} piso={1650} w={820} s={0.3 + 0.7 * entra(f, pre, { d: 10 })} />
            {PREMIOS.map(([id, px, py, w], j) => { const t0 = pre + Math.round(j * 4.8), u = entra(f, t0, { d: 11, s: 140 }); return f < t0 ? null : <Premio key={id} id={id} fase={j * 7} x={540 + (px - 540) * u} y={1200 + (py - 1200) * u + vive(f, 10, 1.2, Math.abs(j - 2.5))} w={w * 1.1} s={0.2 + 0.8 * u} r={(1 - u) * 140 * (j < 3 ? -1 : 1) + (j < 3 ? -1 : 1) * vive(f, 3, 1)} />; })}
            <Titular y={170} t={160} color={C.mielTinta} partes={[['¡Los', pre], ['premios!', pre + 5, C.mielTinta, C.miel]]} />
          </>}
        </div>
      </Cubre>
    </Abre>
  );
};
