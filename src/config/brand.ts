/**
 * Único lugar con el nombre de la app. Para cambiarlo, edita este archivo.
 * `brand.test.ts` falla si el nombre aparece escrito en otra parte del código.
 */
export const APP_NAME = 'Minuvo';
export const APP_TAGLINE = 'Un poco también cuenta';
/** Dominio de la app y del sitio de venta, sin https ni barra. */
export const APP_DOMAIN = 'minuvo.app';
/** El nombre con que las tiendas conocen la app. No se puede cambiar después de publicarla. También abre la app desde un enlace: `app.…://`. */
export const APP_ID = 'app.minuvo';
export const APP_DESCRIPTION = 'Hábitos y tareas con una acción de dos minutos para cada día.';

/**
 * Prefijo de lo que se guarda en el teléfono. No depende del nombre:
 * así, cambiar de marca no deja huérfanos los datos de nadie.
 */
export const STORAGE_PREFIX = 'app';
