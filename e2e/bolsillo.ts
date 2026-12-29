import type { Browser, BrowserContextOptions, Page } from '@playwright/test';
import { reloj, sinEntrada } from './ayuda.ts';

/** Un teléfono de mentira para la app de las tiendas: anota lo que la app le pide y responde lo que diga la prueba. */
export const TIENDA = 'http://localhost:4176/';
export type Sistema = 'android' | 'iphone';
export interface Pedido { plugin: string; metodo: string; con: Record<string, unknown> }
interface Falso {
  pedidos: Pedido[];
  /** Lo que contesta cada cosa: `Plugin.metodo`. `{ falla }` la rechaza. */
  responde: Record<string, unknown>;
  avisa: (plugin: string, suceso: string, dato: unknown) => void;
}
type Ventana = typeof globalThis & { falso: Falso };

const hasta = '2027-12-25T15:00:00Z';
const producto = (id: string, price: number, priceString: string, pricePerMonthString: string) => ({ identifier: id, price, priceString, pricePerMonthString, title: '', description: '' });
export const PLANES = { current: { identifier: 'default', availablePackages: [
  { identifier: '$rc_annual', packageType: 'ANNUAL', product: producto('plus_anual', 169900, '$ 169.900', '$ 14.158') },
  { identifier: '$rc_monthly', packageType: 'MONTHLY', product: producto('plus_mensual', 29900, '$ 29.900', '$ 29.900') },
] }, all: {} };
export const cliente = (sistema: Sistema, plus: boolean, mas: object = {}) => {
  const it = { identifier: 'plus', isActive: true, willRenew: true, store: sistema === 'android' ? 'PLAY_STORE' : 'APP_STORE', expirationDate: hasta, billingIssueDetectedAt: null, ...mas };
  return { customerInfo: { entitlements: { all: plus ? { plus: it } : {}, active: plus ? { plus: it } : {} }, managementURL: null } };
};

export async function bolsillo(browser: Browser, sistema: Sistema, { entrada = false, responde = {}, foto = {} }: { entrada?: boolean; responde?: Record<string, unknown>; /** Para las imágenes de la tienda. */ foto?: BrowserContextOptions } = {}): Promise<Page> {
  const context = await browser.newContext({ baseURL: TIENDA, viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', ...foto });
  if (entrada) await context.clock.install({ time: new Date('2026-12-25T10:00:00-05:00') });
  else await reloj(context);
  if (!entrada) await sinEntrada(context);
  await context.addInitScript(([android, dado]) => {
    const oyen: { plugin: string; suceso: string; dice: (dato: unknown) => void }[] = [];
    const falso: Falso = { pedidos: [], responde: { ...dado, ...(JSON.parse(sessionStorage.getItem('falso') ?? '{}') as object) }, avisa: (plugin, suceso, dato) => { for (const o of oyen) if (o.plugin === plugin && o.suceso === suceso) o.dice(dato); } };
    const promesas: Record<string, string> = {
      App: 'minimizeApp getLaunchUrl removeListener', SplashScreen: 'hide', SystemBars: 'setStyle', Haptics: 'impact vibrate', KeepAwake: 'keepAwake allowSleep',
      LocalNotifications: 'checkPermissions requestPermissions schedule cancel cancelAll checkExactNotificationSetting', Filesystem: 'writeFile', Share: 'share', Browser: 'open close removeListener', InAppReview: 'requestReview',
      Purchases: 'configure getCustomerInfo getOfferings purchasePackage restorePurchases logIn logOut isAnonymous', ...(android ? { Edges: 'paint' } : { AppleLogin: 'authorize button' }),
    };
    const escuchan = new Set(['App', 'Browser', 'Purchases']);
    Object.assign(globalThis, {
      falso,
      ...(android ? { androidBridge: { postMessage: () => undefined } } : { webkit: { messageHandlers: { bridge: { postMessage: () => undefined } } } }),
      Capacitor: {
        PluginHeaders: Object.entries(promesas).map(([name, methods]) => ({ name, methods: [
          ...methods.split(' ').map((m) => ({ name: m, rtype: 'promise' })), ...(escuchan.has(name) ? [{ name: 'addListener', rtype: 'callback' }] : []), ...(name === 'Purchases' ? [{ name: 'addCustomerInfoUpdateListener', rtype: 'callback' }] : []),
        ] })),
        nativePromise: (plugin: string, metodo: string, con: Record<string, unknown> = {}) => {
          falso.pedidos.push({ plugin, metodo, con });
          const r = falso.responde[`${plugin}.${metodo}`] as { falla?: { code?: string; message: string } } | undefined;
          return r?.falla ? Promise.reject(Object.assign(new Error(r.falla.message), r.falla)) : Promise.resolve(r ?? {});
        },
        nativeCallback: (plugin: string, metodo: string, con: { eventName?: string }, dice: (dato: unknown) => void) => {
          oyen.push({ plugin, suceso: con?.eventName ?? metodo, dice: typeof con === 'function' ? con : dice });
          return Promise.resolve(`${oyen.length}`);
        },
      },
    });
  }, [sistema === 'android', { 'Purchases.getOfferings': PLANES, 'Purchases.getCustomerInfo': cliente(sistema, false), 'Purchases.isAnonymous': { isAnonymous: true }, 'LocalNotifications.checkPermissions': { display: 'prompt' }, 'LocalNotifications.requestPermissions': { display: 'granted' }, 'LocalNotifications.checkExactNotificationSetting': { exact_alarm: 'denied' }, 'Filesystem.writeFile': { uri: 'file:///cache/imagen.png' }, ...responde }] as const);
  return context.newPage();
}
/** Cambia lo que contesta el teléfono, también después de volver a abrir la app. */
export const responde = (page: Page, cambios: Record<string, unknown>) => page.evaluate((c) => {
  Object.assign((globalThis as Ventana).falso.responde, c);
  sessionStorage.setItem('falso', JSON.stringify({ ...(JSON.parse(sessionStorage.getItem('falso') ?? '{}') as object), ...c }));
}, cambios);
/** Lo que la app le ha pedido al teléfono, por ejemplo `pedidos(page, 'Purchases', 'configure')`. */
export const pedidos = async (page: Page, plugin: string, metodo: string) => (await page.evaluate(() => (globalThis as Ventana).falso.pedidos)).filter((p) => p.plugin === plugin && p.metodo === metodo).map((p) => p.con);
/** Algo pasa en el teléfono: tocó volver, un enlace abrió la app. */
export const pasa = (page: Page, plugin: string, suceso: string, dato: unknown = {}) => page.evaluate(([p, s, d]) => { (globalThis as Ventana).falso.avisa(p, s, d); }, [plugin, suceso, dato] as const);
