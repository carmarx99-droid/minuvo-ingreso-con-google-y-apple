import { STORE } from '../config/store.ts';
import { inApp } from '../native/index.ts';

/**
 * En iPhone abre el menú de compartir, donde está «Guardar en Archivos»; en los demás, descarga.
 * Se llama directo desde el toque: Safari no deja compartir después de esperar.
 * Devuelve falso si la persona canceló.
 */
export async function saveFile(name: string, text: string, type = 'application/json'): Promise<boolean> {
  const file = new File([text], name, { type });
  if (STORE) return (await inApp((phone) => phone.shareFile(file))) === true;
  if ('standalone' in navigator && navigator.canShare?.({ files: [file] })) { // solo iPhone y iPad tienen esa propiedad
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
    }
  }
  download(file);
  return true;
}
/** Una imagen para presumir: con el menú de compartir del teléfono, donde salen sus redes. Donde no hay, se descarga. */
export async function shareFile(file: File): Promise<'shared' | 'saved' | 'canceled'> {
  if (STORE) return (await inApp((phone) => phone.shareFile(file))) ? 'shared' : 'canceled';
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'canceled';
    }
  }
  download(file);
  return 'saved';
}
function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
