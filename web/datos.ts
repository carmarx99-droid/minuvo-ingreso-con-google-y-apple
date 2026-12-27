import { LAUNCH } from '../src/config/launch.ts';
import { GUARANTEE_DAYS } from '../src/config/plans.ts';
import type { Owner } from '../src/domain/index.ts';

/** Quien responde y los enlaces de pago salen de src/config/launch.ts, el mismo archivo que usa la app. Aquí no se escribe nada. */
export const DUENO: Owner = LAUNCH.owner;
export type Datos = Owner & { year: string; month: string };
export const DATOS: Datos = { ...DUENO, year: LAUNCH.year, month: LAUNCH.month };
/** Opcional: sin enlace, la página no lo menciona. */
export const FUNDADOR = LAUNCH.founder ? { enlace: LAUNCH.founder, precio: LAUNCH.founder_price } : null;
/** Lo que falta no se ve en la página: se avisa al generarla, y `npm run web -- --publicar` no la deja salir incompleta. */
export const HUECOS: Record<keyof Datos, string> = {
  site: 'tudominio.com',
  name: 'tu nombre o razón social',
  nit: 'tu NIT',
  city: 'tu ciudad',
  address: 'tu dirección para notificaciones',
  phone: 'tu teléfono de atención',
  email: 'tu correo de soporte',
  year: 'enlace de pago del plan anual',
  month: 'enlace de pago del plan mensual',
  since: 'fecha de publicación',
};
/** Sin estos la página no sirve: no abre la app o no cobra. Los demás se completan desde Administración, sin subir otra versión. */
export const PROPIOS: readonly (keyof Datos)[] = ['site', 'year', 'month'];
export const GARANTIA_DIAS = GUARANTEE_DAYS;
export const faltan = (d: Datos) => (Object.keys(HUECOS) as (keyof Datos)[]).filter((k) => !d[k].trim());
