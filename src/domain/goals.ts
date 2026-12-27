import { daysBetween } from './dates.ts';
import type { PlantSize } from './focus.ts';
import type { Goal, GoalStep, ItemLog, LocalDate } from './model.ts';

export const GOAL_STEPS = 30;

export interface GoalView {
  /** Lo que lleva: lo sumado a mano más las veces que hizo el hábito. null si no se mide con un número. */
  value: number | null;
  /** De 0 a 1; null si todavía no hay cómo medirla. */
  ratio: number | null;
  stepsDone: number;
  next: GoalStep | null;
  /** Ya llegó al número o dio todos los pasos, y falta que la persona lo diga. */
  ready: boolean;
  /** Lo que falta para el número. */
  left: number;
  /** Días hasta la fecha; negativo si ya pasó, null si no tiene. */
  daysLeft: number | null;
  /** Cuánto por semana haría falta para llegar a tiempo; null si no aplica. */
  perWeek: number | null;
}

/** Evita que 0,1 + 0,2 muestre un número larguísimo. */
export const tidyNumber = (n: number): number => Math.round(n * 100) / 100;

export function goalView(goal: Pick<Goal, 'target' | 'amount' | 'habit_id' | 'counts_from' | 'steps' | 'due_on' | 'achieved_on'>, logs: Pick<ItemLog, 'item_id' | 'local_date'>[], today: LocalDate): GoalView {
  const { target, steps } = goal;
  const times = goal.habit_id === null ? 0 : logs.filter((l) => l.item_id === goal.habit_id && (goal.counts_from === null || l.local_date >= goal.counts_from)).length;
  const value = target === null ? null : Math.max(0, tidyNumber(goal.amount + times));
  const stepsDone = steps.filter((s) => s.done_on !== null).length;
  // Con número, manda el número; los pasos solo acompañan.
  const ratio = target !== null && value !== null ? Math.min(1, value / target) : steps.length ? stepsDone / steps.length : null;
  const left = target === null ? 0 : Math.max(0, tidyNumber(target - (value ?? 0)));
  const daysLeft = goal.due_on === null ? null : daysBetween(today, goal.due_on);
  const open = goal.achieved_on === null;
  return {
    value, ratio: open ? ratio : 1, stepsDone, next: steps.find((s) => s.done_on === null) ?? null,
    ready: open && ratio === 1, left, daysLeft,
    perWeek: open && left > 0 && daysLeft !== null && daysLeft >= 7 ? Math.ceil(left / (daysLeft / 7)) : null,
  };
}
/** La planta de una meta: brota con el primer avance y florece al llegar. */
export const goalSize = (ratio: number | null): PlantSize => (ratio === null ? 0 : ratio >= 1 ? 5 : Math.min(4, Math.floor(ratio * 5)) as PlantSize);

/** Primero las que siguen, en el orden de la persona; después las logradas, desde la más reciente. */
export function sortGoals<T extends Pick<Goal, 'achieved_on' | 'position'>>(goals: T[]): { open: T[]; achieved: T[] } {
  return {
    open: goals.filter((g) => g.achieved_on === null).sort((a, b) => a.position - b.position),
    achieved: goals.filter((g) => g.achieved_on !== null).sort((a, b) => (a.achieved_on! < b.achieved_on! ? 1 : a.achieved_on === b.achieved_on ? a.position - b.position : -1)),
  };
}
