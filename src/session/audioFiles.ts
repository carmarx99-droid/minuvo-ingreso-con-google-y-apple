import type { Sound } from '../domain/index.ts';

export type AudioName = Exclude<Sound, 'silence'> | 'bell';

const ready = new Map<AudioName, string>();
/** La dirección local de un sonido ya traído, o undefined. No espera: Safari solo deja sonar en respuesta directa al toque. */
export const audioUrl = (name: AudioName): string | undefined => ready.get(name);

/**
 * Trae el archivo completo y lo entrega como Blob. Safari pide el audio por partes y rechaza
 * la copia sin conexión si se le da la dirección normal; con un Blob no pasa por ahí.
 */
export async function loadAudio(name: AudioName): Promise<string> {
  const known = ready.get(name);
  if (known) return known;
  const res = await fetch(`./audio/${name}.m4a`);
  if (!res.ok) throw new Error(`audio ${name}: ${res.status}`);
  const url = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'audio/mp4' }));
  ready.set(name, url);
  return url;
}
