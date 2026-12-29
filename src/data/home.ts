import { APP_DOMAIN, APP_ID } from '../config/brand.ts';
import { STORE } from '../config/store.ts';

/** La carpeta de la app, sin lo que lleve la dirección. A donde vuelve quien entra con Google, Apple o el enlace del correo: debe estar en Redirect URLs de Supabase. */
export const home = () => (STORE ? `https://app.${APP_DOMAIN}/` : new URL('./', location.href.split(/[?#]/)[0]).href);
/** Los enlaces que abren la app de las tiendas: `app.…://entrar`, para volver de Google, y `app.…://abrir`, para los atajos. */
export const DEEP = `${APP_ID}://`;
