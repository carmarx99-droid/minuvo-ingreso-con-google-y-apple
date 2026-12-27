import { useCallback, useEffect, useState } from 'react';
import { clock } from '../../../data/store.ts';
import { localDateOf, type Access, type Instant } from '../../../domain/index.ts';
import { plainDate } from '../../../i18n/es.ts';

/** Todo pasa por funciones del servidor, que revisan el permiso en cada llamada. Aquí solo se muestra lo que devuelven. */
export interface Overview {
  users: number;
  plus: number;
  grace: number;
  canceled: number;
  refunded: number;
  unclaimed: number;
  waiting: number;
  products: number[];
}
export interface Person {
  email: string;
  account: boolean;
  since: Instant | null;
  plus: boolean;
  /** null con Plus activo: sin fecha final. */
  until: Instant | null;
  access: Access[];
}
export interface Sent {
  id: string;
  event: string;
  received_at: Instant;
  outcome: string;
  email: string | null;
  product: string | null;
  value: string | null;
  currency: string | null;
}
export interface Done {
  at: Instant;
  action: string;
  email: string | null;
  detail: string | null;
}

export const dayOf = (at: Instant) => plainDate(localDateOf(at, clock.timeZone), clock.today());
export const momentOf = (at: Instant) => `${dayOf(at)}, ${new Intl.DateTimeFormat('es', { hour: 'numeric', minute: '2-digit', timeZone: clock.timeZone }).format(new Date(at))}`;

/** Trae algo al mostrarse y cuando se le pide. Con un error conserva lo que ya había. */
export function useRemote<T>(load: () => Promise<T>): { data: T | null; failed: boolean; busy: boolean; again: () => void } {
  const [state, setState] = useState<{ data: T | null; failed: boolean; busy: boolean }>({ data: null, failed: false, busy: true });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    load().then((data) => { if (live) setState({ data, failed: false, busy: false }); }, () => { if (live) setState((old) => ({ ...old, failed: true, busy: false })); });
    return () => { live = false; };
  }, [load, turn]);
  const again = useCallback(() => { setState((old) => ({ ...old, busy: true })); setTurn((n) => n + 1); }, []);
  return { ...state, again };
}
