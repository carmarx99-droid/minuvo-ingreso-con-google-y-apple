import { clock } from '../data/store.ts';
import { phoneStore } from '../data/phone.ts';
import { localDateOf, remaining, type LocalDate, type Run, type UUID } from '../domain/index.ts';

/** El día en que la mascota quedó sin fuerza y la sesión que la dejó así. Solo pesa ese día; nada de lo ganado cambia. */
interface Wilt { on: LocalDate; by: UUID }
const store = phoneStore<Wilt | null>('wilt', (raw) => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Wilt>;
  return typeof r.on === 'string' && typeof r.by === 'string' ? { on: r.on, by: r.by } : null;
});
export const useWilted = (today: LocalDate): boolean => store.use()?.on === today;

/** Al terminar una sesión: rendirse la marchita por hoy; completar una de principio a fin la reanima antes. */
export function closeWilt(run: Run) {
  if (run.over_at === null) return;
  const on = localDateOf(new Date(run.over_at).toISOString(), clock.timeZone);
  if (run.gave_up) { if (store.get()?.on !== on) store.set({ on, by: run.id }); }
  else if (run.kind === 'timer' && !run.dried && remaining(run, run.over_at) === 0) store.set(null);
}
/** Volvió a la sesión de la que se había salido: no pasó nada. */
export const undoWilt = (run: Run) => { if (store.get()?.by === run.id) store.set(null); };
