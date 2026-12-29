const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Un secreto de un solo uso: el código que trae Google o Apple solo sirve junto con él. */
export const newVerifier = () => base64url(crypto.getRandomValues(new Uint8Array(48)));
/** Su huella, lo único que viaja al salir. */
export const challengeOf = async (verifier: string) => base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
/** La misma huella escrita como la espera Supabase dentro de lo que firma Apple. */
export const hexOf = (challenge: string) => Array.from(atob(challenge.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
