import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import type { UUID } from '../../domain/index.ts';

/** El código de un hábito. Es siempre el mismo: sirve para el próximo reto sin imprimir otro. */
export const codeOf = (habit: UUID): string => `reto:${habit}`;

/** El código para imprimir, con el nombre del hábito debajo. Las dos piezas se bajan solo al usarlas. */
export async function makeCode(title: string, habit: UUID): Promise<File> {
  const { encode } = await import('uqr');
  const { data, size } = encode(codeOf(habit), { ecc: 'M', border: 0 });
  const W = 1080, EDGE = 140, dot = Math.floor((W - EDGE * 2) / size), side = dot * size, left = (W - side) / 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = 1350;
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('Sin lienzo');
  pen.fillStyle = '#FFFFFF';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#000000';
  data.forEach((row, y) => row.forEach((on, x) => { if (on) pen.fillRect(left + x * dot, EDGE + y * dot, dot, dot); }));
  pen.textAlign = 'center';
  const text = (s: string, y: number, font: string) => { pen.font = `${font} system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`; pen.fillText(s, W / 2, y, W - EDGE); };
  text(title, EDGE + side + 130, '700 64px');
  text(estricto.proof.paste, EDGE + side + 210, '400 38px');
  const blob = await new Promise<Blob | null>((done) => { canvas.toBlob(done, 'image/png'); });
  if (!blob) throw new Error(es.error.write);
  return new File([blob], 'codigo.png', { type: 'image/png' });
}

/** Lo que dice el código de una foto; null si no se ve ninguno. Todo pasa en el teléfono. */
export async function readCode(photo: Blob): Promise<string | null> {
  const [{ default: read }, picture] = await Promise.all([import('jsqr'), createImageBitmap(photo)]);
  try {
    for (const side of [900, 1600, 500]) { // de cerca, de lejos y movida
      const scale = Math.min(1, side / Math.max(picture.width, picture.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(picture.width * scale));
      canvas.height = Math.max(1, Math.round(picture.height * scale));
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      if (!pen) return null;
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
      const found = read(data, canvas.width, canvas.height);
      if (found) return found.data;
    }
    return null;
  } finally {
    picture.close();
  }
}
