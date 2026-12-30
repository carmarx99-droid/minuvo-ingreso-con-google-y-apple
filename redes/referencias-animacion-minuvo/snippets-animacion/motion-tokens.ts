/**
 * Tiempos, curvas y resortes de los videos. Todo va en SEGUNDOS, no en cuadros:
 * así el mismo movimiento sale igual a 30 o a 60 cuadros por segundo.
 * No depende de nada: sirve en Remotion, en React y en el motor 3D de `redes/museo`.
 */
export const VIDEO = { ancho: 1080, alto: 1920, fps: 60 } as const;
/** Donde cabe el texto sin que lo tapen los botones de Instagram y TikTok. Desde y=840, a la derecha solo hasta x=780. */
export const ZONA_TEXTO = { x: 120, y: 269, x2: 960, y2: 1248, corteY: 840, corteX2: 780 } as const;

/** Segundos. */
export const T = {
  toque: .10, micro: .16, corto: .24, normal: .40, largo: .60, camara: .90, respiro: 2.4,
  /** Entre un elemento y el siguiente de una lista. */
  escalon: .06,
  /** Los ojos miran antes de que el cuerpo se mueva. */
  mirada: .12, anticipa: .18,
  /** Cuánto tarde llegan las hojas y los accesorios frente al cuerpo. */
  hojas: .07, accesorio: .11,
  /** Pausa de golpe: 3 a 6 cuadros a 60. */
  pausaCorta: .05, pausaLarga: .10,
} as const;

/** Para CSS o para `Easing.bezier(...CURVA.x)` de Remotion. */
export const CURVA = {
  entra: [.22, 1, .36, 1], sale: [.55, 0, 1, .45], mueve: [.77, 0, .175, 1], latigo: [.9, 0, .1, 1], hoja: [.32, .72, 0, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export const lim = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
/** De 0 a 1 mientras `t` va de `a` a `b`. */
export const tramo = (t: number, a: number, b: number) => lim((t - a) / Math.max(b - a, 1e-6));
export const sale = (x: number) => 1 - (1 - lim(x)) ** 4;
export const idaVuelta = (x: number) => { const k = lim(x); return k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; };
export const suave = (x: number) => { const k = lim(x); return k * k * (3 - 2 * k); };

/** `frecuencia`: vueltas por segundo. `freno`: 1 no se pasa; más bajo, más juguetón. */
export interface Resorte { frecuencia: number; freno: number }
export const RESORTE = {
  /** Letras y tarjetas: casi no se pasa (cerca de 1 %). */
  firme: { frecuencia: 2.4, freno: .82 },
  /** Botones, pila, fichas que llegan (cerca de 10 %). */
  vivo: { frecuencia: 2.8, freno: .60 },
  /** Cuerpo de Brote al caer (cerca de 23 %). */
  gelatina: { frecuencia: 3.0, freno: .42 },
  /** Hojas: tardan en calmarse. */
  hoja: { frecuencia: 2.1, freno: .28 },
} as const satisfies Record<string, Resorte>;
/** Resorte exacto: en t=0 vale 0 y se asienta en 1. Se puede pedir cualquier instante, en cualquier orden. */
export function resorte(t: number, { frecuencia, freno }: Resorte = RESORTE.vivo): number {
  if (t <= 0) return 0;
  const w = 2 * Math.PI * frecuencia, z = Math.min(freno, .999), d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + (z * w / d) * Math.sin(d * t));
}

/** Altura (de 1 a 0) de algo que cae y rebota. Cada rebote dura y sube menos: `pique` es cuánta velocidad conserva. */
export function rebote(t: number, caida = .42, pique = .45, veces = 3): number {
  if (t <= 0) return 1;
  if (t < caida) return 1 - (t / caida) ** 2;
  let desde = caida, vel = pique;
  for (let i = 0; i < veces; i++, vel *= pique) {
    const dura = 2 * caida * vel;
    if (t < desde + dura) { const k = (t - desde) / dura; return 4 * vel * vel * k * (1 - k); }
    desde += dura;
  }
  return 0;
}
/** Aplasta y estira sin cambiar el volumen: lo que baja de alto lo gana de ancho. `k` negativo aplasta. */
export const aplasta = (k: number): readonly [x: number, y: number] => [1 / Math.sqrt(Math.max(.2, 1 + k)), 1 + k];
/** Golpe al tocar el piso: se aplasta y se recupera con temblor. `t` cuenta desde el golpe. */
export const golpe = (t: number, fuerza = .22) => t < 0 ? 0 : -fuerza * Math.exp(-7 * t) * Math.cos(2 * Math.PI * 3.2 * t);

/** Un tramo de tiempo: cuánto dura en el video y a qué velocidad corre la acción. 1 normal, .3 lenta, 0 congelada, 2.5 látigo. */
export interface Marcha { dura: number; vel: number }
/**
 * Rampa de velocidad. Convierte el segundo del video en el segundo de la acción.
 * Entre dos velocidades pasa en `cambio` segundos, sin tirón; una pausa (vel 0) entra y sale en seco.
 */
export function rampa(marchas: readonly Marcha[], cambio = .16): (t: number) => number {
  const paso = 1 / 480, total = marchas.reduce((a, m) => a + m.dura, 0), tabla: number[] = [0];
  const vel = (t: number) => {
    let desde = 0;
    for (let i = 0; i < marchas.length; i++) {
      const m = marchas[i]!, sig = marchas[i + 1], fin = desde + m.dura;
      if (t < fin || !sig) {
        const seco = !sig || m.vel === 0 || sig.vel === 0, c = Math.min(cambio, m.dura);
        return seco || t < fin - c ? m.vel : mezcla(m.vel, sig.vel, suave((t - fin + c) / c));
      }
      desde = fin;
    }
    return 1;
  };
  for (let t = 0; t < total; t += paso) tabla.push(tabla[tabla.length - 1]! + vel(t + paso / 2) * paso);
  return (t) => {
    if (t <= 0) return 0;
    const i = t / paso, n = Math.floor(i);
    if (n >= tabla.length - 1) return tabla[tabla.length - 1]! + (t - (tabla.length - 1) * paso) * (marchas[marchas.length - 1]?.vel ?? 1);
    return mezcla(tabla[n]!, tabla[n + 1]!, i - n);
  };
}
/** El salto de la pantalla: normal, látigo, cámara lenta al romper el vidrio, congelado y vuelve. Dura 3,2 s. */
export const SALTO_DE_PANTALLA: readonly Marcha[] = [
  { dura: .7, vel: 1 }, { dura: .3, vel: 2.4 }, { dura: 1.1, vel: .3 }, { dura: T.pausaLarga, vel: 0 }, { dura: 1, vel: 1.15 },
];

/** Azar que siempre da lo mismo: el video sale igual cada vez que se hace. */
export const azar = (semilla: number) => () => {
  semilla = (semilla + 0x6D2B79F5) | 0;
  let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
