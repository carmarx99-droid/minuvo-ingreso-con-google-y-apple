import { addDays, daysBetween, weekdayOf } from './dates.ts';
import type { PlantSize } from './focus.ts';
import type { CardReview, DayState, FocusSession, Habit, Item, ItemLog, LocalDate, PathStepDone, UUID } from './model.ts';
import { roleOn } from './schedule.ts';

/**
 * Lo que resume Progreso. Las filas borradas no vienen, salvo en `allItems`:
 * quitar un hábito no borra lo que ya se hizo con él.
 */
export interface Past {
  allItems: Item[];
  logs: ItemLog[];
  days: DayState[];
  sessions: FocusSession[];
  pathSteps: PathStepDone[];
  reviews: CardReview[];
}
/** Lo mismo, ordenado por día para no recorrerlo todo 366 veces. */
export interface Index {
  habits: Habit[];
  done: ReadonlyMap<LocalDate, ReadonlySet<UUID>>;
  days: ReadonlyMap<LocalDate, DayState>;
  /** Primer día del que se sabe algo; null si todavía nada. */
  first: LocalDate | null;
}
const NONE: ReadonlySet<UUID> = new Set();
const mean = (list: number[]): number => list.reduce((a, b) => a + b, 0) / list.length;

export function indexPast({ allItems, logs, days }: Pick<Past, 'allItems' | 'logs' | 'days'>): Index {
  const done = new Map<LocalDate, Set<UUID>>();
  for (const l of logs) done.set(l.local_date, (done.get(l.local_date) ?? new Set()).add(l.item_id));
  const habits = allItems.filter((i) => i.kind === 'habit');
  const starts = habits.filter((h) => h.deleted_at === null).flatMap((h) => h.history[0]?.from ?? []);
  const all = [...done.keys(), ...days.map((d) => d.local_date), ...starts].sort();
  return { habits, done, days: new Map(days.map((d) => [d.local_date, d])), first: all[0] ?? null };
}

/* ---------- Un día ---------- */
export interface DayScore {
  done: number;
  /** Los que tocaban, más los hechos sin que tocaran. */
  planned: number;
  /** De 0 a 1; null si no había nada que cumplir o eligió descansar. */
  ratio: number | null;
  /** Con energía baja o en descanso, uno solo ya completa el día. */
  light: boolean;
}
/** Un hábito quitado cuenta solo los días en que se hizo. */
export function scoreOf(p: Index, day: LocalDate): DayScore {
  const marks = p.done.get(day) ?? NONE;
  const state = p.days.get(day);
  const done = p.habits.filter((h) => marks.has(h.id)).length;
  const planned = done + p.habits.filter((h) => h.deleted_at === null && !marks.has(h.id) && roleOn(h, day) === 'planned').length;
  const rested = state?.rested ?? false;
  const light = rested || state?.energy === 'low';
  const none = planned === 0 || (rested && done === 0);
  return { done, planned, light, ratio: none ? null : Math.min(1, done / (light ? 1 : planned)) };
}

/* ---------- Tu semana en un minuto ---------- */
/** El lunes de esa semana. */
export const weekStart = (day: LocalDate): LocalDate => addDays(day, -((weekdayOf(day) + 6) % 7));

export interface HabitWeek {
  habit: Habit;
  /** De lunes a domingo. */
  on: boolean[];
  done: number;
  planned: number;
}
export interface WeekView {
  from: LocalDate;
  to: LocalDate;
  /** Todavía no termina: los números van hasta hoy. */
  open: boolean;
  days: { day: LocalDate; actions: number; mood: number | null; rested: boolean; future: boolean }[];
  /** Hábitos y tareas. */
  actions: number;
  activeDays: number;
  /** Minutos completos de cada sesión, como en el invernadero. */
  focus: number;
  sessions: FocusSession[];
  breaths: number;
  pathSteps: number;
  reviewed: number;
  /** Promedio de 1 a 5 y en cuántos cierres. */
  mood: { mean: number; days: number } | null;
  energy: { mean: number; days: number } | null;
  good: { day: LocalDate; text: string }[];
  /** El hábito que más días hizo. */
  top: HabitWeek | null;
  /** Uno que pidió más de lo que la semana daba. Es una sugerencia, no un regaño. */
  tight: HabitWeek | null;
  empty: boolean;
}

