import { daysBetween } from './dates.ts';
import type { LocalDate, UUID } from './model.ts';

export const REVIEW_MAX = 500;
/** Se pregunta después de una semana, y a quien de verdad la usó. */
const AFTER_DAYS = 7, ACTIVE_DAYS = 3;
/** Quien dice «Ahora no» descansa dos meses. Tras el segundo no se le pregunta más. */
const REST_DAYS = 60, TIMES = 2;

export interface Rating {
  /** Al azar, hecho en el teléfono: sirve para cambiarla o borrarla, no para saber de quién es. */
  id: UUID | null;
  stars: number | null;
  review: string;
  /** Deja mostrar su reseña en la página, sin nombre. */
  show: boolean;
  no: { times: number; on: LocalDate | null };
}
export const NO_RATING: Rating = { id: null, stars: null, review: '', show: false, no: { times: 0, on: null } };

const isDay = (v: unknown): v is LocalDate => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);
export function readRating(raw: unknown): Rating {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Rating, unknown>>;
  const no = (typeof r.no === 'object' && r.no !== null ? r.no : {}) as { times?: unknown; on?: unknown };
  const sent = typeof r.id === 'string' && Number.isInteger(r.stars) && Number(r.stars) >= 1 && Number(r.stars) <= 5;
  return {
    id: sent ? (r.id as string) : null, stars: sent ? Number(r.stars) : null,
    review: sent && typeof r.review === 'string' ? r.review.slice(0, REVIEW_MAX) : '', show: sent && r.show === true,
    no: { times: Number.isInteger(no.times) ? Number(no.times) : 0, on: isDay(no.on) ? no.on : null },
  };
}

export const mayAsk = ({ stars, no }: Rating, since: LocalDate, activeDays: number, today: LocalDate): boolean =>
  stars === null && daysBetween(since, today) >= AFTER_DAYS && activeDays >= ACTIVE_DAYS &&
  no.times < TIMES && (no.on === null || daysBetween(no.on, today) >= REST_DAYS);
