import { channel } from './data/channel.ts';
import { phoneStore } from './data/phone.ts';
import { savedUser } from './data/session.ts';
import { readChannel, readLink, type Link } from './domain/index.ts';
import { installMode, isIos } from './pwa.ts';
import { setPrefs } from './session/prefs.ts';

/** Eligió seguir en Safari: no se le pregunta más en ese navegador. */
const here = phoneStore<boolean>('safari', (raw) => raw === true);
export const stayHere = () => here.set(true);

export interface Opened {
  link: Link;
  /**
   * Un atajo del iPhone la abrió en Safari, que no comparte datos con la app instalada, y aquí no hay una cuenta que los junte.
   * Se avisa antes de guardar algo donde la persona no lo va a encontrar.
   */
  away: boolean;
}
/** Con qué enlace se abrió. Se lee una vez, al arrancar, y se quita de la dirección para que recargar no lo repita. */
export function takeLink(): Opened | null {
  const link = readLink(location.search);
  const from = readChannel(new URLSearchParams(location.search).get('de'));
  if (from && !channel.get()) channel.set(from);
  if (location.search) history.replaceState(history.state, '', location.pathname);
  if (link?.action === 'focus') setPrefs({ minutes: link.minutes }); // solo deja puesto el tiempo; empezar lo toca la persona
  // Una sala o el aviso de compra no guardan nada que haga falta en la app instalada: se pueden usar en Safari.
  return link && { link, away: link.action !== 'group' && link.action !== 'paid' && isIos() && installMode() !== 'installed' && savedUser() === null && !here.get() };
}

/** Google, Outlook o Notion la devolvió después de pedirle permiso: la función `connect` ya guardó todo, aquí solo se dice cómo salió. */
export function takeLinked(): Promise<boolean> | null {
  const said = /^#conectado=(listo|no)$/.exec(location.hash)?.[1];
  if (!said) return null;
  history.replaceState(history.state, '', location.pathname);
  return Promise.resolve(said === 'listo');
}
