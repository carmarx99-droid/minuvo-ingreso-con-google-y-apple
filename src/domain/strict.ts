import { addDays, daysBetween, localDateOf } from './dates.ts';
import type { Commitment, Habit, Instant, Item, ItemLog, LocalDate, ScheduleStep, UUID } from './model.ts';
import { roleOn } from './schedule.ts';

/**
 * Modo Estricto: un compromiso firmado por un número de días. Aquí están todas sus reglas.
 * Se juzga el día, nunca a la persona. Fuera del reto nada de esto se usa.
 */

/** Con Plus, cuando quiera y las veces que quiera. */
export const TERMS = [7, 30, 60, 90] as const;
export type Term = (typeof TERMS)[number];
/** Sin Plus, este y una sola vez. */
export const TRIAL_DAYS = 7;
/** Desde que escribe la frase hasta que el reto termina. */
export const QUIT_WAIT = 24 * 3_600_000;
/** Cuánto se mantiene el botón para firmar. */
export const SIGN_HOLD = 3000;
/** Un día de emergencia cada tantos días. */
export const EMERGENCY_EVERY = 14;
/** Quitar algo recién escrito es corregir, no saltárselo. */
const OOPS = 20_000;

type Row = Pick<Commitment, 'starts_on' | 'days' | 'time_zone' | 'quit_asked_at' | 'closed_at'>;
/** waiting: firmado, empieza mañana · active: en curso · done: llegó al final · quit: salió antes. */
export type Stage = 'waiting' | 'active' | 'done' | 'quit';

/** El primer día después del reto. */
export const endOf = (c: Pick<Commitment, 'starts_on' | 'days'>): LocalDate => addDays(c.starts_on, c.days);
/** Cuándo se cumple la espera para salir. */
export const quitsAt = (c: Pick<Commitment, 'quit_asked_at'>): Instant | null =>
  c.quit_asked_at === null ? null : new Date(Date.parse(c.quit_asked_at) + QUIT_WAIT).toISOString();

export function stageOf(c: Row, now: Instant, today: LocalDate): Stage {
  if (today < c.starts_on) return 'waiting';
  const quit = quitsAt(c);
  // Si el último día llega antes de que se cumpla la espera, el reto terminó completo.
  if (quit !== null && quit <= now && localDateOf(quit, c.time_zone) < endOf(c)) return 'quit';
  return today >= endOf(c) ? 'done' : 'active';
}

/** El que manda ahora: el que corre o espera, o uno terminado cuyo resultado falta ver. */
export function currentOf<C extends Commitment>(list: readonly C[], now: Instant, today: LocalDate): { pact: C; stage: Stage } | null {
  const open = list.filter((c) => c.deleted_at === null && c.closed_at === null).sort((a, b) => (a.starts_on < b.starts_on ? 1 : -1));
  const staged = open.map((pact) => ({ pact, stage: stageOf(pact, now, today) }));
  return staged.find((x) => x.stage === 'active') ?? staged.find((x) => x.stage === 'waiting') ?? staged[0] ?? null;
}

/** La prueba lleva un identificador que sale de la persona (uuid v5); los retos de 7 días firmados con Plus, uno al azar. */
export const isTrial = (c: Pick<Commitment, 'id' | 'days'>): boolean => c.days === TRIAL_DAYS && c.id[14] === '5';
export const trialUsed = (list: readonly Pick<Commitment, 'id' | 'days' | 'deleted_at'>[]): boolean => list.some((c) => isTrial(c) && c.deleted_at === null);
/** Todos piden una compra: la semana de regalo no los abre. Sin ella, solo la prueba, una vez. */
export const maySign = (days: number, plus: boolean, list: readonly Pick<Commitment, 'id' | 'days' | 'deleted_at'>[]): boolean =>
  (plus ? (TERMS as readonly number[]).includes(days) : days === TRIAL_DAYS && !trialUsed(list));

/** «Día 12»: 1 es el primero. */
export const dayNumber = (c: Pick<Commitment, 'starts_on' | 'days'>, day: LocalDate): number => Math.min(c.days, Math.max(1, daysBetween(c.starts_on, day) + 1));

/** El primer día que todavía no se puede juzgar. */
export function openDayOf(c: Row, stage: Stage, today: LocalDate): LocalDate {
  if (stage === 'done') return endOf(c);
  if (stage === 'quit') return localDateOf(quitsAt(c)!, c.time_zone);
  return stage === 'waiting' ? c.starts_on : today;
}

// ---------- Lo de cada día ----------

export interface Duty {
  item: Item;
  done: boolean;
  /** Se hizo, pero otro día: el día sigue fallado. */
  late: LocalDate | null;
}
/** kept: todo hecho · failed: faltó algo · free: no había nada programado. */
export type Verdict = 'kept' | 'failed' | 'free';

type Logs = Map<UUID, LocalDate[]>;
/**
 * Los días de emergencia: los que tienen algo hecho en su versión corta. No se guardan aparte, salen de las marcas.
 * Uno que llegue antes de tiempo, por ejemplo desde otro teléfono, no vale.
 */