export function weekView(past: Past, p: Index, from: LocalDate, today: LocalDate): WeekView {
  const to = addDays(from, 6);
  const here = (x: { local_date: LocalDate }) => x.local_date >= from && x.local_date <= to;
  const logs = past.logs.filter(here);
  const states = past.days.filter(here).sort((a, b) => (a.local_date < b.local_date ? -1 : 1));
  const sessions = past.sessions.filter(here);
  const work = sessions.filter((s) => s.kind !== 'breathe').sort((a, b) => (a.started_at < b.started_at ? -1 : 1));
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(from, i);
    const state = p.days.get(day);
    return { day, actions: p.done.get(day)?.size ?? 0, mood: state?.mood ?? null, rested: state?.rested ?? false, future: day > today };
  });
  const habits = p.habits.map((habit): HabitWeek => {
    const on = days.map(({ day }) => p.done.get(day)?.has(habit.id) ?? false);
    const done = on.filter(Boolean).length;
    const missed = days.filter(({ day }) =>
      day < today && !p.done.get(day)?.has(habit.id) && habit.deleted_at === null && roleOn(habit, day) === 'planned' &&
      !p.days.get(day)?.rested && p.days.get(day)?.energy !== 'low').length;
    return { habit, on, done, planned: done + missed };
  });
  const share = (h: HabitWeek) => h.done / h.planned;
  const top = habits.filter((h) => h.done >= 2).sort((a, b) => b.done - a.done || share(b) - share(a) || a.habit.position - b.habit.position)[0] ?? null;
  const tight = habits.filter((h) => h.habit.deleted_at === null && h.habit.paused_at === null && h.planned >= 3 && share(h) < 0.5)
    .sort((a, b) => share(a) - share(b) || b.planned - a.planned || a.habit.position - b.habit.position)[0] ?? null;
  const average = (list: number[]) => (list.length ? { mean: mean(list), days: list.length } : null);
  const view = {
    from, to, open: today <= to, days,
    actions: logs.length, activeDays: days.filter((d) => d.actions > 0).length,
    focus: work.reduce((n, s) => n + Math.floor(s.done_seconds / 60), 0), sessions: work, breaths: sessions.length - work.length,
    pathSteps: past.pathSteps.filter(here).length, reviewed: past.reviews.filter(here).length,
    mood: average(states.flatMap((d) => d.mood ?? [])), energy: average(states.flatMap((d) => d.closing_energy ?? [])),
    good: states.flatMap((d) => d.good_things.map((text) => ({ day: d.local_date, text }))),
    top, tight,
  };
  return { ...view, empty: !view.actions && !sessions.length && !view.pathSteps && !view.reviewed && !view.mood && !view.good.length };
}

/** Algo pasó en la semana que empieza ese lunes. */
export const hadLife = (past: Past, from: LocalDate) => {
  const to = addDays(from, 6);
  return [past.logs, past.sessions, past.pathSteps, past.reviews, past.days.filter((d) => d.mood !== null)]
    .some((rows) => rows.some((r) => r.local_date >= from && r.local_date <= to));
};
/** Lunes y martes se mira la semana que terminó; desde el miércoles, la que va corriendo. */
export function featuredWeek(past: Past, today: LocalDate): LocalDate {
  const now = weekStart(today);
  const last = addDays(now, -7);
  const early = daysBetween(now, today) < 2;
  return hadLife(past, last) && (early || !hadLife(past, now)) ? last : now;
}

/* ---------- Tu año en píxeles ---------- */
/** El ánimo, todos los hábitos juntos, o uno por su identificador. */
export type YearView = 'mood' | 'all' | { habit: UUID };
/**
 * value: hay color · none: se podía y no se marcó · rest: descanso elegido · off: no tocaba
 * free: se ofrecía sin exigirse · before: antes de empezar · future: no ha llegado
 */
