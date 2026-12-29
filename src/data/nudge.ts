import { readSeen, type Seen } from '../domain/index.ts';
import { phoneStore } from './phone.ts';

const store = phoneStore<Seen>('nudge', readSeen);
/** Qué tarjetas de Hoy ya se vieron en este teléfono. No viaja a ninguna parte. */
export const seen = {
  use: store.use,
  set: (change: Partial<Seen>) => store.set({ ...store.get(), ...change }),
};
