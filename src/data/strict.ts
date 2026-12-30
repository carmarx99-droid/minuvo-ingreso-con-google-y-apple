import { strictDay, type Held } from '../domain/index.ts';
import { phoneStore } from './phone.ts';

const readHeld = (raw: unknown): Held | null => {
  const r = raw as Partial<Record<keyof Held, unknown>> | null;
  return typeof r?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) && typeof r.zone === 'string' ? { day: r.day, zone: r.zone } : null;
};
const store = phoneStore<Held | null>('strict_day', readHeld);

/** El día abierto del reto en este teléfono; null fuera de él. El reloj de la app lo sigue (`store.ts`). */
export const held = {
  get: store.get,
  /** Anota el día que corre, con la zona donde empezó. */
  keep: (day: string, zone: string) => { if (store.get()?.day !== day) store.set({ day, zone }); },
  drop: () => store.set(null),
  /** El día que vale ahora, si hay un reto en marcha. */
  today: (now: string, zone: string) => (store.get() ? strictDay(store.get(), now, zone) : null),
};
