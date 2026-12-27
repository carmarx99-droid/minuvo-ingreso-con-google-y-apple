import { addDays } from './dates.ts';
import type { LocalDate, ReviewQuestion, WeeklyReview } from './model.ts';
import { weekStart } from './stats.ts';

export const REVIEW_DAY = 0; // domingo
export const QUESTIONS_MAX = 10;
/** Su respuesta vuelve a verse en la revisión siguiente. */
export const NEXT_QUESTION = 'next';

const place = (weekday: number) => (weekday + 6) % 7;
/** La semana que toca revisar: la última en la que ya llegó el día elegido. */
export function reviewWeek(today: LocalDate, weekday: number): LocalDate {
  const monday = weekStart(today);
  return today >= addDays(monday, place(weekday)) ? monday : addDays(monday, -7);
}
export const isReviewDay = (today: LocalDate, weekday: number): boolean => addDays(weekStart(today), place(weekday)) === today;

/** Lo que se propuso en la última revisión anterior a esa semana. */
export function lastPromise(reviews: Pick<WeeklyReview, 'week' | 'answers'>[], week: LocalDate): { week: LocalDate; question: string; text: string } | null {
  const last = reviews.filter((r) => r.week < week).sort((a, b) => (a.week < b.week ? 1 : -1))[0];
  const answer = last?.answers.find((a) => a.id === NEXT_QUESTION && a.text.trim());
  return last && answer ? { week: last.week, question: answer.question, text: answer.text } : null;
}

/** Tolera un perfil viejo o uno guardado por una versión más nueva. null: las de siempre. */
export function readQuestions(raw: unknown): ReviewQuestion[] | null {
  if (!Array.isArray(raw)) return null;
  const list = raw.flatMap((q: unknown) => {
    const { id, text } = (typeof q === 'object' && q !== null ? q : {}) as Partial<ReviewQuestion>;
    return typeof id === 'string' && typeof text === 'string' && text.trim() ? [{ id, text }] : [];
  });
  return list.length ? list.slice(0, QUESTIONS_MAX) : null;
}
export const readReviewDay = (raw: unknown): number => (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 6 ? raw : REVIEW_DAY);
