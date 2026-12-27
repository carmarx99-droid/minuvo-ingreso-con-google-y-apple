import { STORAGE_PREFIX } from '../config/brand.ts';

/** Dónde queda la sesión. Aparte de `cloud.ts`, para saber si hay una sin cargar esa librería. */
export const SESSION_KEY = `${STORAGE_PREFIX}.session`;
/** Quien dejó la sesión abierta. Se lee del teléfono: sin red también se sabe, y no hay que esperar a renovarla. */
export function savedUser(): { id: string; email: string } | null {
  try {
    const { user } = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as { user?: { id?: unknown; email?: unknown } };
    return typeof user?.id === 'string' ? { id: user.id, email: typeof user.email === 'string' ? user.email : '' } : null;
  } catch {
    return null;
  }
}
/** null: esta compilación no tiene nube y todo queda en el teléfono. La llena vite.config.ts desde `config/cloud.ts`. */
export const CLOUD = __CLOUD__.url ? __CLOUD__ : null;
