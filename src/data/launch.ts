import { readLaunch, type Launch } from '../domain/index.ts';
import { LAUNCH } from '../config/launch.ts';
import { STORE } from '../config/store.ts';
import { phoneStore } from './phone.ts';
import { CLOUD } from './session.ts';

const NONE: Launch = readLaunch(null, { year: '', month: '', founder: '', founder_price: STORE ? 0 : LAUNCH.founder_price, founder_left: null, owner: { name: '', nit: '', city: '', address: '', phone: '', email: '', since: '', site: '' } });
/** Lo último que dijo el servidor, para que los planes y la política se vean igual sin internet. */
const saved = phoneStore<Launch>('launch', (raw) => readLaunch(raw, NONE));
export const launch = {
  use: (): Launch => readLaunch(saved.use(), __LAUNCH__),
  save: (raw: unknown) => {
    const next = readLaunch(raw, NONE);
    if (JSON.stringify(next) !== JSON.stringify(saved.get())) saved.set(next);
  },
  /** Solo al mostrar los planes o las páginas legales. Son datos públicos: no viaja nada de la persona. */
  refresh: async (): Promise<void> => {
    if (!CLOUD || !navigator.onLine) return;
    try {
      const reply = await fetch(`${CLOUD.url}/rest/v1/rpc/launch_settings`, {
        method: 'POST', body: '{}', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(10_000),
      });
      if (reply.ok) launch.save(await reply.json());
    } catch {
      // Vale lo último que se supo.
    }
  },
};
