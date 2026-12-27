import type { Routine } from '../domain/index.ts';

const steps = (...list: [title: string, minutes: number][]) => list.map(([title, minutes]) => ({ title, minutes, item_id: null }));

/**
 * Ejemplos para empezar. Se pueden cambiar o quitar.
 * `template` se guarda con los cambios de la persona: no renombrarlo.
 */
export const ROUTINES: readonly (Pick<Routine, 'name' | 'steps'> & { template: string })[] = [
  {
    template: 'morning', name: 'Mañana tranquila',
    steps: steps(['Toma un vaso de agua', 1], ['Estira el cuerpo', 3], ['Escribe lo importante de hoy', 2], ['Empieza por eso', 10]),
  },
  {
    template: 'start', name: 'Entrar en tarea',
    steps: steps(['Despeja la mesa', 2], ['Elige una sola cosa', 1], ['Avanza en ella', 25], ['Levántate y camina', 3]),
  },
  {
    template: 'night', name: 'Bajar el ritmo',
    steps: steps(['Guarda lo que quedó afuera', 5], ['Prepara lo de mañana', 5], ['Lee algo tranquilo', 10], ['Baja las luces y respira', 2]),
  },
];