export type PixelKind = 'value' | 'none' | 'rest' | 'off' | 'free' | 'before' | 'future';
export interface Pixel {
  day: LocalDate;
  kind: PixelKind;
  /** Color de 1 a 5; 0 si no hay. */
  level: 0 | 1 | 2 | 3 | 4 | 5;
  /** Ánimo de 1 a 5, o parte cumplida de 0 a 1. null si ese día no entra en el promedio. */
  value: number | null;
}
export const yearOf = (day: LocalDate): number => Number(day.slice(0, 4));

export function pixelOf(p: Index, view: YearView, day: LocalDate, today: LocalDate): Pixel {
  const blank = (kind: PixelKind, value: number | null = null): Pixel => ({ day, kind, level: 0, value });
  if (day > today) return blank('future');
  if (typeof view === 'object') {
    const habit = p.habits.find((h) => h.id === view.habit);
    if (p.done.get(day)?.has(view.habit)) return { day, kind: 'value', level: 5, value: 1 };
    if (!habit || day < (habit.history[0]?.from ?? day)) return blank('before');
    const role = roleOn(habit, day);
    if (role !== 'planned') return blank(role);
    if (p.days.get(day)?.rested) return blank('rest');
    return blank('none', day === today ? null : 0); // hoy no resta mientras no termine
  }
  if (p.first === null || day < p.first) return blank('before');
  if (view === 'mood') {
    const mood = p.days.get(day)?.mood ?? null;
    return mood === null ? blank('none') : { day, kind: 'value', level: mood as Pixel['level'], value: mood };
  }
  const { ratio } = scoreOf(p, day);
  if (ratio === null) return blank(p.days.get(day)?.rested ? 'rest' : 'off');
  if (ratio === 0) return blank('none', day === today ? null : 0);
  return { day, kind: 'value', level: Math.ceil(ratio * 5 - 1e-9) as Pixel['level'], value: ratio };
}
export function pixelsOf(p: Index, view: YearView, year: number, today: LocalDate): Pixel[] {
  const start = `${year}-01-01`;
  return Array.from({ length: daysBetween(start, `${year + 1}-01-01`) }, (_, i) => pixelOf(p, view, addDays(start, i), today));
}

export interface PixelSum {
  /** Días con color. */
  count: number;
  /** Días que entran en el promedio. */
  of: number;
  mean: number | null;
}
export function sumPixels(pixels: Pixel[]): PixelSum {
  const values = pixels.flatMap((x) => x.value ?? []);
  return { count: pixels.filter((x) => x.kind === 'value').length, of: values.length, mean: values.length ? mean(values) : null };
}

/* ---------- Qué va con tus días buenos ---------- */
/** Días que hacen falta con el hábito y sin él. Con menos, casi siempre aparece una diferencia por azar. */
export const EACH_SIDE = 14;
/** Hasta dónde mira. */
export const PATTERN_DAYS = 365;
/** Una diferencia más chica que esto, en la escala de 1 a 5, no vale la pena contarla. */
export const WORTH = 0.3;
/** Probabilidad de contar algo falso, repartida entre todos los hábitos que se comparan. */
const ERROR = 0.05;

interface Side { n: number; mean: number }
export interface Compared {
  habit: Habit;
  with: Side;
  without: Side;
  /** Ánimo con el hábito menos ánimo sin él. */
  diff: number;
}
export interface GoodDays {
  /** Lo que se puede decir, de lo más marcado a lo menos. */
  found: Compared[];
  /** Hay días de sobra y no se ve una relación clara. */
  unclear: Compared[];
  /** Falta reunir días de alguno de los dos lados. */
  waiting: { habit: Habit; with: number; without: number }[];
}

