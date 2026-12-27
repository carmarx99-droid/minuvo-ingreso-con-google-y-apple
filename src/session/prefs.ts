import { phoneStore } from '../data/phone.ts';
import { BREATHS, MINUTES, SOUNDS, WAITS, type Sound } from '../domain/index.ts';

export interface FocusPrefs {
  minutes: number;
  breath: number;
  sound: Sound;
  strict: boolean;
  /** Modo «Boca abajo». */
  box: boolean;
  /** Minutos de espera para terminar antes, con «Boca abajo». */
  wait: number;
}
const pick = <T>(list: readonly T[], raw: unknown, other: T): T => list.find((x) => x === raw) ?? other;

/** Lo último que eligió, para empezar en un toque la próxima vez. */
export const focusPrefs = phoneStore<FocusPrefs>('focus', (raw) => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof FocusPrefs, unknown>>;
  return { minutes: pick<number>(MINUTES, r.minutes, 25), breath: pick<number>(BREATHS, r.breath, 1), sound: pick(SOUNDS, r.sound, 'silence'), strict: r.strict === true, box: r.box === true, wait: pick<number>(WAITS, r.wait, WAITS[0]) };
});
export const setPrefs = (change: Partial<FocusPrefs>) => focusPrefs.set({ ...focusPrefs.get(), ...change });
