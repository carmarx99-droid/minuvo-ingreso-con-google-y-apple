import type { Activity, Pace, Outcome, PlanId, Span } from '../domain/simulator.ts';

const number = (n: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(n);
/** Va en medio de una frase: «Tocar guitarra» pasa a «tocar guitarra», y una sigla se queda como está. */
const inside = (name: string) => { const n = name.trim(); return /^\p{Lu}\p{Lu}/u.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); };
const minutesText = (n: number) => (n === 1 ? 'cada minuto' : `cada ${number(n)} minutos`);

/** Aparte de `es.ts`: también los usa la página de venta, que no carga la app. */
export const simulator = {
  title: (minutes: number) => `Tu año con ${minutes} minutos`,
  note: 'Escribe lo tuyo, mueve el tiempo y mira a dónde llega algo pequeño que se repite.',
  aim: 'Qué quieres hacer',
  plans: { own: 'Lo mío', read: 'Leer', language: 'Idioma' } satisfies Record<PlanId, string>,
  ask: '¿Qué te gustaría hacer un rato cada día?',
  askGuide: 'Cámbiale el nombre a tu gusto',
  example: 'Tocar guitarra',
  examples: 'Ejemplos para empezar',
  /** Para tocar y cambiar. Las que tienen una medida conocida ya la traen. */
  ideas: [
    { name: 'Tocar guitarra', measure: null },
    { name: 'Caminar', measure: { count: 5, every: 60, unit: 'km' } },
    { name: 'Meditar', measure: { count: 6, every: 1, unit: 'respiraciones' } },
    { name: 'Estar con mis hijos', measure: null },
    { name: 'Escribir', measure: { count: 15, every: 1, unit: 'palabras' } },
    { name: 'Dibujar', measure: { count: 1, every: 30, unit: 'dibujos' } },
    { name: 'Hacer ejercicio', measure: null },
    { name: 'Cocinar algo nuevo', measure: { count: 1, every: 60, unit: 'recetas' } },
    { name: 'Montar mi negocio', measure: null },
  ] satisfies Activity[] as Activity[],
  guides: {
    read: { name: 'Leer', measure: { count: 8, every: 10, unit: 'páginas' } },
    language: { name: 'Practicar otro idioma', measure: { count: 5, every: 10, unit: 'palabras' } },
  } satisfies Record<Exclude<PlanId, 'own'>, Activity>,
  minutes: 'Minutos al día',
  each: (minutes: number) => `${minutes} min`,
  spans: { month: 'En 1 mes', half: 'En 6 meses', year: 'En 1 año' } satisfies Record<Span, string>,
  unit: (measure: Pace | null) => measure?.unit ?? 'horas',
  story: (name: string, measure: Pace | null, { hours, main, books }: Outcome): string => {
    const time = `${number(hours)} horas`, what = inside(name);
    if (books) return `Al cabo del año, unos ${books} ${books === 1 ? 'libro' : 'libros'} y ${time} de lectura.`;
    if (!what) return `Al cabo del año, ${time} para lo que tú elijas.`;
    return measure ? `Al cabo del año, cerca de ${number(main)} ${measure.unit} y ${time} de ${what}.` : `Al cabo del año, ${time} de ${what}.`;
  },
  basis: (measure: Pace | null, books: boolean) => (measure
    ? `Estimado con ${number(measure.count)}${measure.count === 1 ? '' : ` ${measure.unit}`} ${minutesText(measure.every)}${books ? ' y libros de 250' : ''}.`
    : 'Solo cuenta el tiempo: esos minutos, todos los días.'),
  pace: 'Cambiar cómo se cuenta',
  paceAdd: 'Contarlo a mi manera',
  paceHint: 'Por ejemplo: 1 canción cada 60 minutos.',
  count: 'Cuántas',
  unitLabel: 'De qué',
  unitExample: 'canciones',
  every: 'Cada cuántos minutos',
  onlyHours: 'Contar solo horas',
  ready: 'Listo',
  reset: 'Volver a la guía',
  start: (name: string, minutes: number) => `Empezar: ${inside(name)} ${minutes} min al día`,
  inside,
  number,
};
