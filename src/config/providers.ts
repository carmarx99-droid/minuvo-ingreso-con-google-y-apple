/**
 * Entrar con Google o Apple. Se encienden en Supabase (Authentication, Sign In / Providers), no aquí:
 * la app pregunta cuáles están activos y, si uno falta, lo dice sin sacar a nadie de la pantalla.
 *
 * Google: identificador y secreto de Google Cloud, escritos solo en Supabase.
 * Apple: pide una cuenta de pago de Apple Developer, un Services ID y una clave; con ellos Supabase genera
 * un secreto que vence cada seis meses y hay que renovar. Mientras no esté, no hace falta tocar nada.
 */
export const PROVIDERS = ['google', 'apple'] as const;
export type Provider = (typeof PROVIDERS)[number];
/** Los que muestran su botón. Apple no está porque su cuenta es de pago: al encenderlo en Supabase, agregar 'apple' aquí y compilar. */
export const SHOWN: readonly Provider[] = ['google'];

/**
 * El ícono oficial de cada uno, bajado de su guía de marca y puesto en `public/providers/`.
 * null: el botón va solo con texto. Google lo pide para verificar la marca de la app.
 */
export const PROVIDER_ICONS: Record<Provider, string | null> = { google: null, apple: null };
