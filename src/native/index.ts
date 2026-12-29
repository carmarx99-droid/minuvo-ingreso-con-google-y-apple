import type * as Phone from './phone.ts';
import type * as Shop from './shop.ts';

/**
 * La única puerta hacia el teléfono. En la web `phone.ts` ni se descarga ni existe: esta condición la decide la compilación,
 * y por eso va escrita aquí mismo y no en una constante de otro archivo.
 * Si algo del teléfono falla, la app sigue: lo que se pide por aquí siempre es un extra o tiene otra salida.
 */
export const inApp = <T>(use: (phone: typeof Phone) => T | Promise<T>): Promise<T | undefined> =>
  (typeof __STORE__ !== 'undefined' && __STORE__ ? import('./phone.ts').then(use) : Promise.resolve(undefined));
/** Lo mismo, sin esperar ni avisar si no se pudo. */
export const hint = (use: (phone: typeof Phone) => unknown): void => { inApp(use).catch(() => undefined); };
/** Las compras van aparte: solo se cargan al abrir Plus o si ya se compró algo aquí. */
export const inShop = <T>(use: (shop: typeof Shop) => T | Promise<T>): Promise<T | undefined> =>
  (typeof __STORE__ !== 'undefined' && __STORE__ ? import('./shop.ts').then(use) : Promise.resolve(undefined));
