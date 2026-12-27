import type { LocalDate, Path, PathStep, PathStepDone, UUID } from './model.ts';

export const PATH_DAYS = 60;

export interface PathView {
  /** Cada paso, en orden, con el día en que se hizo. */
  steps: (PathStep & { done: LocalDate | null })[];
  /** El primero sin hacer; null si no queda ninguno. */
  next: (PathStep & { day: number }) | null;
  count: number;
  /** Ya hizo un paso hoy: el siguiente puede esperar a mañana. */
  doneToday: boolean;
  finished: boolean;
}
/**
 * Los pasos se reconocen por su `id`, no por su lugar: editar, mover o agregar no borra lo hecho.
 * No hay plazos: faltar un día, o diez, deja el camino donde estaba.
 */
export function pathView(path: Pick<Path, 'steps'> & { id: UUID | null }, done: Pick<PathStepDone, 'path_id' | 'step_id' | 'local_date'>[], today: LocalDate): PathView {
  const when = new Map(done.filter((d) => d.path_id === path.id).map((d) => [d.step_id, d.local_date]));
  const steps = path.steps.map((s) => ({ ...s, done: when.get(s.id) ?? null }));
  const at = steps.findIndex((s) => s.done === null);
  return {
    steps, next: at < 0 ? null : { ...steps[at]!, day: at + 1 },
    count: steps.filter((s) => s.done !== null).length,
    doneToday: steps.some((s) => s.done === today),
    finished: steps.length > 0 && at < 0,
  };
}

/** Todos los días piden lo mismo: se edita con un solo texto. */
export const isSameEveryDay = (steps: Pick<PathStep, 'title' | 'action' | 'why'>[]): boolean =>
  steps.length > 1 && steps.every((s) => s.title === steps[0]!.title && s.action === steps[0]!.action && s.why === steps[0]!.why);

/** Primero los que están en marcha, y de esos el que se movió más recientemente. */
export function sortPaths<T extends Pick<Path, 'steps' | 'started_on'> & { id: UUID | null }>(paths: T[], done: PathStepDone[], today: LocalDate): { active: T[]; rest: T[] } {
  const moved = (p: T) => done.reduce((max, d) => (d.path_id === p.id && d.local_date > max ? d.local_date : max), p.started_on ?? '');
  const on = (p: T) => p.started_on !== null && !pathView(p, done, today).finished;
  return { active: paths.filter(on).sort((a, b) => (moved(a) < moved(b) ? 1 : moved(a) > moved(b) ? -1 : 0)), rest: paths.filter((p) => !on(p)) };
}
