/**
 * Escenas base en Remotion: la pila que acomoda el día, las tareas que cambian de día, y el salto de la pantalla al mundo.
 * Muestran lo que la app hace de verdad: al bajar la pila, las tareas de una sola vez pasan a otro día; al subirla, vuelven.
 * Los textos son de ejemplo, nunca de una persona real.
 */
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { BroteRig } from './brote-rig-2d';
import { aplasta, golpe, lim, mezcla, rampa, RESORTE, resorte, sale, SALTO_DE_PANTALLA, suave, T, tramo } from './motion-tokens';

/** Segundo actual del video, sin importar los cuadros por segundo. */
export const useSegundo = () => { const c = useCurrentFrame(), { fps } = useVideoConfig(); return c / fps; };

const LETRA = "Gabarito, 'Segoe UI', sans-serif";
const PAPEL = { noche: '#0D1512', hueso: '#F4F7F5', tinta: '#12211B', menta: '#C4E9CB', miel: '#FFD9A6', cielo: '#CBE6F4', bosque: '#17694A' } as const;
/** Los tres colores de la pila en la app. */
const NIVEL = [{ hasta: .34, color: '#C0703C', nombre: 'Baja' }, { hasta: .67, color: '#A87814', nombre: 'Media' }, { hasta: 1.01, color: '#2F855A', nombre: 'Alta' }] as const;

/** `nivel` de 0 a 1. El color cambia de golpe al cruzar, como en la app, y la pila da un latido. `desdeCruce`: segundos desde ese cruce. */
export function PilaDeEnergia({ nivel, desdeCruce = 9, ancho = 820 }: { nivel: number; desdeCruce?: number; ancho?: number }) {
  const k = lim(nivel), n = NIVEL.find((x) => k < x.hasta) ?? NIVEL[2], [x, y] = aplasta(golpe(desdeCruce, .07));
  return (
    <div style={{ width: ancho, transform: `scale(${x}, ${y})`, position: 'relative' }}>
      <div style={{ height: 156, borderRadius: 52, border: `8px solid ${PAPEL.tinta}`, background: '#fff', padding: 12, boxSizing: 'border-box' }}>
        <div style={{ height: '100%', width: `${mezcla(20, 100, k)}%`, borderRadius: 34, background: n.color, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 26, boxSizing: 'border-box' }}>
          <div style={{ width: 11, height: 56, borderRadius: 6, background: '#fff' }} />
        </div>
      </div>
      <div style={{ position: 'absolute', right: -24, top: 50, width: 18, height: 56, borderRadius: '0 14px 14px 0', background: PAPEL.tinta }} />
      <div style={{ font: `800 54px ${LETRA}`, color: PAPEL.tinta, marginTop: 20 }}>{n.nombre}</div>
    </div>
  );
}

const ficha: CSSProperties = { font: `600 42px ${LETRA}`, color: PAPEL.tinta, padding: '26px 34px', borderRadius: 32, position: 'absolute', width: 380, boxSizing: 'border-box' };
/** `pasa`: segundos desde que se bajó la pila (negativo: todavía no). La primera se queda en hoy; las demás se van, una tras otra. */
export function TareasQueCambianDeDia({ tareas, pasa }: { tareas: readonly string[]; pasa: number }) {
  return (
    <div style={{ position: 'relative', width: 840, height: 130 + tareas.length * 116 }}>
      {['Hoy', 'Otro día'].map((x, i) => <div key={x} style={{ position: 'absolute', left: i * 440, font: `800 52px ${LETRA}`, color: PAPEL.tinta }}>{x}</div>)}
      {tareas.map((texto, i) => {
        const t = pasa - i * T.escalon * 1.6, k = i ? resorte(t, RESORTE.vivo) : 0, vuela = i ? Math.sin(Math.PI * tramo(t, 0, .34)) : 0;
        return (
          <div key={texto} style={{ ...ficha, left: k * 440, top: 92 + mezcla(i, i - 1, k) * 116, background: k > .5 ? PAPEL.miel : PAPEL.menta,
            transform: `translateY(${-vuela * 36}px) rotate(${vuela * 5}deg)`, boxShadow: `0 ${8 + vuela * 34}px ${18 + vuela * 40}px rgb(12 42 32 / ${.12 + vuela * .12})` }}>{texto}</div>
        );
      })}
    </div>
  );
}

/** Una placa con grosor que se despega de la pantalla. `z` en píxeles hacia la cámara; lo que no está en foco se desenfoca. */
export function Placa({ z, foco = z, x = 0, y = 0, giro = 0, children }: { z: number; foco?: number; x?: number; y?: number; giro?: number; children: ReactNode }) {
  const grosor = Array.from({ length: 6 }, (_, i) => `0 ${i + 1}px 0 #D5DED9`).join(',');
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `translate(-50%, -50%) translate3d(${x}px, ${y}px, ${z}px) rotateY(${giro}deg)`,
      filter: `blur(${Math.min(12, Math.abs(z - foco) * .028)}px)`, background: '#fff', borderRadius: 44, padding: 34, boxShadow: `${grosor}, 0 ${20 + z * .16}px ${40 + z * .3}px rgb(6 20 15 / .34)` }}>{children}</div>
  );
}

