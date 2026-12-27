import type { LocalDate, Path, PathStepDone, UUID } from './model.ts';
import { pathView } from './paths.ts';

export const MEMORY_MAX = 500;

export interface Flower<T> {
  path: T & { id: UUID };
  /** El día del último paso. */
  on: LocalDate;
  days: number;
}
/** Una flor por camino terminado, de la primera a la última. Sale de lo hecho: no hay nada que otorgar ni que perder. */
export function flowersOf<T extends Pick<Path, 'steps' | 'name'> & { id: UUID | null }>(paths: readonly T[], done: PathStepDone[], today: LocalDate): Flower<T>[] {
  return paths.flatMap((path) => {
    const { id } = path;
    const view = pathView(path, done, today);
    if (id === null || !view.finished) return [];
    const on = view.steps.reduce<LocalDate>((max, s) => (s.done !== null && s.done > max ? s.done : max), '');
    return [{ path: { ...path, id }, on, days: view.steps.length }];
  }).sort((a, b) => (a.on !== b.on ? (a.on < b.on ? -1 : 1) : a.path.id < b.path.id ? -1 : 1));
}
