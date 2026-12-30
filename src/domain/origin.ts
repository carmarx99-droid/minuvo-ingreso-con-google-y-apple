/** De dónde llega alguien y con qué datos sale hacia el pago. Nada de esto identifica a nadie ni lo mira un tercero. */

/** El navegador de dentro de una red social: no deja entrar con Google ni instalar, y lo guardado se puede perder. */
export function inAppBrowser(userAgent: string): 'Instagram' | 'Facebook' | 'TikTok' | null {
  if (/Instagram/.test(userAgent)) return 'Instagram';
  if (/FBAN|FBAV|FB_IAB/.test(userAgent)) return 'Facebook';
  return /musical_ly|BytedanceWebview|trill_/.test(userAgent) ? 'TikTok' : null;
}

/** El canal del enlace: `?de=ig`, o `?de=ad1` para el primer anuncio. Solo estos; lo demás se ignora. */
export const CHANNELS = ['ig', 'tt', 'fb', 'wa', 'ad1', 'ad2', 'ad3'] as const;
export type Channel = (typeof CHANNELS)[number];
export const readChannel = (v: unknown): Channel | null => CHANNELS.find((c) => c === v) ?? null;

/** El enlace de Hotmart con el correo ya escrito (si entró) y el canal en `sck`, que Hotmart muestra en sus ventas. */
export function payLink(url: string, { email, channel }: { email?: string | null | undefined; channel?: Channel | null }): string {
  if (!url) return '';
  const to = new URL(url);
  if (email) to.searchParams.set('email', email);
  if (channel) to.searchParams.set('sck', channel);
  return to.toString();
}
