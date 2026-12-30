import { InAppReview } from '@capacitor-community/in-app-review';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { SplashScreen } from '@capacitor/splash-screen';
import { APP_ID } from '../config/brand.ts';
import { isIos } from '../pwa.ts';
import type { Feel } from '../ui/feel.ts';

// Todo lo que la app de las tiendas le pide al teléfono. Solo se carga ahí: ver `index.ts`.

/** Al arrancar: el botón de volver de Android, los enlaces que abren la app y la portada, que se va cuando ya hay algo que ver. */
export async function start({ onUrl, onBack }: { onUrl: (url: string) => void; /** Falso si no había nada que cerrar. */ onBack: () => boolean }) {
  void App.addListener('backButton', () => { if (!onBack()) void App.minimizeApp(); });
  void App.addListener('appUrlOpen', ({ url }) => onUrl(url));
  void SplashScreen.hide().catch(() => undefined);
  const first = await App.getLaunchUrl();
  if (first?.url) onUrl(first.url);
}
/** El color de la hora y la batería: claro sobre un fondo oscuro, y al revés. */
export const bars = (tone: 'light' | 'dark') => SystemBars.setStyle({ style: tone === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light });

const Edges = registerPlugin<{ paint(colors: { top: string; bottom: string }): Promise<void> }>('Edges');
let last = '';
/** En Android, lo que queda detrás de la hora y de la barra de gestos sigue el color de la pantalla. En iPhone la app ya llega hasta el borde. */
export async function edges(top: string, bottom: string) {
  if (isIos() || last === top + bottom) return;
  last = top + bottom;
  // Un color mezclado llega como `oklab(…)`, que Android no entiende: se pinta un punto y se lee en hexadecimal.
  const dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!dot) return;
  const hex = (color: string) => {
    dot.fillStyle = color;
    dot.fillRect(0, 0, 1, 1);
    return `#${[...dot.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
  };
  await Edges.paint({ top: hex(top), bottom: hex(bottom) });
}

/** Un golpecito en el dedo al marcar algo. */
export const tap = () => Haptics.impact({ style: ImpactStyle.Light });
/** El Modo Estricto: más firme, y con un golpe distinto para cada cosa. */
const FEELS: Record<Feel, () => Promise<void>> = {
  pick: tap,
  off: tap,
  on: () => Haptics.impact({ style: ImpactStyle.Medium }),
  complete: () => Haptics.notification({ type: NotificationType.Success }),
  hold: () => Haptics.impact({ style: ImpactStyle.Medium }),
  seal: () => Haptics.impact({ style: ImpactStyle.Heavy }),
  warn: () => Haptics.notification({ type: NotificationType.Warning }),
  wrong: () => Haptics.notification({ type: NotificationType.Error }),
};
export const feel = (what: Feel) => FEELS[what]();
/** Se siente con el teléfono en la mesa. */
export const buzz = () => Haptics.vibrate({ duration: 260 });
export const awake = (on: boolean) => (on ? KeepAwake.keepAwake() : KeepAwake.allowSleep());

const DAILY = 1, TIMER = 2;
export interface Notice { title: string; body: string }
/** Pregunta la primera vez; después, dice lo que la persona ya decidió. */
export async function mayNotify(): Promise<boolean> {
  const { display } = await LocalNotifications.checkPermissions();
  if (display === 'granted') return true;
  return display !== 'denied' && (await LocalNotifications.requestPermissions()).display === 'granted';
}
/** Un aviso cada día a la misma hora, puesto por el teléfono. null: ninguno. */
export async function daily(time: string | null, { title, body }: Notice) {
  await LocalNotifications.cancel({ notifications: [{ id: DAILY }] });
  if (time === null) return;
  const [hour = 0, minute = 0] = time.split(':').map(Number);
  await LocalNotifications.schedule({ notifications: [{ id: DAILY, title, body, schedule: { on: { hour, minute }, allowWhileIdle: true }, isExactNotification: false }] });
}
/** El final de una sesión. Con la app a la vista no se muestra: ahí suena la campana. null: ya no hace falta. */
export async function timer(at: number | null, { title, body }: Notice) {
  await LocalNotifications.cancel({ notifications: [{ id: TIMER }] });
  if (at === null || at <= Date.now()) return;
  // Android solo deja avisar en punto a quien lo permite en Ajustes. Sin eso puede tardar un poco, y no se le pide a nadie.
  const exact = await LocalNotifications.checkExactNotificationSetting().then((s) => s.exact_alarm === 'granted', () => false);
  await LocalNotifications.schedule({ notifications: [{ id: TIMER, title, body, schedule: { at: new Date(at), allowWhileIdle: true }, isExactNotification: exact, foreground: false }] });
}
export const quiet = () => LocalNotifications.cancelAll();

const canceled = (e: unknown) => /cancel/i.test(e instanceof Error ? e.message : String(e));
const base64 = (file: Blob) => new Promise<string>((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(typeof reader.result === 'string' ? reader.result.slice(reader.result.indexOf(',') + 1) : '');
  reader.onerror = () => fail(reader.error ?? new Error('No se pudo leer'));
  reader.readAsDataURL(file);
});
/** El menú de compartir del teléfono, donde también está guardar. Falso si la persona lo cerró. */
export async function shareFile(file: File): Promise<boolean> {
  const { uri } = await Filesystem.writeFile({ path: file.name, data: await base64(file), directory: Directory.Cache });
  return Share.share({ files: [uri] }).then(() => true, (e: unknown) => { if (canceled(e)) return false; throw e; });
}
export const shareText = (text: string, url?: string) => Share.share(url ? { text, url } : { text }).then(() => true, (e: unknown) => { if (canceled(e)) return false; throw e; });

/** El navegador seguro del teléfono, encima de la app. Google no deja entrar desde una ventana de la propia app. */
export async function browse(url: string, onClosed: () => void = () => undefined) {
  const closed = await Browser.addListener('browserFinished', () => { void closed.remove(); onClosed(); });
  await Browser.open({ url, presentationStyle: 'popover' });
}
export const closeBrowser = () => Browser.close().catch(() => undefined); // en Android se cierra sola

/** La hoja de Apple para entrar. Solo existe en iPhone: está en `ios/App/App/AppleLogin.swift`. */
interface Face { width: number; height: number; radius: number; dark: boolean }
const AppleLogin = registerPlugin<{ authorize: (options: { nonce: string }) => Promise<{ token: string; code: string }>; button: (face: Face) => Promise<{ image: string }> }>('AppleLogin');
/** El botón oficial de Apple, dibujado por el iPhone a la medida pedida. */
export const appleFace = (face: Face) => AppleLogin.button(face).then(({ image }) => image);
/** `nonce` ya resumido con SHA-256. null: la persona cerró la hoja. */
export const apple = (nonce: string) => AppleLogin.authorize({ nonce }).catch((e: unknown) => { if (canceled(e)) return null; throw e; });

/** Pide la calificación con la ventana de la propia tienda. La tienda decide si la muestra. */
export const review = () => InAppReview.requestReview();
/** Desde Más: la página de la app en la tienda, donde siempre se puede escribir una reseña. */
export const rate = () => (isIos() ? review() : window.open(`https://play.google.com/store/apps/details?id=${APP_ID}`, '_blank'));
