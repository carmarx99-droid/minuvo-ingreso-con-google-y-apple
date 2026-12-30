import { STORE } from '../config/store.ts';
import { inApp } from '../native/index.ts';
import { copyText } from './copyText.ts';

/** Abre el menú de compartir con un mensaje. Donde no hay, lo copia. Falso: la persona lo cerró o no se pudo. */
export async function shareText(text: string): Promise<'shared' | 'copied' | false> {
  try {
    if (STORE) return (await inApp((phone) => phone.shareText(text))) ? 'shared' : false;
    if (typeof navigator.share === 'function') {
      await navigator.share({ text });
      return 'shared';
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false;
  }
  return (await copyText(text)) ? 'copied' : false;
}
