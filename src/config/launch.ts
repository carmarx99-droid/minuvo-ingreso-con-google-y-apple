import { APP_DOMAIN } from './brand.ts';
import { FOUNDER_PRICE } from './plans.ts';
import type { Launch } from '../domain/launch.ts';

/**
 * Todo lo que se llena para vender, en un solo lugar. Lo usan la app, sus páginas legales y el sitio de venta.
 *
 * Hay dos formas de llenarlo, y ninguna obliga a tocar otro archivo:
 * 1. En la app, Más, Administración, Lanzamiento. Vale al momento, sin compilar ni subir nada.
 * 2. Aquí, y luego `npm run build` y `npm run web`.
 * Si están las dos, manda la de la app. Vacío no rompe nada: el botón de compra avisa y todo lo demás sigue.
 */
export const LAUNCH: Launch = {
  /** Enlace de pago de Hotmart del plan anual, con https. */
  year: 'https://pay.hotmart.com/R109213289K?off=qzcgzdka',
  /** Enlace de pago de Hotmart del plan mensual, con https. */
  month: 'https://pay.hotmart.com/R109213289K?off=4gf3sppd',
  /** Pase Fundador, de un solo pago. Sin enlace se ve igual, y su botón dice «Disponible pronto». */
  founder: '',
  /** Cuánto cuesta el Pase Fundador, en dólares. El cobro real lo define Hotmart. */
  founder_price: FOUNDER_PRICE,
  /** Los cupos los cuenta el servidor. */
  founder_left: null as number | null,
  owner: {
    /** El dominio, sin https ni barra: ejemplo.com. */
    site: APP_DOMAIN,
    /** Correo de soporte. */
    email: '',
    /** Nombre completo o razón social de quien vende y responde por los datos. */
    name: '',
    nit: '',
    city: '',
    /** Dirección para notificaciones. */
    address: '',
    phone: '',
    /** Desde cuándo rigen la política y los términos: «15 de enero de 2027». */
    since: '',
  },
};
