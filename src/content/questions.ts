import { NEXT_QUESTION, type ReviewQuestion } from '../domain/index.ts';

/** Las preguntas de la revisión semanal al empezar. La persona las cambia, quita o agrega. No renombrar los `id`. */
export const QUESTIONS: ReviewQuestion[] = [
  { id: 'good', text: '¿Qué salió bien esta semana?' },
  { id: 'hard', text: '¿Qué te costó más, y qué lo hizo difícil?' },
  { id: 'learned', text: '¿Qué aprendiste de ti?' },
  { id: NEXT_QUESTION, text: '¿Cuál es la única cosa que vas a cambiar la próxima semana?' },
];
