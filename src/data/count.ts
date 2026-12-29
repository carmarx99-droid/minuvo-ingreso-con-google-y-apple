import type { LocalDate } from '../domain/index.ts';
import { channel } from './channel.ts';
import { phoneStore } from './phone.ts';
import { CLOUD } from './session.ts';
import { clock } from './store.ts';

/** Lo que se cuenta desde la app. La suma la hace el servidor; aquí no hay identificador de ningún tipo. */
export type Counted = 'start' | 'first_action' | 'return' | 'saw_plus' | 'tap_buy';

interface Sent {
  /** El día en que este teléfono abrió la app por primera vez. */
  first: LocalDate | null;
  /** El último día en que se contó cada cosa, para no sumarla dos veces. */
  days: Partial<Record<Counted, LocalDate>>;
}
const store = phoneStore<Sent>('count', (raw) => {
  const s = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Sent>;
  return { first: typeof s.first === 'string' ? s.first : null, days: typeof s.days === 'object' && s.days !== null ? s.days : {} };
});

function send(what: Counted) {
  // Los navegadores automáticos (robots y pruebas) no cuentan.
  if (!CLOUD || !navigator.onLine || navigator.webdriver) return;
  void fetch(`${CLOUD.url}/rest/v1/rpc/count_event`, {
    method: 'POST', body: JSON.stringify({ what, via: channel.get() }), keepalive: true,
    headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' },
  }).catch(() => undefined); // Si no llega, no pasa nada: nunca se reintenta ni se guarda para después.
}

/** A lo sumo una vez al día; «primera acción», una sola vez en este teléfono. */
export function count(what: Counted) {
  const today = clock.today(), sent = store.get();
  if (sent.days[what] === today || (what === 'first_action' && sent.days[what])) return;
  store.set({ ...sent, days: { ...sent.days, [what]: today } });
  send(what);
}

/** Al abrir: la primera vez cuenta como que empezó; otro día, como que volvió. Quien ya la usaba no cuenta como nuevo. */
export function countOpen(started: boolean) {
  const today = clock.today(), sent = store.get();
  if (sent.first === null) {
    store.set(started ? { first: today, days: { first_action: today } } : { ...sent, first: today });
    if (!started) count('start');
  } else if (sent.first < today) count('return');
}
