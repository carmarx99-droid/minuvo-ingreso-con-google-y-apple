import { useSyncExternalStore } from 'react';
import { STORAGE_PREFIX } from '../config/brand.ts';

/**
 * Un dato de este teléfono que se necesita al instante, sin esperar a la base:
 * al cerrar la app no hay tiempo para una escritura asíncrona. No se sincroniza ni entra en la copia.
 */
export function phoneStore<T>(name: string, read: (raw: unknown) => T) {
  const key = `${STORAGE_PREFIX}.${name}`;
  const load = (): T => {
    try {
      return read(JSON.parse(localStorage.getItem(key) ?? 'null'));
    } catch {
      return read(null);
    }
  };
  let value = load();
  const listeners = new Set<() => void>();
  const tell = () => { for (const f of listeners) f(); };
  globalThis.addEventListener?.('storage', (e) => { if (e.key === key) { value = load(); tell(); } });
  const subscribe = (f: () => void) => {
    listeners.add(f);
    return () => { listeners.delete(f); };
  };
  const get = () => value;
  return {
    get,
    set: (next: T) => {
      if (next === value) return;
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Sin almacenamiento vale mientras la app siga abierta.
      }
      tell();
    },
    use: (): T => useSyncExternalStore(subscribe, get),
  };
}
