/** Lado más largo de la foto guardada: nítida en pantalla y ligera en la copia de seguridad. */
const SIDE = 1100;

/** Achica la foto elegida. Al dibujarla de nuevo pierde lo que el teléfono le anota, como el lugar donde se tomó. */
export async function shrinkPhoto(file: Blob, most = SIDE): Promise<string> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, most / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('Sin lienzo');
  pen.fillStyle = '#fff'; // lo transparente saldría negro
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}
