import { daysBetween } from './dates.ts';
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

/** Un camino propio nace con el mismo paso todos los días; se va afinando mientras se camina. */
export const sow = (step: string, days: number): { title: string; action: string; why: string }[] =>
  Array.from({ length: Math.min(PATH_DAYS, Math.max(1, Math.round(days))) }, () => ({ title: step.trim(), action: '', why: '' }));

/**
 * Cambia lo que sigue: el paso `id` y los que vienen después mientras pidan lo mismo.
 * Lo ya hecho no se toca, y en un camino con días distintos cambia solo ese día.
 */
export function reword(steps: readonly PathStep[], id: string, title: string, done: ReadonlySet<string>): PathStep[] {
  const from = steps.findIndex((s) => s.id === id), was = steps[from], text = title.trim();
  if (!was || !text) return [...steps];
  const same = (s: PathStep) => s.title === was.title && s.action === was.action && s.why === was.why;
  const end = steps.findIndex((s, i) => i > from && !same(s));
  return steps.map((s, i) => (i >= from && (end < 0 || i < end) && !done.has(s.id) ? { ...s, title: text } : s));
}

/** El tamaño de la flor que espera al final: un camino más largo da una más grande. De 0,65 con 7 días a 1,5 con 46 o más. */
export const flowerFor = (days: number): number => Math.min(1.5, 0.5 + days / 46);

/** Pasó más de un día sin un paso: se le recibe sin contarle los días. */
export function waited({ started_on }: Pick<Path, 'started_on'>, { steps, next }: PathView, today: LocalDate): boolean {
  if (started_on === null || !next) return false;
  const last = steps.reduce<LocalDate>((max, s) => (s.done !== null && s.done > max ? s.done : max), started_on);
  return daysBetween(last, today) > 1;
}

/** Los pasos seguidos que piden lo mismo, juntos: treinta filas iguales no dicen nada. */
export function stretches<T extends Pick<PathStep, 'title' | 'action' | 'why'>>(steps: readonly T[]): { from: number; steps: T[] }[] {
  const out: { from: number; steps: T[] }[] = [];
  steps.forEach((s, i) => {
    const last = out.at(-1), one = last?.steps[0];
    if (last && one && one.title === s.title && one.action === s.action && one.why === s.why) last.steps.push(s);
    else out.push({ from: i + 1, steps: [s] });
  });
  return out;
}