export function emergenciesOf(c: Pick<Commitment, 'starts_on' | 'days'>, logs: readonly ItemLog[]): LocalDate[] {
  const short = logs.filter((l) => l.deleted_at === null && l.level === 'micro' && l.local_date >= c.starts_on && l.local_date < endOf(c));
  return [...new Set(short.map((l) => l.local_date))].sort()
    .reduce<LocalDate[]>((good, day) => (good.length === 0 || daysBetween(good.at(-1)!, day) >= EMERGENCY_EVERY ? [...good, day] : good), []);
}
/** El próximo día en que se puede usar: hoy, si está disponible o si ya se está usando. */
export function nextEmergency(c: Pick<Commitment, 'starts_on' | 'days'>, logs: readonly ItemLog[], today: LocalDate): LocalDate {
  const last = emergenciesOf(c, logs).findLast((d) => d < today);
  return last === undefined || daysBetween(last, today) >= EMERGENCY_EVERY ? today : addDays(last, EMERGENCY_EVERY);
}
/** Cuenta hacerlo completo. La versión corta, solo en los días de emergencia. */
export function fullLogs(logs: readonly ItemLog[], emergencies: readonly LocalDate[] = []): Logs {
  const by: Logs = new Map();
  for (const l of logs) {
    if (l.deleted_at !== null || (l.level !== 'full' && !emergencies.includes(l.local_date))) continue;
    const list = by.get(l.item_id);
    if (list) list.push(l.local_date);
    else by.set(l.item_id, [l.local_date]);
  }
  return by;
}

/** Se quitó antes de que llegara el día, o apenas se escribió. Quitarlo cuando ya tocaba no lo borra del día. */
function gone(item: Item, day: LocalDate, timeZone: string): boolean {
  if (item.deleted_at === null) return false;
  return Date.parse(item.deleted_at) - Date.parse(item.created_at) <= OOPS || localDateOf(item.deleted_at, timeZone) < day;
}

/** Lo programado ese día. `items` lleva también lo quitado. */
export function dutiesOn(c: Pick<Commitment, 'time_zone'>, items: readonly Item[], logs: Logs, day: LocalDate): Duty[] {
  return items.flatMap((item): Duty[] => {
    const due = item.kind === 'habit' ? roleOn(item, day) === 'planned' : item.due_on === day && item.paused_at === null;
    if (!due || gone(item, day, c.time_zone)) return [];
    const dates = logs.get(item.id) ?? [];
    if (item.kind === 'habit') return [{ item, done: dates.includes(day), late: null }];
    const first = [...dates].sort()[0] ?? null;
    return [{ item, done: first !== null && first <= day, late: first !== null && first > day ? first : null }];
  });
}
export const verdictOf = (duties: readonly Pick<Duty, 'done'>[]): Verdict => (duties.length === 0 ? 'free' : duties.every((d) => d.done) ? 'kept' : 'failed');

export interface DayRecord { day: LocalDate; n: number; verdict: Verdict; done: number; planned: number; emergency: boolean }
export interface Tally {
  /** Solo días cerrados, del primero al último. */
  days: DayRecord[];
  kept: number; failed: number; free: number;
  /** Lo hecho de lo programado, de 0 a 100; null si no hubo nada programado. */
  share: number | null;
}
export function recordOf(c: Row, stage: Stage, items: readonly Item[], logs: readonly ItemLog[], today: LocalDate): Tally {
  const emergencies = emergenciesOf(c, logs);
  const by = fullLogs(logs, emergencies);
  const until = openDayOf(c, stage, today);
  const days: DayRecord[] = [];
  for (let day = c.starts_on, n = 1; day < until && n <= c.days; day = addDays(day, 1), n++) {
    const duties = dutiesOn(c, items, by, day);
    days.push({ day, n, verdict: verdictOf(duties), done: duties.filter((d) => d.done).length, planned: duties.length, emergency: emergencies.includes(day) });
  }
  const count = (v: Verdict) => days.filter((d) => d.verdict === v).length;
  const done = days.reduce((sum, d) => sum + d.done, 0), planned = days.reduce((sum, d) => sum + d.planned, 0);
  // Hacia abajo: 100 solo si de verdad fue todo.
  return { days, kept: count('kept'), failed: count('failed'), free: count('free'), share: planned === 0 ? null : Math.floor((100 * done) / planned) };
}

