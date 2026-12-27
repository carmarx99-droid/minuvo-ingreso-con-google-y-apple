import type { Energy, LocalDate, LocalTime } from './model.ts';

/** Dos líneas junto a la mascota en un teléfono. */
export const COACH_MAX = 60;

/** Qué decir. El texto vive en `es.ts`; aquí solo se elige la situación. */
export const COACH_CUES = ['wilted', 'back', 'low', 'going', 'mission', 'afterRest', 'late', 'morning', 'start'] as const;
export type CoachCue = (typeof COACH_CUES)[number];

export interface CoachContext {
  time: LocalTime;
  energy: Energy | null;
  doneToday: number;
  /** Vuelve después de una pausa. */
  back: boolean;
  restedYesterday: boolean;
  missionPending: boolean;
  /** La mascota perdió fuerza hoy. */
  wilted?: boolean;
}

/** Reglas locales, sin IA ni conexión. La primera que se cumple manda. */
export function coachCue(c: CoachContext): CoachCue {
  if (c.wilted) return 'wilted';
  if (c.back && c.doneToday === 0) return 'back';
  if (c.energy === 'low') return 'low';
  if (c.missionPending && c.time >= '12:00') return 'mission';
  if (c.doneToday > 0) return 'going';
  if (c.restedYesterday) return 'afterRest';
  if (c.time >= '17:00') return 'late';
  return c.time < '11:00' ? 'morning' : 'start';
}

/** La frase cambia de un día a otro, pero no mientras miras la pantalla. */
export const pickOfDay = <T>(options: readonly T[], day: LocalDate): T =>
  options[Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % options.length]!;

/** La mascota dice algo en tres momentos del día. La madrugada todavía es noche. */
export const MOMENTS = ['morning', 'noon', 'night'] as const;
export type Moment = (typeof MOMENTS)[number];
export const momentOf = (time: LocalTime): Moment => (time < '05:00' || time >= '18:30' ? 'night' : time < '12:00' ? 'morning' : 'noon');

/** Toques seguidos que aguanta antes de quejarse. */
export const PATIENCE = 5;
/** Qué queja toca con este toque: ninguna antes del quinto, y después cambia cada dos para alcanzar a leerla. */
export const cryAt = (taps: number, options: number): number | null => (taps < PATIENCE ? null : Math.floor((taps - PATIENCE) / 2) % options);