/** Cuántas desviaciones dejan esa probabilidad en una sola cola. Abramowitz y Stegun, 26.2.23. */
function deviations(tail: number): number {
  const t = Math.sqrt(-2 * Math.log(tail));
  return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t ** 3);
}
const spread = (list: number[], m: number) => list.reduce((s, x) => s + (x - m) ** 2, 0);
/** Cuánto se parece cada día al anterior, de 0 a 1. Los días que faltan no cuentan. */
function carry(points: { at: number; x: number }[]): number {
  const m = mean(points.map((q) => q.x));
  const total = spread(points.map((q) => q.x), m) / points.length;
  const pairs = points.flatMap((q, i) => (i > 0 && points[i - 1]!.at === q.at - 1 ? [(q.x - m) * (points[i - 1]!.x - m)] : []));
  return total === 0 || pairs.length < 10 ? 0 : Math.min(0.9, Math.max(0, mean(pairs) / total));
}

/**
 * Compara el ánimo de los días con cada hábito y sin él. Solo entran días con el cierre hecho
 * en los que el hábito se ofrecía y no hubo descanso.
 * Habla cuando la diferencia es más grande de lo que daría el azar: prueba de Welch, repartida entre
 * los hábitos comparados y más exigente si ánimo y hábito vienen por rachas.
 */
export function goodDays(p: Index, today: LocalDate): GoodDays {
  const since = addDays(today, -PATTERN_DAYS);
  const moods = [...p.days.values()].filter((d) => d.mood !== null && d.local_date > since && d.local_date <= today)
    .sort((a, b) => (a.local_date < b.local_date ? -1 : 1));
  const sides = p.habits.filter((h) => h.deleted_at === null).map((habit) => {
    const points = moods.flatMap((d) => {
      const on = p.done.get(d.local_date)?.has(habit.id) ?? false;
      return on || (!d.rested && roleOn(habit, d.local_date) !== 'off') ? [{ at: daysBetween(since, d.local_date), on, mood: d.mood! }] : [];
    });
    return { habit, points, a: points.filter((q) => q.on).map((q) => q.mood), b: points.filter((q) => !q.on).map((q) => q.mood) };
  });
  const enough = sides.filter((s) => s.a.length >= EACH_SIDE && s.b.length >= EACH_SIDE);
  const result: GoodDays = {
    found: [], unclear: [],
    waiting: sides.filter((s) => !enough.includes(s)).map((s) => ({ habit: s.habit, with: s.a.length, without: s.b.length }))
      .sort((x, y) => Math.min(y.with, EACH_SIDE) + Math.min(y.without, EACH_SIDE) - Math.min(x.with, EACH_SIDE) - Math.min(x.without, EACH_SIDE)),
  };
  for (const { habit, points, a, b } of enough) {
    const [ma, mb] = [mean(a), mean(b)];
    // Si los días buenos y el hábito vienen por rachas, hay menos información de la que parece.
    const r = carry(points.map((q) => ({ at: q.at, x: q.mood }))) * carry(points.map((q) => ({ at: q.at, x: Number(q.on) })));
    const real = (1 - r) / (1 + r);
    const [va, vb] = [spread(a, ma) / (a.length - 1) / (a.length * real), spread(b, mb) / (b.length - 1) / (b.length * real)];
    const freedom = va + vb === 0 ? 1 : (va + vb) ** 2 / (va ** 2 / (a.length * real - 1) + vb ** 2 / (b.length * real - 1));
    const z = deviations(ERROR / enough.length / 2);
    const needed = z + (z ** 3 + z) / (4 * freedom) + (5 * z ** 5 + 16 * z ** 3 + 3 * z) / (96 * freedom ** 2); // t de Student
    const diff = ma - mb;
    const row = { habit, with: { n: a.length, mean: ma }, without: { n: b.length, mean: mb }, diff };
    (Math.abs(diff) >= WORTH && Math.abs(diff) > needed * Math.sqrt(va + vb) ? result.found : result.unclear).push(row);
  }
  result.found.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
  return result;
}