/** Cuánto hay que cumplir para ganar los premios: de cada 100 días con algo programado. */
export const WIN_SHARE = 85;
const enough = (kept: number, failed: number): boolean => kept > 0 && kept * 100 >= WIN_SHARE * (kept + failed);
/** Qué parte de los días cumplió, sin redondear hacia arriba: 84,9 no se muestra como 85. */
export const keptShare = (r: Pick<Tally, 'kept' | 'failed'>): number => (r.kept + r.failed === 0 ? 0 : Math.floor((r.kept * 100) / (r.kept + r.failed)));
/** Un reto da su premio si llegó al último día con ese mínimo. Los días sin nada programado no cuentan. */
export const isWon = (stage: Stage, r: Pick<Tally, 'kept' | 'failed'>): boolean => stage === 'done' && enough(r.kept, r.failed);
/** Si cumpliendo todo lo que falta todavía llega al mínimo. */
export const canWin = (c: Pick<Commitment, 'days'>, r: Pick<Tally, 'days' | 'kept' | 'failed'>): boolean => enough(r.kept + c.days - r.days.length, r.failed);
/** Los plazos que ya terminó y ganó. */
export function wonTerms(list: readonly Commitment[], items: readonly Item[], logs: readonly ItemLog[], now: Instant, today: LocalDate): Term[] {
  const won = list.filter((c) => {
    const stage = c.deleted_at === null ? stageOf(c, now, today) : null;
    return stage === 'done' && isWon(stage, recordOf(c, stage, items, logs, today));
  });
  return TERMS.filter((n) => won.some((c) => c.days === n));
}

// ---------- El reloj ----------

/** El día abierto y la zona donde empezó. Vive en cada teléfono. */
export interface Held { day: LocalDate; zone: string }
/** Una fecha más lejos que esto no es un viaje: el reloj del teléfono estaba mal. */
const FAR = 2;

/**
 * Qué día es dentro del reto. Al viajar, el día cierra en la última de las dos medianoches: la de donde empezó
 * y la de donde está. Un día cerrado no se vuelve a abrir, tampoco atrasando el reloj.
 */
export function strictDay(held: Held | null, now: Instant, zone: string): LocalDate {
  const here = localDateOf(now, zone);
  if (!held || daysBetween(here, held.day) > FAR) return here;
  if (localDateOf(now, held.zone) <= held.day) return held.day;
  return here > held.day ? here : held.day;
}

/** La medianoche en que termina ese día en una zona. */
export function midnightAfter(day: LocalDate, zone: string): Instant {
  const wall = Date.parse(`${addDays(day, 1)}T00:00:00Z`);
  const shown = (at: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }).formatToParts(at).map((x) => [x.type, Number(x.value)]));
    return Date.UTC(p['year']!, p['month']! - 1, p['day'], p['hour'], p['minute'], p['second']);
  };
  let at = wall;
  for (let i = 0; i < 2; i++) at += wall - shown(at); // la segunda vuelta corrige un cambio de hora
  return new Date(at).toISOString();
}
/** Cuánto falta para que cierre el día, en milisegundos. */
export const closesIn = (day: LocalDate, zones: readonly string[], now: Instant): number =>
  Math.max(0, Math.max(...zones.map((z) => Date.parse(midnightAfter(day, z)))) - Date.parse(now));

// ---------- El horario durante el reto ----------

const same = (a: ScheduleStep, b: ScheduleStep) => a.paused === b.paused && JSON.stringify(a.weekdays) === JSON.stringify(b.weekdays);

/** Deja escrito cómo va un hábito durante el reto y cómo vuelve después. `weekdays` null: descansa hasta el final. */
export function holdSchedule(habit: Habit, weekdays: number[] | null, from: LocalDate, end: LocalDate): Habit {
  const usual = habit.history.findLast((s) => s.from <= from) ?? { from, weekdays: habit.weekdays, paused: habit.paused_at !== null };
  const during: ScheduleStep = weekdays ? { from, weekdays: [...weekdays].sort((a, b) => a - b), paused: false } : { from, weekdays: usual.weekdays, paused: true };
  if (same(usual, during)) return habit;
  return { ...habit, history: [...habit.history.filter((s) => s.from < from), during, { ...usual, from: end }] };
}
/** Adelanta el regreso: el reto se canceló o terminó antes. */
export function releaseSchedule(habit: Habit, end: LocalDate, at: LocalDate): Habit {
  const usual = habit.history.find((s) => s.from === end);
  if (!usual || at >= end) return habit;
  const past = habit.history.filter((s) => s.from < at);
  const last = past.at(-1);
  return { ...habit, history: last && same(last, usual) ? past : [...past, { ...usual, from: at }] };
}

// ---------- Lo que no se puede ----------

/** Por qué no se guardó un cambio. */
export type StrictRule = 'habit' | 'arrived' | 'past' | 'rest' | 'proof' | 'emergency';

/** Si un cambio a una tarea respeta el reto. Una vez llega su día, ya no se mueve ni se renombra. */
export function taskRule(item: Item, change: { title?: string | undefined; due_on?: LocalDate | null | undefined; paused?: boolean | undefined }, c: Pick<Commitment, 'starts_on'>, today: LocalDate): StrictRule | null {
  const moved = change.due_on !== undefined && change.due_on !== item.due_on;
  const touched = moved || (change.title !== undefined && change.title.trim() !== item.title) || change.paused !== undefined;
  if (touched && item.due_on !== null && item.due_on >= c.starts_on && item.due_on <= today) return 'arrived';
  return moved && change.due_on != null && change.due_on < today ? 'past' : null;
}
/** Un hábito agregado durante el reto se puede quitar hasta que empieza a contar. */
export const habitStarted = (habit: Habit, today: LocalDate): boolean => (habit.history[0]?.from ?? today) <= today;
