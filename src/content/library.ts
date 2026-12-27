import type { Energy } from '../domain/index.ts';

export interface Idea {
  title: string;
  micro: string;
  energy: Energy;
}
export interface IdeaArea {
  id: string;
  label: string;
  ideas: Idea[];
}
const i = (title: string, micro: string, energy: Energy = 'medium'): Idea => ({ title, micro, energy });

/** La primera idea de cada área es la que se propone al empezar: se puede hacer sin preparar nada. */
export const LIBRARY: IdeaArea[] = [
  { id: 'cuerpo', label: 'Mover el cuerpo', ideas: [
    i('Estirar 5 minutos', 'Estira los brazos y respira tres veces', 'low'),
    i('Beber agua', 'Toma tres sorbos de agua', 'low'),
    i('Caminar 20 minutos', 'Ponte los zapatos y sal a la puerta'),
    i('Entrenar', 'Haz 5 sentadillas', 'high'),
    i('Dormir a tiempo', 'Pon a cargar el teléfono lejos de la cama', 'low'),
  ] },
  { id: 'mente', label: 'Bajar el ruido', ideas: [
    i('Meditar 5 minutos', 'Cierra los ojos y respira lento diez veces', 'low'),
    i('Escribir un diario', 'Escribe una frase sobre hoy', 'low'),
    i('Leer 10 páginas', 'Lee una página'),
    i('Salir al sol', 'Asómate a la ventana un minuto', 'low'),
  ] },
  { id: 'estudio', label: 'Avanzar en algo', ideas: [
    i('Avanzar mi proyecto', 'Abre el archivo y escribe una línea', 'high'),
    i('Repasar apuntes', 'Lee el último párrafo que escribiste'),
    i('Estudiar otro idioma', 'Di tres palabras en voz alta'),
    i('Planear mañana', 'Anota una sola cosa para mañana', 'low'),
  ] },
  { id: 'casa', label: 'Poner orden', ideas: [
    i('Ordenar 10 minutos', 'Guarda tres cosas que tengas cerca', 'low'),
    i('Tender la cama', 'Estira la cobija', 'low'),
    i('Anotar gastos', 'Anota el último gasto que recuerdes', 'low'),
  ] },
  { id: 'crear', label: 'Crear', ideas: [
    i('Dibujar', 'Dibuja un círculo y conviértelo en algo'),
    i('Tocar un instrumento', 'Afina y toca un acorde'),
    i('Escribir 200 palabras', 'Escribe la primera frase que se te ocurra', 'high'),
    i('Tomar fotos', 'Toma una foto de lo que tienes enfrente', 'low'),
  ] },
  { id: 'personas', label: 'Conectar', ideas: [
    i('Escribirle a alguien', 'Manda un «¿cómo vas?» a una persona', 'low'),
    i('Agradecer 3 cosas', 'Piensa en una cosa buena de hoy', 'low'),
    i('Orar', 'Haz una oración corta', 'low'),
    i('Llamar a alguien', 'Busca su contacto y marca'),
  ] },
];

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const KNOWN = new Map(LIBRARY.flatMap((a) => a.ideas).map((x) => [plain(x.title), x.micro]));

const HINTS: [RegExp, string][] = [
  [/\b(leer|lectura|libro)/, 'Lee una página'],
  [/\b(ingles|idioma|frances|vocabulario|palabras)/, 'Di tres palabras en voz alta'],
  [/\b(gym|gimnasio|entren|ejercicio|pesas|correr|trotar)/, 'Ponte la ropa y haz 5 sentadillas'],
  [/\b(caminar|pasear)/, 'Ponte los zapatos y sal a la puerta'],
  [/\b(estudi|repas|examen|curso|clase|tarea)/, 'Abre el material y lee un párrafo'],
  [/\b(escrib|informe|ensayo|redact|manuscrito)/, 'Abre el documento y escribe una frase'],
  [/\b(guitarra|piano|instrumento|cantar|musica)/, 'Toca o canta durante un minuto'],
  [/\b(orden|limpi|lavar|cuarto|cocina|escritorio)/, 'Guarda tres cosas'],
  [/\b(agua|hidrat)/, 'Toma tres sorbos'],
  [/\b(medit|respir)/, 'Respira lento diez veces'],
  [/\b(orar|oracion|rezar|biblia)/, 'Haz una oración corta'],
  [/\b(dormir|sueno|acostar)/, 'Pon a cargar el teléfono lejos de la cama'],
  [/\b(pantalla|celular|telefono)/, 'Deja el teléfono en otro cuarto dos minutos'],
  [/\b(llamar|escribirle|correo|mensaje|responder)/, 'Abre la conversación y escribe el saludo'],
  [/\b(dibuj|pintar|disen)/, 'Haz un trazo y sigue un minuto'],
  [/\b(comprar|pagar|tramite|cita)/, 'Abre la página o busca el número'],
];
export const DEFAULT_MICRO = 'Hazlo solo dos minutos y para ahí';

/** Propone la versión de dos minutos para que nadie se quede en blanco. Siempre se puede editar. */
export function suggestMicro(title: string): string {
  const t = plain(title);
  return KNOWN.get(t) ?? HINTS.find(([re]) => re.test(t))?.[1] ?? DEFAULT_MICRO;
}
