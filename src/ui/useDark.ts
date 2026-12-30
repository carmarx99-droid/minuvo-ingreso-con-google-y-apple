import { useSyncExternalStore } from 'react';
import { DARK, phoneDark } from './appearance.ts';

const listen = (changed: () => void) => {
  const query = globalThis.matchMedia?.(DARK);
  query?.addEventListener('change', changed);
  return () => query?.removeEventListener('change', changed);
};
/** El claro u oscuro del teléfono, al día. */
export const useDark = () => useSyncExternalStore(listen, phoneDark);
