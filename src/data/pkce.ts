const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** Un secreto de un solo uso: el código que trae Google o Apple solo sirve junto con él. */
export const newVerifier = () => base64url(crypto.getRandomValues(new Uint8Array(48)));
/** Su huella, lo único que viaja al salir. */
export const challengeOf = async (verifier: string) => base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
