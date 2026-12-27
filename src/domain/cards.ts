import { addDays } from './dates.ts';
import type { Card, CardAnswer, LocalDate } from './model.ts';

/** Días hasta la próxima vez, según cuántas veces seguidas la supo. */
export const INTERVALS = [1, 3, 7, 16, 35, 70] as const;
/** Cuántas por tanda. Si hay más, se ofrecen después; nunca se amontonan. */
export const BATCH = 20;
/** Con esto alcanza para calcular cuánto toma una tanda. */
const SECONDS_EACH = 20;

type Memory = Pick<Card, 'box' | 'due_on'>;
/**
 * again: no la supo; vuelve en la misma tanda y empieza de nuevo
 * hard: le costó; vuelve mañana y conserva lo que llevaba
 * good: la supo; se aleja un poco más cada vez
 */
export function answer({ box }: Memory, given: CardAnswer, today: LocalDate): Memory {
  if (given === 'again') return { box: 0, due_on: today };
  if (given === 'hard') return { box, due_on: addDays(today, 1) };
  return { box: Math.min(INTERVALS.length - 1, box + 1), due_on: addDays(today, INTERVALS[Math.min(box, INTERVALS.length - 1)]!) };
}

/** Las que tocan hoy. Las que no supo hace un momento van al final. */
export function dueCards<T extends Pick<Card, 'id' | 'due_on' | 'created_at' | 'updated_at'>>(cards: T[], seenToday: ReadonlySet<string>, today: LocalDate): T[] {
  const order = (c: T) => (seenToday.has(c.id) ? `1${c.updated_at}` : `0${c.due_on}${c.created_at}`);
  return cards.filter((c) => c.due_on <= today).sort((a, b) => (order(a) < order(b) ? -1 : 1));
}
export const minutesFor = (cards: number): number => Math.max(1, Math.round((cards * SECONDS_EACH) / 60));

/**
 * Una tarjeta por línea: «frase = significado». También sirve un tabulador, una barra
 * o un guion entre espacios, que es como salen de una hoja de cálculo o de unas notas.
 */
export function parseCards(text: string): { cards: { front: string; back: string }[]; skipped: number } {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const cards = lines.flatMap((line) => {
    const cut = /\s*[=\t|]\s*|\s+[-–—]\s+/.exec(line);
    const front = cut ? line.slice(0, cut.index).trim() : '';
    const back = cut ? line.slice(cut.index + cut[0].length).trim() : '';
    return front && back ? [{ front: front.slice(0, 300), back: back.slice(0, 500) }] : [];
  });
  return { cards, skipped: lines.length - cards.length };
}
