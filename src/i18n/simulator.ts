import type { Aim, Outcome, Span } from '../domain/simulator.ts';

const number = (n: number) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(n);
/** Aparte de `es.ts`: también los usa la página de venta, que no carga la app. */
export const simulator = {
  title: (minutes: number) => `Tu año con ${minutes} minutos`,
  note: 'Mueve el tiempo y mira a dónde llega algo pequeño que se repite.',
  aim: 'Qué quieres hacer',
  aims: { read: 'Leer', language: 'Idioma', move: 'Ejercicio', meditate: 'Meditar', create: 'Crear' } satisfies Record<Aim, string>,
  minutes: 'Minutos al día',
  each: (minutes: number) => `${minutes} min`,
  spans: { month: 'En 1 mes', half: 'En 6 meses', year: 'En 1 año' } satisfies Record<Span, string>,
  units: { read: 'páginas', language: 'palabras', move: 'km', meditate: 'respiraciones', create: 'palabras' } satisfies Record<Aim, string>,
  story: (aim: Aim, { hours, whole }: Outcome): string => {
    const time = `${number(hours)} horas`;
    if (aim === 'read') return whole ? `Al cabo del año, unos ${whole} libros y ${time} de lectura.` : `Al cabo del año, ${time} de lectura.`;
    if (aim === 'create') return whole ? `Al cabo del año, un borrador del largo de ${whole === 1 ? 'una novela corta' : `${whole} novelas cortas`}.` : `Al cabo del año, ${time} dedicadas a lo tuyo.`;
    return `Al cabo del año, ${time} ${{ language: 'de práctica', move: 'en movimiento', meditate: 'de calma' }[aim]}.`;
  },
  basis: {
    read: 'Estimado con 8 páginas cada 10 minutos y libros de 250.',
    language: 'Estimado con 5 palabras nuevas cada 10 minutos, contando lo que repasas.',
    move: 'Estimado caminando a 5 km por hora.',
    meditate: 'Estimado con 6 respiraciones por minuto.',
    create: 'Estimado con 15 palabras por minuto, sin corregir.',
  } satisfies Record<Aim, string>,
  start: (aim: Aim, minutes: number) => `Empezar: ${simulator.aims[aim].toLowerCase()} ${minutes} min al día`,
  number,
};
