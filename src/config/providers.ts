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
/** En la app de iPhone, Apple exige su botón si está el de Google. */
export const SHOWN_IN_IPHONE: readonly Provider[] = ['apple', 'google'];
/** Los que muestran su botón en la web y en Android. Apple no está porque su cuenta es de pago: al encenderlo en Supabase, agregar 'apple' aquí y compilar. Fuera del iPhone falta además su logo: ver la guía. */
export const SHOWN: readonly Provider[] = ['google'];
