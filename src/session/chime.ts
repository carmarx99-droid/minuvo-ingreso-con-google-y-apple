/** Una vuelta de la alarma, en segundos. */
export const LOOP = 1.9;
/** Dos notas que se alternan, como un timbre de madera: [cuándo, frecuencia, fuerza]. */
const NOTES = [[0, 988, 1], [0.19, 1319, 0.92], [0.38, 988, 1], [0.57, 1319, 0.92]] as const;

/** La alarma se calcula aquí, sin archivo: cuatro golpes suaves y un respiro, lista para repetirse sin un clic al empalmar. */
export function chime(rate: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(Math.round(rate * LOOP));
  for (const [at, hz, force] of NOTES) {
    for (let i = Math.round(at * rate); i < out.length; i++) {
      const t = i / rate - at;
      const attack = Math.min(1, t / 0.006);
      const w = 2 * Math.PI * hz * t;
      // El segundo parcial es corto: da el golpe. Una nota sola suena a pitido.
      out[i]! += 0.46 * force * attack * (Math.sin(w) * Math.exp(-t / 0.17) + 0.32 * Math.sin(2 * w) * Math.exp(-t / 0.09) + 0.2 * Math.sin(3.9 * w) * Math.exp(-t / 0.03));
    }
  }
  return out;
}
