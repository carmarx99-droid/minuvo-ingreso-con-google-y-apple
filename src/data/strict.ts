import { strictDay, type Held } from '../domain/index.ts';
import { phoneStore } from './phone.ts';

const readHeld = (raw: unknown): Held | null => {
  const r = raw as Partial<Record<keyof Held, unknown>> | null;
  return typeof r?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) && typeof r.zone === 'string' ? { day: r.day, zone: r.zone } : null;
};
const store = phoneStore<Held | null>('strict_day', readHeld);

/** Lo que el reto recuerda en este teléfono y no viaja: en qué día se usó cada cosa, y el mensaje para el testigo. */
export interface Extras {
  /** Pidió el día de emergencia. Se gasta al marcar algo en su versión corta. */
  emergency: string | null;
  /** Ya dejó listo el día siguiente. */
  tidy: string | null;
  /** El último día fallado que ya se contó. */
  told: string | null;
  /** null: sin testigo. */
  witness: string | null;
}
const NONE: Extras = { emergency: null, tidy: null, told: null, witness: null };
export const extras = phoneStore<Extras>('strict_extras', (raw) => {
  const r = (raw ?? {}) as Partial<Record<keyof Extras, unknown>>;
  const text = (v: unknown) => (typeof v === 'string' ? v : null);
  return { emergency: text(r.emergency), tidy: text(r.tidy), told: text(r.told), witness: text(r.witness) };
});
export const setExtra = (change: Partial<Extras>) => { extras.set({ ...extras.get(), ...change }); };
/** Al firmar se empieza de cero. */
export const startExtras = (witness: string | null) => { extras.set({ ...NONE, witness }); };

/** El día abierto del reto en este teléfono; null fuera de él. El reloj de la app lo sigue (`store.ts`). */
export const held = {
  get: store.get,
  /** Anota el día que corre, con la zona donde empezó. */
  keep: (day: string, zone: string) => { if (store.get()?.day !== day) store.set({ day, zone }); },
  drop: () => store.set(null),
  /** El día que vale ahora, si hay un reto en marcha. */
  today: (now: string, zone: string) => (store.get() ? strictDay(store.get(), now, zone) : null),
};
