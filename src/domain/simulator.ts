/** «Tu año con 10 minutos»: a dónde llega algo pequeño que se repite. Son estimaciones, y la app dice con qué cuenta. */
export const AIMS = ['read', 'language', 'move', 'meditate', 'create'] as const;
export type Aim = (typeof AIMS)[number];
export const SIM = { min: 2, max: 60, start: 10 } as const;
/** Días de cada plazo: un mes, seis meses y un año. */
export const SPANS = { month: 30, half: 182, year: 365 } as const;
export type Span = keyof typeof SPANS;

/** Cuánto rinde un minuto. Prudente a propósito: que la realidad pueda ganarle. */
export const PACE = {
  /** 240 palabras por minuto y 300 por página. */
  pages: 0.8,
  /** Una palabra nueva cada dos minutos, contando lo que se repasa. */
  words: 0.5,
  /** A paso cómodo, 5 km por hora. */
  km: 5 / 60,
  /** Seis respiraciones por minuto, como en Respira. */
  breaths: 6,
  /** Un primer borrador, sin prisa. */
  written: 15,
} as const;
/** Páginas de un libro corriente y palabras de una novela corta. */
export const BOOK = 250;
export const NOVEL = 40_000;

export interface Outcome {
  hours: number;
  /** Lo que se acumula, en la unidad de ese objetivo. */
  main: number;
  /** Lo mismo en algo que se puede imaginar: libros, o partes de una novela. null si todavía no alcanza ni a uno. */
  whole: number | null;
}
const tidy = (n: number) => (n < 10 ? Math.round(n * 10) / 10 : n < 1000 ? Math.round(n) : Math.round(n / 10) * 10);

export function simulate(aim: Aim, minutes: number, span: Span): Outcome {
  const total = Math.min(SIM.max, Math.max(SIM.min, minutes)) * SPANS[span];
  const rate = { read: PACE.pages, language: PACE.words, move: PACE.km, meditate: PACE.breaths, create: PACE.written }[aim];
  const main = total * rate;
  const per = aim === 'read' ? BOOK : aim === 'create' ? NOVEL : null;
  const whole = per === null ? null : Math.floor(main / per);
  return { hours: tidy(total / 60), main: tidy(main), whole: whole || null };
}