/** El celular vacío, de perfil suave. Adentro va la grabación de la app real. */
function Celular({ children }: { children?: ReactNode }) {
  return (
    <div style={{ position: 'absolute', left: '50%', top: '50%', width: 640, height: 1330, transform: 'translate(-50%, -50%)', transformStyle: 'preserve-3d', borderRadius: 104, background: 'linear-gradient(120deg, #A9AEB1, #5C6265 38%, #C9CDCF 60%, #6D7376)', boxShadow: '0 60px 120px rgb(0 0 0 / .5)' }}>
      <div style={{ position: 'absolute', inset: 16, borderRadius: 90, overflow: 'hidden', background: PAPEL.hueso }}>{children}</div>
    </div>
  );
}

/**
 * Salto de pantalla, 3,2 s. Brote mira hacia afuera, se encoge, y sale del vidrio en cámara lenta.
 * `pantalla` es la grabación de la app (un `<OffthreadVideo>` o una imagen), con datos de ejemplo.
 */
export function SaltoDePantalla({ pantalla }: { pantalla?: ReactNode }) {
  const real = useSegundo(), t = rampa(SALTO_DE_PANTALLA)(real);
  const agacha = suave(tramo(t, .45, .45 + T.anticipa)), aire = tramo(t, .7, 2.1), llega = t - 2.1;
  const fuera = sale(aire), arco = Math.sin(Math.PI * aire), z = 30 + fuera * 820, zPila = 40 + fuera * 230;
  const estira = aire > 0 && aire < 1 ? .2 * Math.sin(Math.PI * Math.min(1, aire * 2)) : golpe(llega, .24);
  const [ex, ey] = aplasta(aire > 0 ? estira : -.2 * agacha), giro = mezcla(-16, 10, suave(tramo(t, .4, 2.6)));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 36%, #24513F, ${PAPEL.noche} 72%)`, perspective: 1500 }}>
      <AbsoluteFill style={{ transformStyle: 'preserve-3d', transform: `rotateY(${giro}deg) scale(${mezcla(1.02, .84, suave(tramo(t, .5, 1.6)))})` }}>
        <Celular>{pantalla}</Celular>
        {/* Primero manda Brote; cuando cae, el foco pasa a la pila. */}
        <Placa z={zPila} foco={mezcla(z, zPila, suave(tramo(t, 2, 2.45)))} x={-110} y={-430} giro={8}><PilaDeEnergia nivel={mezcla(.15, .9, sale(tramo(t, 1.1, 2)))} ancho={420} /></Placa>
        <div style={{ position: 'absolute', left: '50%', top: '56%', transform: `translate(-50%, -50%) translate3d(${-Math.tan(giro * Math.PI / 180) * z}px, ${-arco * 380 + fuera * 130}px, ${z}px)` }}>
          <BroteRig ancho={430} emocion={aire > 0 && aire < 1 ? 'sorpresa' : llega > 0 ? 'orgullo' : 'curioso'} mirada={[suave(tramo(t, .15, .15 + T.mirada)) * .8, -.2]}
            escala={[ex, ey]} inclina={arco * -7} caidaHojas={aire > 0 && aire < 1 ? mezcla(.7, -.4, aire) : 0} balanceoHojas={llega > T.hojas ? 20 * (1 - resorte(llega - T.hojas, RESORTE.hoja)) : 0} apoyo={aire > 0 ? tramo(aire, .9, 1) : 1} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

/** Escena de la pila, 4 s: baja, el día se acomoda, y Brote acompaña sin ponerse triste por la persona. */
export function LaPilaAcomodaElDia({ tareas = ['Pagar la luz', 'Lavar ropa', 'Comprar café'] }: { tareas?: readonly string[] }) {
  const t = useSegundo(), nivel = mezcla(.9, .12, suave(tramo(t, .5, 1.2))), cruce = 1.02;
  return (
    <AbsoluteFill style={{ background: PAPEL.miel, padding: '290px 120px' }}>
      <PilaDeEnergia nivel={nivel} desdeCruce={t - cruce} />
      <div style={{ height: 70 }} />
      <TareasQueCambianDeDia tareas={tareas} pasa={t - cruce - .1} />
      <div style={{ position: 'absolute', left: 110, bottom: 330 }}>
        <BroteRig ancho={440} emocion={t < cruce ? 'calma' : t < 2.6 ? 'sinEnergia' : 'feliz'} mirada={[.5, t < cruce ? -1 : -.5]} escala={aplasta(golpe(t - 2.6, .1))} />
      </div>
    </AbsoluteFill>
  );
}
