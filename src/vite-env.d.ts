/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
/** Versión y día de compilación; la pone vite.config.ts. */
declare const __BUILD__: string;
/** Dirección y clave pública de la nube; vacías si no hay. La pone vite.config.ts. */
declare const __CLOUD__: { url: string; key: string };
/** Los enlaces de pago y quién responde por los datos. La pone vite.config.ts desde `config/launch.ts`. */
declare const __LAUNCH__: { year: string; month: string; founder: string; founder_price: number; founder_left: number | null; owner: Record<'name' | 'nit' | 'city' | 'address' | 'phone' | 'email' | 'since' | 'site', string> };
/** Verdadero solo en la app de App Store y Google Play (`npm run build:tienda`). La pone vite.config.ts. */
declare const __STORE__: boolean;
/** Las claves de compra de las pruebas; vacío siempre que se publica. La pone vite.config.ts. */
declare const __SHOP__: Partial<Record<'ios' | 'android', string>>;
