// Sella las llaves que dan Google, Microsoft y Notion antes de guardarlas. Sin la clave del servidor no se abren:
// una copia de la base, sola, no sirve para entrar a la cuenta de nadie.
const bytes = (text: string) => new TextEncoder().encode(text);
const to64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const from64 = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));

export const hex = async (text: string): Promise<string> =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export function sealer(secret: string) {
  let made: Promise<CryptoKey> | null = null;
  const key = () => (made ??= crypto.subtle.importKey('raw', bytes(secret), 'HKDF', false, ['deriveKey']).then((raw) =>
    crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: bytes('connect'), info: bytes('links') }, raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])));
  return {
    seal: async (value: unknown): Promise<string> => {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      return `${to64(iv)}.${to64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), bytes(JSON.stringify(value)))))}`;
    },
    /** null: se selló con otra clave. */
    open: async <T>(text: string): Promise<T | null> => {
      const [iv = '', body = ''] = text.split('.');
      try {
        return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: from64(iv) }, await key(), from64(body)))) as T;
      } catch {
        return null;
      }
    },
  };
}
