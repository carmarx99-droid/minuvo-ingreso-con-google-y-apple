import { phoneStore } from '../../data/phone.ts';
import { savedUser } from '../../data/session.ts';
import type { Energy } from '../../domain/index.ts';

export type EntryStage = 'welcome' | 'tour' | 'offer' | 'off';
export interface EntrySaved {
  /** Terminó o saltó el recorrido: la entrada no vuelve a salir en este teléfono. */
  done: boolean;
  /** Lo que respondió en la bienvenida. Espera aquí hasta llegar a Hoy, también si salió a Google y volvió. */
  energy: Energy | null;
}
export const entrySaved = phoneStore<EntrySaved>('entry', (raw) => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof EntrySaved, unknown>>;
  return { done: r.done === true, energy: r.energy === 'low' || r.energy === 'medium' || r.energy === 'high' ? r.energy : null };
});

/** Se mira al cargar, antes de que Google o Apple dejen una sesión nueva: a quien acaba de crear su cuenta sí le toca el recorrido. */
const hadSession = savedUser() !== null;
/** Quien ya usa la app, ya entró a su cuenta o ya vio el recorrido va directo a Hoy. */
export const firstStage = (started: boolean): EntryStage => (started || hadSession || entrySaved.get().done ? 'off' : 'welcome');