/* ---------- Tu ritmo por día ---------- */
export const RHYTHM_WEEKS = 12;
/** Antes de cuatro semanas un solo día raro cambia el resultado. */
export const RHYTHM_READY = 4;
const LEAD = 0.1;
const SAME = 0.02;
export interface Rhythm {
  /** De lunes a domingo. `mean` es la parte cumplida, de 0 a 1. */
  days: { weekday: number; mean: number | null; n: number }[];
  /** Uno o dos días que de verdad se separan del resto; vacío si la semana es pareja. */
  best: number[];
  /** Días que faltan para poder nombrarlo; 0 si ya se puede. */
  left: number;
}
/** Va hasta ayer: el día de hoy todavía no termina. */
export function rhythm(p: Index, today: LocalDate): Rhythm {
  const found = new Map<number, number[]>();
  for (let i = 1; i <= RHYTHM_WEEKS * 7; i++) {
    const day = addDays(today, -i);
    if (p.first === null || day < p.first) break;
    const { ratio } = scoreOf(p, day);
    if (ratio !== null) found.set(weekdayOf(day), [...(found.get(weekdayOf(day)) ?? []), ratio]);
  }
  const days = [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const list = found.get(weekday) ?? [];
    return { weekday, mean: list.length ? mean(list) : null, n: list.length };
  });
  const left = Math.max(0, RHYTHM_READY * 7 - (p.first === null ? 0 : daysBetween(p.first, today)));
  const solid = days.flatMap((d) => (d.mean !== null && d.n >= RHYTHM_READY ? [{ weekday: d.weekday, mean: d.mean }] : []));
  const max = Math.max(...solid.map((d) => d.mean));
  const [top, rest] = [solid.filter((d) => max - d.mean <= SAME), solid.filter((d) => max - d.mean > SAME)];
  const clear = left === 0 && top.length <= 2 && rest.length > 0 && max - mean(rest.map((d) => d.mean)) >= LEAD;
  return { days, best: clear ? top.map((d) => d.weekday) : [], left };
}

/* ---------- En quién te estás convirtiendo ---------- */
export const IDENTITY_MAX = 60;
/** «que lee», «Que lee.» y «alguien que lee» quedan iguales. Vacío: sin identidad. */
export function tidyIdentity(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ').replace(/[.\s]+$/, '');
  return (/^que\s/i.test(clean) ? `alguien ${clean.charAt(0).toLowerCase()}${clean.slice(1)}` : clean).slice(0, IDENTITY_MAX);
}
const keyOf = (text: string) => tidyIdentity(text).toLowerCase();
export const sameIdentity = (a: string | null, b: string | null): boolean => a !== null && b !== null && keyOf(a) === keyOf(b);

export interface Identity {
  name: string;
  /** Cada vez que hizo uno de sus hábitos, desde siempre. Solo sube. */
  votes: number;
  /** Los de los últimos 30 días. */
  recent: number;
  /** Los que siguen activos. Un hábito quitado conserva sus votos. */
  habits: Habit[];
}
export function identitiesOf({ allItems, logs }: Pick<Past, 'allItems' | 'logs'>, today: LocalDate): Identity[] {
  const since = addDays(today, -30);
  const groups = new Map<string, Identity>();
  for (const h of allItems) {
    if (h.kind !== 'habit' || !h.identity) continue;
    const mine = logs.filter((l) => l.item_id === h.id);
    const g = groups.get(keyOf(h.identity)) ?? { name: h.identity, votes: 0, recent: 0, habits: [] };
    groups.set(keyOf(h.identity), {
      ...g, votes: g.votes + mine.length, recent: g.recent + mine.filter((l) => l.local_date > since).length,
      habits: h.deleted_at === null ? [...g.habits, h] : g.habits,
    });
  }
  return [...groups.values()].sort((a, b) => b.votes - a.votes);
}
const VOTES = [0, 7, 21, 50, 100, 200] as const;
/** Cómo se dibuja: crece con los votos y nunca se encoge. */
export const votesSize = (votes: number): PlantSize => VOTES.findLastIndex((n) => votes >= n) as PlantSize;
