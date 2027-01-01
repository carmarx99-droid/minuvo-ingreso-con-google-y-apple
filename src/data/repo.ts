import { v4, v5 } from 'uuid';
import {
  addDays, answer, readAnchors, changeSchedule, currentOf, endOf, habitStarted, holdSchedule, isTrial, maySign, nextEmergency, openDayOf, releaseSchedule, stageOf, taskRule, CLOSING_FROM, DEFAULT_LOOK, DEFAULT_MODULES, HOOK_WAIT, postcardFor, readLook, readShift, REVIEW_DAY, sameIdentity, shiftFor, standing, tidyIdentity,
  type Area, type CompanionLook, type DayState, type DoneLevel, type Energy, type Habit, type Instant,
  type Card, type CardAnswer, type CardReview, type Commitment, type DateMark, type FocusSession, type Goal, type HookEvent, type Item, type ItemLog, type LocalDate, type LocalTime, type Note, type Path, type PathStep, type PathStepDone, type Postcard, type PostcardId, type Profile, type Routine, type RoutineStep,
  type Move, type ScheduleStep, type Shift, type SignedHabit, type StrictRule, type System, type Task, type UUID, type WeeklyReview,
} from '../domain/index.ts';
import { suggestMicro } from '../content/library.ts';
import { EMPTY_DAY, type AllRows, type AppDb, type Photo, type Rows, type SyncTable } from './db.ts';

/** Espacio de nombres de los UUID v5. No cambiarlo: dos teléfonos dejarían de coincidir. */
const NAMESPACE = 'c0a6f7a2-5b1e-4d0b-9a35-2f0c7f1d8e64';
export const derivedId = (...parts: string[]): UUID => v5(parts.join(':'), NAMESPACE);
/** Identificadores que salen de la persona: iguales en todos sus teléfonos. */
const ownId = (user: UUID) => ({
  day: (day: LocalDate) => derivedId('day', user, day),
  routine: (template: string) => derivedId('routine', user, template),
  path: (template: string) => derivedId('path', user, template),
  postcard: (postcard: PostcardId) => derivedId('postcard', user, postcard),
  weekly: (week: LocalDate) => derivedId('weekly', user, week),
  trial: () => derivedId('strict-trial', user), // una sola por persona, en todos sus teléfonos
});
const stepId = (path_id: UUID, step_id: string) => derivedId('step', path_id, step_id);

/** Los caminos que salieron de un ejemplo cambian de identificador con la persona. */
export const pathMoves = (user_id: UUID, paths: Path[]): Map<UUID, UUID> =>
  new Map(paths.flatMap((p) => (p.template ? [[p.id, ownId(user_id).path(p.template)] as const] : [])));

/**
 * Las mismas filas, a nombre de otra persona. El perfil, los días, las postales, las revisiones y los ejemplos
 * cambian de identificador, y los pasos de un ejemplo lo siguen.
 */
export function ownedBy(user_id: UUID, rows: AllRows): AllRows {
  const own = ownId(user_id);
  const moved = pathMoves(user_id, rows.paths);
  const to = <T extends { id: UUID }>(list: T[], id: (row: T) => UUID = (row) => row.id) => list.map((row) => ({ ...row, id: id(row), user_id }));
  return {
    profiles: to(rows.profiles, () => user_id),
    areas: to(rows.areas),
    systems: to(rows.systems),
    items: to(rows.items),
    item_logs: to(rows.item_logs),
    day_states: to(rows.day_states, (d) => own.day(d.local_date)),
    notes: to(rows.notes),
    routines: to(rows.routines, (r) => (r.template ? own.routine(r.template) : r.id)),
    focus_sessions: to(rows.focus_sessions),
    paths: to(rows.paths, (p) => moved.get(p.id) ?? p.id),
    path_steps: to(rows.path_steps.map((s) => ({ ...s, path_id: moved.get(s.path_id) ?? s.path_id })), (s) => stepId(s.path_id, s.step_id)),
    cards: to(rows.cards),
    card_reviews: to(rows.card_reviews),
    postcards: to(rows.postcards, (p) => own.postcard(p.postcard)),
    dates: to(rows.dates),
    goals: to(rows.goals),
    weekly_reviews: to(rows.weekly_reviews, (r) => own.weekly(r.week)),
    commitments: to(rows.commitments, (c) => (isTrial(c) ? own.trial() : c.id)),
  };
}

/** Un milisegundo después de lo último: gana a las dos ediciones. */
export const justAfter = (...times: Instant[]): Instant => new Date(Math.max(...times.map((t) => Date.parse(t))) + 1).toISOString();

/**
 * Une dos versiones de la misma fila: gana `row`, pero lo ganado y las postales solo suman.
 * Devuelve el mismo objeto si no hizo falta agregar nada.
 */
export function keepBoth<T extends Rows[SyncTable]>(row: T, other: Rows[SyncTable]): T {
  const updated_at = justAfter(row.updated_at, other.updated_at);
  if ('companion' in row && 'companion' in other) {
    const mine = readLook(row.companion).earned;
    const earned = [...new Set([...mine, ...readLook(other.companion).earned])];
    return earned.length > mine.length ? { ...row, companion: { ...row.companion, earned }, updated_at } : row;
  }
  if ('postcard' in row && 'postcard' in other) {
    const dates = [...new Set([...row.dates, ...other.dates])].sort();
    return dates.length > row.dates.length ? { ...row, dates, updated_at } : row;
  }
  return row;
}

export interface Clock {
  now: () => Instant;
  today: () => LocalDate;
  time: () => LocalTime;
  timeZone: string;
}
type Stamped = 'user_id' | 'created_at' | 'updated_at' | 'rev';
/** Una fila sin lo que pone `save`. Distributivo: conserva la diferencia entre hábito y tarea. */
export type Draft<T> = T extends unknown ? Omit<T, Stamped> : never;

export interface ItemInput {
  title: string;
  micro_action: string;
  energy_level?: Energy;
  system_id?: UUID | null;
}
export interface ItemPatch extends Partial<ItemInput> {
  /** Solo hábitos. */
  weekdays?: number[] | null;
  /** Solo tareas. */
  due_on?: LocalDate | null;
  paused?: boolean;
}

type HabitInput = ItemInput & { weekdays?: number[] | null };
type TaskInput = ItemInput & { due_on?: LocalDate | null };
export type DayPatch = Partial<Pick<DayState, 'energy' | 'rested' | 'mood' | 'mission_id' | 'closing_energy' | 'good_things' | 'closed_at'>>;

export type PathInput = Pick<Path, 'name' | 'note' | 'color'> & {
  id?: UUID | null;
  steps: (Omit<PathStep, 'id'> & { id?: string })[];
  template?: string | null;
  started_on?: LocalDate | null;
};

export type GoalInput = Pick<Goal, 'name' | 'why' | 'target' | 'unit' | 'habit_id' | 'counts_from' | 'due_on'> & { id?: UUID };
export type DateInput = Pick<DateMark, 'title' | 'on_date' | 'at_time' | 'yearly'> & { id?: UUID };

/** Avisos que pueden esperar en el teléfono. Con más, los nuevos no se guardan. */
const HOOKS_WAITING = 200;
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
/** En el orden en que se pueden guardar sin romper relaciones. */
export const TABLES: SyncTable[] = ['profiles', 'areas', 'systems', 'items', 'item_logs', 'day_states', 'notes', 'routines', 'focus_sessions',
  'paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews', 'commitments'];
/** Donde vive lo que la ley llama sensible: ánimo, energía, notas y lo que se escribe al revisar la semana. Sube solo con una autorización aparte. */
export const SENSITIVE: SyncTable[] = ['day_states', 'notes', 'weekly_reviews'];

/** Un cambio que el Modo Estricto no deja pasar. No es una falla: la pantalla dice la regla. */
export class StrictError extends Error {
  readonly rule: StrictRule | 'signed';
  constructor(rule: StrictRule | 'signed') {
    super(rule);
    this.rule = rule;
  }
}

/** La única puerta de escritura. Cada cambio y su entrada en la cola van en la misma transacción. */
export function createRepo(db: AppDb, clock: Clock) {
  // Dexie solo mantiene viva la transacción si recibe una función async.
  const tx = <R>(work: () => Promise<R>) => db.transaction('rw', [...TABLES.map((t) => db[t]), db.outbox, db.hooks, db.meta, db.photos], async () => work());

  /** Hasta que haya cuenta, las filas usan un identificador propio de este teléfono. */
  async function userId(): Promise<UUID> {
    const saved = await db.meta.get('user_id');
    if (typeof saved?.value === 'string') return saved.value;
    const id = v4();
    await db.meta.put({ key: 'user_id', value: id });
    return id;
  }

  async function save<T extends SyncTable>(table: T, draft: Draft<Rows[T]>): Promise<Rows[T]> {
    const store = db.table<Rows[T], UUID>(table);
    const old = await store.get(draft.id);
    const now = clock.now();
    // Siempre avanza, aunque haya dos cambios en el mismo milisegundo o el reloj retroceda.
    const updated_at = old && old.updated_at >= now ? new Date(Date.parse(old.updated_at) + 1).toISOString() : now;
    const row = {
      ...draft,
      user_id: old?.user_id ?? (await userId()),
      created_at: old?.created_at ?? now,
      updated_at,
      rev: old?.rev ?? 0,
    } as unknown as Rows[T]; // TypeScript no une una fila genérica con sus sellos
    await store.put(row);
    await db.outbox.put({ table, id: row.id, queued_at: now, attempts: 0 });
    return row;
  }

  async function patch<T extends SyncTable>(table: T, id: UUID, change: Partial<Rows[T]>): Promise<Rows[T]> {
    const old = await db.table<Rows[T], UUID>(table).get(id);
    if (!old) throw new Error(`No existe ${table}/${id}`);
    return save(table, { ...old, ...change } as unknown as Draft<Rows[T]>);
  }

  /** Deja un aviso para el webhook, solo si la persona lo encendió. Lo envía `connectors.ts` después, también si ahora no hay red. */
  const tell = async (id: string, event: HookEvent) => {
    const connectors = (await db.meta.get('connectors'))?.value as { on?: boolean } | undefined;
    if (connectors?.on !== true || (await db.hooks.count()) >= HOOKS_WAITING) return;
    await db.hooks.put({ ...event, id, ready_at: new Date(Date.parse(clock.now()) + HOOK_WAIT).toISOString(), attempts: 0 });
  };

  const nextPosition = async (table: 'areas' | 'systems' | 'items' | 'routines' | 'paths' | 'goals') =>
    (await db.table<{ position: number }>(table).toArray()).reduce((max, r) => Math.max(max, r.position), 0) + 1;

  const itemDraft = async (input: ItemInput) => ({
    id: v4(),
    system_id: input.system_id ?? null,
    title: input.title.trim(),
    micro_action: input.micro_action.trim(),
    micro_seconds: 120,
    energy_level: input.energy_level ?? 'medium',
    target_value: null,
    unit: null,
    position: await nextPosition('items'),
    identity: null,
    paused_at: null,
    deleted_at: null,
  });

  /** El reto en curso o firmado para mañana. Las reglas se cumplen aquí, no solo en las pantallas. */
  const pactNow = async () => {
    const now = currentOf(await db.commitments.toArray(), clock.now(), clock.today());
    return { active: now?.stage === 'active' ? now.pact : null, waiting: now?.stage === 'waiting' ? now.pact : null };
  };
  /** Durante el reto solo se marca el día que corre. `late`: lo que se empezó antes de medianoche en Enfoque. */
  const onlyToday = async (day: LocalDate, late: boolean) => {
    if (!late && day !== clock.today() && (await pactNow()).active) throw new StrictError('past');
  };

  const addHabit = async (input: HabitInput) => {
    const draft: Draft<Habit> = {
      ...(await itemDraft(input)), kind: 'habit', due_on: null, weekdays: null,
      history: [], // la completa changeSchedule
    };
    const weekdays = input.weekdays === undefined ? EVERY_DAY : input.weekdays;
    // Durante el reto, cuenta desde mañana.
    const from = (await pactNow()).active ? addDays(clock.today(), 1) : clock.today();
    return save('items', changeSchedule(draft as Habit, { weekdays }, from, clock.now()));
  };
  const addTask = async (input: TaskInput) => {
    const draft: Draft<Task> = { ...(await itemDraft(input)), kind: 'task', weekdays: null, due_on: input.due_on ?? null };
    return save('items', draft);
  };

  /** Los hábitos vuelven a su horario de siempre desde ese día. */
  const release = async (pact: Commitment, at: LocalDate) => {
    for (const item of await db.items.toArray()) {
      if (item.kind !== 'habit') continue;
      const next = releaseSchedule(item, endOf(pact), at);
      if (next !== item) await save('items', next);
    }
  };

  const dayId = async (day: LocalDate) => ownId(await userId()).day(day);
  const dayRow = async (day: LocalDate) => db.day_states.get(await dayId(day));
  const putDay = async (change: DayPatch, day: LocalDate) => {
    const old = await dayRow(day);
    const draft: Draft<DayState> = { id: await dayId(day), local_date: day, deleted_at: null, ...EMPTY_DAY, ...old, ...change };
    return save('day_states', draft);
  };

  /** Lo que la pila movió: vive en este teléfono; lo que viaja son las fechas nuevas de las tareas. */
  const shiftOn = async (day: LocalDate) => readShift((await db.meta.get('shift'))?.value, day);
  const putShift = (value: Shift) => db.meta.put({ key: 'shift', value });
  /** Devuelve a su fecha las que sigan donde la pila las puso. */
  const bringBack = async (moves: Move[]) => { for (const m of moves) await patch('items', m.id, { due_on: m.from }); };

  /** Un ejemplo cambiado es el mismo en todos los teléfonos de la persona. */
  const templateId = async (template: string) => ownId(await userId()).routine(template);
  const pathId = async (template: string) => ownId(await userId()).path(template);
  const postcardId = async (postcard: PostcardId) => ownId(await userId()).postcard(postcard);
  const weeklyId = async (week: LocalDate) => ownId(await userId()).weekly(week);
  const putReview = async (week: LocalDate, change: Partial<Pick<WeeklyReview, 'answers' | 'closed_at'>>) => {
    const id = await weeklyId(week);
    const draft: Draft<WeeklyReview> = { id, week, answers: [], closed_at: null, ...(await db.weekly_reviews.get(id)), ...change, deleted_at: null };
    return save('weekly_reviews', draft);
  };

  return {
    /** Crea el perfil la primera vez. */
    start: () => tx(async () => {
      const id = await userId();
      if (await db.profiles.get(id)) return;
      const draft: Draft<Profile> = {
        id, timezone: clock.timeZone, locale: 'es', readable_mode: false, style: 'companion', ambient: 'daylight', scene: 'greenhouse',
        companion: DEFAULT_LOOK,
        modules: DEFAULT_MODULES, closing_from: CLOSING_FROM, review_day: REVIEW_DAY, review_questions: null, deleted_at: null,
      };
      await save('profiles', draft);
    }),

    profile: async () => db.profiles.get(await userId()),
    setProfile: (change: Partial<Pick<Profile, 'readable_mode' | 'style' | 'ambient' | 'scene' | 'modules' | 'closing_from' | 'review_day' | 'review_questions'>>) =>
      tx(async () => patch('profiles', await userId(), change)),

    /** Lo recibido solo se suma: ningún cambio puede quitar un accesorio ganado. */
    setCompanion: (change: Partial<CompanionLook>) => tx(async () => {
      const id = await userId();
      const old = readLook((await db.profiles.get(id))?.companion);
      const earned = [...new Set([...old.earned, ...(change.earned ?? [])])];
      return patch('profiles', id, { companion: { ...old, ...change, earned } });
    }),

    addHabit: (input: HabitInput) => tx(() => addHabit(input)),
    addTask: (input: TaskInput) => tx(() => addTask(input)),

    /** Lo hecho hoy se conserva: la marca depende del ítem y del día, no del tipo. */
    repeatDaily: (id: UUID) => tx(async () => {
      const old = await db.items.get(id);
      if (old?.kind !== 'task') return;
      if ((await pactNow()).active) throw new StrictError('habit');
      const history: ScheduleStep[] = [{ from: clock.today(), weekdays: EVERY_DAY, paused: false }];
      await save('items', { ...old, kind: 'habit', due_on: null, weekdays: EVERY_DAY, history });
    }),

    editItem: (id: UUID, { weekdays, due_on, paused, ...change }: ItemPatch) => tx(async () => {
      const old = await db.items.get(id);
      if (!old) throw new Error(`No existe items/${id}`);
      const { active, waiting } = await pactNow();
      if (old.kind === 'habit') {
        if (active && (weekdays !== undefined || paused !== undefined || (change.title !== undefined && change.title.trim() !== old.title))) throw new StrictError('habit');
        if (waiting && (weekdays !== undefined || paused !== undefined)) throw new StrictError('signed');
      } else if (active) {
        const rule = taskRule(old, { title: change.title, due_on, paused }, active, clock.today());
        if (rule) throw new StrictError(rule);
      }
      let next: Item = { ...old, ...change };
      if (next.kind === 'habit' && (weekdays !== undefined || paused !== undefined)) {
        next = changeSchedule(next, {
          ...(weekdays !== undefined ? { weekdays } : {}), ...(paused !== undefined ? { paused } : {}),
        }, clock.today(), clock.now());
      } else if (next.kind === 'task') {
        next = { ...next, ...(paused !== undefined ? { paused_at: paused ? clock.now() : null } : {}), ...(due_on !== undefined ? { due_on } : {}) };
      }
      return save('items', next);
    }),

    removeItem: (id: UUID) => tx(async () => {
      const { active, waiting } = await pactNow();
      const old = active || waiting ? await db.items.get(id) : undefined;
      if (old?.kind === 'habit') {
        if (active && habitStarted(old, clock.today())) throw new StrictError('habit');
        if (waiting?.habits.some((h) => h.id === id)) throw new StrictError('signed');
      }
      return patch('items', id, { deleted_at: clock.now() });
    }),
    restoreItem: (id: UUID) => tx(() => patch('items', id, { deleted_at: null })),

    /**
     * Une hábitos a una identidad. Con `old` la renombra y suelta los que ya no estén; con `name` vacío la quita.
     * Los hábitos quitados la siguen, para no perder sus votos. Devuelve cómo deshacerlo.
     */
    saveIdentity: (old: string | null, name: string, habits: readonly UUID[]) => tx(async () => {
      const next = tidyIdentity(name) || null;
      const before: [UUID, string | null][] = [];
      for (const h of await db.items.toArray()) {
        if (h.kind !== 'habit') continue;
        const mine = sameIdentity(h.identity, old);
        const to = habits.includes(h.id) || (mine && h.deleted_at !== null) ? next : mine ? null : h.identity;
        if (to === h.identity) continue;
        before.push([h.id, h.identity]);
        await patch('items', h.id, { identity: to });
      }
      return () => tx(async () => { for (const [id, identity] of before) await patch('items', id, { identity }); });
    }),

    /** `proof`: ya se revisó lo que pide el reto. La foto se queda en este teléfono. */
    mark: (item_id: UUID, level: DoneLevel, day: LocalDate = clock.today(), late = false, proof?: { image: string | null }) => tx(async () => {
      await onlyToday(day, late);
      const { active } = await pactNow();
      if (active && day >= active.starts_on) {
        if (level === 'full' && !proof && active.habits.some((h) => h.id === item_id && h.proof)) throw new StrictError('proof');
        if (level === 'micro' && nextEmergency(active, await db.item_logs.toArray(), day) !== day) throw new StrictError('emergency');
      }
      const id = derivedId('log', item_id, day);
      if (proof?.image) await db.photos.put({ id, image: proof.image });
      const old = await db.item_logs.get(id);
      const draft: Draft<ItemLog> = { id, item_id, local_date: day, level, value: null, deleted_at: null };
      const row = await save('item_logs', draft);
      const item = !old || old.deleted_at !== null ? await db.items.get(item_id) : undefined; // cambiar de nivel no avisa otra vez
      if (item) await tell(id, { event: 'action_done', name: item.title, date: day });
      return row;
    }),
    unmark: (item_id: UUID, day: LocalDate = clock.today(), late = false) => tx(async () => {
      await onlyToday(day, late);
      const id = derivedId('log', item_id, day);
      await db.hooks.delete(id);
      await db.photos.delete(id);
      return patch('item_logs', id, { deleted_at: clock.now() });
    }),

    setDay: (change: DayPatch, day: LocalDate = clock.today()) => tx(async () => {
      if (change.rested && (await pactNow()).active) throw new StrictError('rest');
      const first = change.closed_at != null && (await dayRow(day))?.closed_at == null;
      const row = await putDay(change, day);
      if (first) await tell(row.id, { event: 'closing_saved', date: day });
      return row;
    }),

    /**
     * La pila: guarda la energía y reparte. Lo que no cabe pasa a los días que siguen; si la sube, vuelve.
     * Dice cuántas pasaron y cuántas volvieron, y cómo dejarlas todas en hoy.
     */
    setEnergy: (energy: Energy, { skipped = [], level, ...change }: DayPatch & { skipped?: readonly UUID[]; level?: number } = {}, day: LocalDate = clock.today()) => tx(async () => {
      if ((await pactNow()).active) throw new StrictError('rest'); // la pila mueve tareas a otro día
      const [items, logs, shift] = [await db.items.toArray(), await db.item_logs.toArray(), await shiftOn(day)];
      const anchors = readAnchors((await db.meta.get('anchors'))?.value);
      const at = level === undefined ? {} : { level };
      const row = await putDay({ ...change, energy }, day);
      const old = standing(shift, items, logs);
      const moves = shiftFor({ items, logs, day: row, shift, energy, ...at, anchors, skipped, today: day });
      const before = new Map(old.map((m) => [m.id, m])), after = new Map(moves.map((m) => [m.id, m]));
      await bringBack(old.filter((m) => !after.has(m.id)));
      for (const m of moves) if (before.get(m.id)?.to !== m.to) await patch('items', m.id, { due_on: m.to });
      await putShift({ ...shift, moves, ...at });
      return {
        moved: moves.filter((m) => !before.has(m.id)).length,
        back: old.filter((m) => !after.has(m.id)).length,
        undo: () => tx(async () => {
          const now = await shiftOn(day);
          await bringBack(standing(now, await db.items.toArray(), await db.item_logs.toArray()));
          await putShift({ day, moves: [], kept: [...new Set([...now.kept, ...now.moves.map((m) => m.id)])] });
        }),
      };
    }),
    /** Trae a hoy una que la pila había movido. Hoy ya no se vuelve a mover. */
    keepToday: (id: UUID, day: LocalDate = clock.today()) => tx(async () => {
      const shift = await shiftOn(day);
      await bringBack(standing(shift, await db.items.toArray(), await db.item_logs.toArray()).filter((m) => m.id === id));
      await putShift({ day, moves: shift.moves.filter((m) => m.id !== id), kept: [...new Set([...shift.kept, id])] });
    }),

    /** Innegociable: no pasa a mañana al bajar la pila. Si ya había pasado hoy, vuelve. */
    setAnchor: (id: UUID, on: boolean, day: LocalDate = clock.today()) => tx(async () => {
      const anchors = new Set(readAnchors((await db.meta.get('anchors'))?.value));
      if (on) anchors.add(id);
      else anchors.delete(id);
      await db.meta.put({ key: 'anchors', value: [...anchors] });
      if (!on) return;
      const shift = await shiftOn(day);
      await bringBack(standing(shift, await db.items.toArray(), await db.item_logs.toArray()).filter((m) => m.id === id));
      await putShift({ ...shift, moves: shift.moves.filter((m) => m.id !== id) });
    }),

    /** Escribe la misión como una tarea de verdad. Devuelve lo necesario para deshacer. */
    newMission: (title: string, day: LocalDate = clock.today()) => tx(async () => {
      const before = (await dayRow(day))?.mission_id ?? null;
      const task = await addTask({ title, micro_action: suggestMicro(title) });
      await putDay({ mission_id: task.id }, day);
      return { id: task.id, before };
    }),

    addNote: (text: string) => tx(() => save('notes', { id: v4(), text: text.trim(), deleted_at: null })),
    removeNote: (id: UUID) => tx(() => patch('notes', id, { deleted_at: clock.now() })),

    restoreNote: (id: UUID) => tx(() => patch('notes', id, { deleted_at: null })),

    /** Convierte una nota en tarea, hábito o misión, todo o nada. Devuelve cómo deshacerlo. */
    noteTo: (note: Note, kind: 'task' | 'habit' | 'mission', day: LocalDate = clock.today()) => tx(async () => {
      const input = { title: note.text.slice(0, 200), micro_action: suggestMicro(note.text) };
      const before = (await dayRow(day))?.mission_id ?? null;
      const item = await (kind === 'habit' ? addHabit(input) : addTask(input));
      if (kind === 'mission') await putDay({ mission_id: item.id }, day);
      await patch('notes', note.id, { deleted_at: clock.now() });
      return () => tx(async () => {
        await patch('items', item.id, { deleted_at: clock.now() });
        if (kind === 'mission') await putDay({ mission_id: before }, day);
        await patch('notes', note.id, { deleted_at: null });
      });
    }),

    /** Crea o cambia un sistema. El área se busca por nombre y se crea si es nueva. */
    saveSystem: (input: { id?: UUID; name: string; cue: string; area: string }) => tx(async () => {
      const name = input.area.trim();
      let area_id: UUID | null = null;
      if (name) {
        const same = (await db.areas.toArray()).find((a) => a.deleted_at === null && a.name.toLowerCase() === name.toLowerCase());
        const draft: Draft<Area> = { id: v4(), name, color: null, position: await nextPosition('areas'), deleted_at: null };
        area_id = (same ?? (await save('areas', draft))).id;
      }
      const change = { name: input.name.trim(), cue: input.cue.trim() || null, area_id };
      if (input.id) return patch('systems', input.id, change);
      const draft: Draft<System> = { id: v4(), ...change, position: await nextPosition('systems'), paused_at: null, deleted_at: null };
      return save('systems', draft);
    }),

    /** Los ítems no se pierden: quedan sin sistema. Devuelve lo necesario para deshacer. */
    removeSystem: (id: UUID) => tx(async () => {
      const inside = await db.items.where('system_id').equals(id).toArray();
      for (const item of inside) await patch('items', item.id, { system_id: null });
      await patch('systems', id, { deleted_at: clock.now() });
      return inside.map((x) => x.id);
    }),
    restoreSystem: (id: UUID, items: UUID[]) => tx(async () => {
      await patch('systems', id, { deleted_at: null });
      for (const item of items) await patch('items', item, { system_id: id });
    }),

    /** Crea una rutina o guarda sus cambios. Un ejemplo se guarda recién cuando la persona lo toca. */
    saveRoutine: (input: { id?: UUID; name: string; steps: RoutineStep[]; template?: string | null }) => tx(async () => {
      const template = input.template ?? null;
      const id = input.id ?? (template ? await templateId(template) : v4());
      const old = await db.routines.get(id);
      const draft: Draft<Routine> = {
        id, name: input.name.trim(), steps: input.steps.map((s) => ({ ...s, title: s.title.trim() })),
        position: old?.position ?? (await nextPosition('routines')), template: old?.template ?? template, deleted_at: null,
      };
      return save('routines', draft);
    }),
    /** Devuelve cómo deshacerlo. Quitar un ejemplo sin tocar guarda la fila que lo oculta. */
    removeRoutine: (routine: Pick<Routine, 'name' | 'steps' | 'template'> & { id: UUID | null }) => tx(async () => {
      const id = routine.id ?? (await templateId(routine.template ?? ''));
      const old = await db.routines.get(id);
      const draft: Draft<Routine> = { ...routine, id, position: old?.position ?? 0, deleted_at: clock.now() };
      await save('routines', draft);
      return () => tx(() => patch('routines', id, { deleted_at: null }));
    }),

    /** El identificador viene de la sesión que corría: guardarla dos veces deja una sola. */
    saveSession: (session: Omit<Draft<FocusSession>, 'deleted_at'>) => tx(async () => {
      const old = await db.focus_sessions.get(session.id);
      const row = await save('focus_sessions', { ...session, deleted_at: null });
      const minutes = Math.floor(session.done_seconds / 60);
      if ((!old || old.deleted_at !== null) && session.kind !== 'breathe' && minutes > 0)
        await tell(session.id, { event: 'focus_done', name: session.title, minutes, date: session.local_date });
      return row;
    }),
    dropSession: (id: UUID) => tx(async () => { await db.hooks.delete(id); if (await db.focus_sessions.get(id)) await patch('focus_sessions', id, { deleted_at: clock.now() }); }),

    /** Crea un camino o guarda sus cambios. Un paso conserva su `id`: lo ya hecho sigue hecho. */
    savePath: (input: PathInput) => tx(async () => {
      const template = input.template ?? null;
      const id = input.id ?? (template ? await pathId(template) : v4());
      const old = await db.paths.get(id);
      const draft: Draft<Path> = {
        id, name: input.name.trim(), note: input.note.trim(), color: input.color,
        steps: input.steps.map((s) => ({ id: s.id ?? v4(), title: s.title.trim(), action: s.action.trim(), why: s.why.trim() })),
        started_on: input.started_on === undefined ? (old?.started_on ?? null) : input.started_on,
        position: old?.position ?? (await nextPosition('paths')), template: old?.template ?? template, deleted_at: null,
        ...(old?.memory === undefined ? {} : { memory: old.memory }),
      };
      return save('paths', draft);
    }),
    /** Devuelve cómo deshacerlo. Los pasos hechos se quedan guardados por si vuelve. */
    removePath: (path: PathInput) => tx(async () => {
      const id = path.id ?? (await pathId(path.template ?? ''));
      const old = await db.paths.get(id);
      const photo = await db.photos.get(id);
      await db.photos.delete(id);
      if (old) await patch('paths', id, { deleted_at: clock.now() });
      else {
        const steps = path.steps.map((s) => ({ ...s, id: s.id ?? v4() }));
        await save('paths', { id, name: path.name, note: path.note, color: path.color, steps, started_on: null, position: 0, template: path.template ?? null, deleted_at: clock.now() });
      }
      return () => tx(async () => {
        await patch('paths', id, { deleted_at: null });
        if (photo) await db.photos.put(photo);
      });
    }),
    /** Lo que se recuerda de una meta cumplida. */
    rememberPath: (id: UUID, { name, memory }: { name: string; memory: string }) => tx(() => patch('paths', id, { name: name.trim(), memory: memory.trim() })),
    /** Pone, cambia o quita (null) la foto de una flor. Se queda en este teléfono. */
    setPhoto: (id: UUID, image: string | null) => tx(async () => { await (image === null ? db.photos.delete(id) : db.photos.put({ id, image })); }),
    doStep: (path_id: UUID, step_id: string, day: LocalDate = clock.today()) => tx(() => {
      const draft: Draft<PathStepDone> = { id: stepId(path_id, step_id), path_id, step_id, local_date: day, deleted_at: null };
      return save('path_steps', draft);
    }),
    undoStep: (path_id: UUID, step_id: string) => tx(() => patch('path_steps', stepId(path_id, step_id), { deleted_at: clock.now() })),
    /** Empieza de cero porque la persona lo pide; nunca pasa solo. Devuelve cómo deshacerlo. */
    restartPath: (id: UUID) => tx(async () => {
      const before = (await db.paths.get(id))?.started_on ?? null;
      const done = (await db.path_steps.where('path_id').equals(id).toArray()).filter((d) => d.deleted_at === null);
      for (const d of done) await patch('path_steps', d.id, { deleted_at: clock.now() });
      await patch('paths', id, { started_on: clock.today() });
      return () => tx(async () => {
        for (const d of done) await patch('path_steps', d.id, { deleted_at: null });
        await patch('paths', id, { started_on: before });
      });
    }),

    /** Suma tarjetas y salta las que ya existen con el mismo frente. `topic` es para las que no traen uno. Devuelve las nuevas. */
    addCards: (list: { front: string; back: string; topic?: string | null }[], topic: string | null) => tx(async () => {
      const known = new Set((await db.cards.toArray()).filter((c) => c.deleted_at === null).map((c) => c.front.toLowerCase()));
      const added: Card[] = [];
      for (const { front, back, topic: own } of list) {
        const key = front.trim().toLowerCase();
        if (!key || !back.trim() || known.has(key)) continue;
        known.add(key);
        const draft: Draft<Card> = { id: v4(), front: front.trim(), back: back.trim(), topic: own?.trim() || topic?.trim() || null, box: 0, due_on: clock.today(), deleted_at: null };
        added.push(await save('cards', draft));
      }
      return added;
    }),
    editCard: (id: UUID, change: Pick<Card, 'front' | 'back' | 'topic'>) =>
      tx(() => patch('cards', id, { front: change.front.trim(), back: change.back.trim(), topic: change.topic?.trim() || null })),
    removeCards: (ids: UUID[]) => tx(async () => { for (const id of ids) await patch('cards', id, { deleted_at: clock.now() }); }),
    restoreCard: (id: UUID) => tx(() => patch('cards', id, { deleted_at: null })),
    /** Guarda la respuesta y cuándo vuelve. Devuelve cómo deshacerlo. */
    reviewCard: (id: UUID, given: CardAnswer, day: LocalDate = clock.today()) => tx(async () => {
      const card = await db.cards.get(id);
      if (!card) throw new Error(`No existe cards/${id}`);
      const { box, due_on } = card;
      await patch('cards', id, answer(card, given, day));
      const review = derivedId('review', id, day);
      const seen = await db.card_reviews.get(review);
      const first = !seen || seen.deleted_at !== null;
      if (first) {
        const draft: Draft<CardReview> = { id: review, card_id: id, local_date: day, answer: given, deleted_at: null };
        await save('card_reviews', draft);
      }
      return () => tx(async () => {
        await patch('cards', id, { box, due_on });
        if (first) await patch('card_reviews', review, { deleted_at: clock.now() });
      });
    }),

    /** Una por día como mucho. Devuelve cuál llegó, o null si la de hoy ya estaba. */
    receivePostcard: (day: LocalDate = clock.today()) => tx(async () => {
      const own = (await db.postcards.toArray()).filter((p) => p.deleted_at === null);
      if (own.some((p) => p.dates.includes(day))) return null;
      const postcard = postcardFor(day, new Map(own.map((p) => [p.postcard, p.dates.length])));
      const old = own.find((p) => p.postcard === postcard);
      const draft: Draft<Postcard> = { id: await postcardId(postcard), postcard, dates: [...(old?.dates ?? []), day], seen: false, deleted_at: null };
      return save('postcards', draft);
    }),
    seePostcard: (id: UUID) => tx(() => patch('postcards', id, { seen: true })),

    saveDate: ({ id, ...input }: DateInput) => tx(() => {
      const draft: Draft<DateMark> = { ...input, id: id ?? v4(), title: input.title.trim(), deleted_at: null };
      return save('dates', draft);
    }),
    /** Devuelve cómo deshacerlo. */
    removeDate: (id: UUID) => tx(async () => {
      await patch('dates', id, { deleted_at: clock.now() });
      return () => tx(() => patch('dates', id, { deleted_at: null }));
    }),

    /** Crea una meta o cambia lo que la define. Lo avanzado y los pasos no se tocan. */
    saveGoal: ({ id, ...input }: GoalInput) => tx(async () => {
      const old = id ? await db.goals.get(id) : undefined;
      const draft: Draft<Goal> = {
        amount: 0, steps: [], achieved_on: null, position: old?.position ?? (await nextPosition('goals')), deleted_at: null,
        ...old, ...input, id: id ?? v4(), name: input.name.trim(), why: input.why.trim(), unit: input.unit.trim(),
      };
      return save('goals', draft);
    }),
    /** Cambia el avance a partir de lo guardado, no de lo que se veía. Devuelve cómo deshacerlo. */
    changeGoal: (id: UUID, change: (goal: Goal) => Partial<Pick<Goal, 'amount' | 'steps' | 'achieved_on'>>) => tx(async () => {
      const old = await db.goals.get(id);
      if (!old) throw new Error(`No existe goals/${id}`);
      const { amount, steps, achieved_on } = old;
      await patch('goals', id, change(old));
      return () => tx(() => patch('goals', id, { amount, steps, achieved_on }));
    }),
    removeGoal: (id: UUID) => tx(async () => {
      await patch('goals', id, { deleted_at: clock.now() });
      return () => tx(() => patch('goals', id, { deleted_at: null }));
    }),

    /** Guarda una respuesta sin tocar las demás. `order` son las preguntas como están hoy. */
    answerReview: (week: LocalDate, answer: WeeklyReview['answers'][number], order: readonly string[]) => tx(async () => {
      const old = await db.weekly_reviews.get(await weeklyId(week));
      const place = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
      const answers = [...(old?.answers ?? []).filter((a) => a.id !== answer.id), answer].sort((a, b) => place(a.id) - place(b.id));
      return putReview(week, { answers });
    }),
    /** Falso si todavía no escribió nada. */
    closeReview: (week: LocalDate) => tx(async () => {
      const old = await db.weekly_reviews.get(await weeklyId(week));
      if (!old?.answers.some((a) => a.text.trim())) return false;
      await putReview(week, { closed_at: old.closed_at ?? clock.now() });
      return true;
    }),

    // ---------- Modo Estricto ----------

    /** Firma un reto que empieza mañana. Los hábitos que no entran descansan hasta el final. */
    signPact: ({ days, habits }: { days: number; habits: Omit<SignedHabit, 'title'>[] }, plus: boolean) => tx(async () => {
      const all = await db.commitments.toArray();
      const today = clock.today();
      const now = currentOf(all, clock.now(), today);
      if (!maySign(days, plus, all) || now?.stage === 'active' || now?.stage === 'waiting') throw new Error('No se puede firmar');
      const terms = habits.filter((h) => h.weekdays.length > 0);
      const chosen = new Map(terms.map((h) => [h.id, h.weekdays]));
      const proofs = new Map(terms.map((h) => [h.id, h.proof]));
      const own = (await db.items.toArray()).filter((i): i is Habit => i.kind === 'habit' && i.deleted_at === null).sort((a, b) => a.position - b.position);
      const signed = own.filter((h) => chosen.has(h.id));
      if (signed.length === 0) throw new Error('Falta un hábito');
      const starts_on = addDays(today, 1);
      const draft: Draft<Commitment> = {
        id: plus ? v4() : ownId(await userId()).trial(), starts_on, days, time_zone: clock.timeZone,
        habits: signed.map((h) => {
          const proof = proofs.get(h.id);
          return { id: h.id, title: h.title, weekdays: [...chosen.get(h.id)!].sort((a, b) => a - b), ...(proof ? { proof } : {}) };
        }),
        quit_asked_at: null, closed_at: null, deleted_at: null,
      };
      for (const habit of own) {
        const next = holdSchedule(habit, chosen.get(habit.id) ?? null, starts_on, endOf(draft));
        if (next !== habit) await save('items', next);
      }
      return save('commitments', draft);
    }),
    /** Antes de empezar se cancela sin dejar registro, y la prueba no se gasta. */
    cancelPact: (id: UUID) => tx(async () => {
      const pact = await db.commitments.get(id);
      if (!pact || stageOf(pact, clock.now(), clock.today()) !== 'waiting') throw new StrictError('signed');
      await release(pact, pact.starts_on);
      await patch('commitments', id, { deleted_at: clock.now() });
    }),
    /** Empieza la espera de 24 horas para salir. */
    askQuit: (id: UUID) => tx(async () => {
      const pact = await db.commitments.get(id);
      if (!pact || pact.quit_asked_at !== null || stageOf(pact, clock.now(), clock.today()) !== 'active') return;
      await patch('commitments', id, { quit_asked_at: clock.now() });
    }),
    /** Se arrepintió de salir. Si la espera ya se cumplió, el reto ya terminó. */
    keepPact: (id: UUID) => tx(async () => {
      const pact = await db.commitments.get(id);
      if (pact && stageOf(pact, clock.now(), clock.today()) === 'active') await patch('commitments', id, { quit_asked_at: null });
    }),
    /** Ya vio el resultado: la app vuelve a ser la de siempre, con sus hábitos como estaban. */
    closePact: (id: UUID) => tx(async () => {
      const pact = await db.commitments.get(id);
      const stage = pact ? stageOf(pact, clock.now(), clock.today()) : null;
      if (!pact || (stage !== 'done' && stage !== 'quit')) return;
      if (stage === 'quit') await release(pact, openDayOf(pact, stage, clock.today()));
      await patch('commitments', id, { closed_at: clock.now() });
    }),

    /** Datos de este teléfono: no viajan ni entran en la copia. */
    setMeta: (key: 'backup_at' | 'choose_level', value: unknown) => tx(async () => {
      if (value === null) await db.meta.delete(key);
      else await db.meta.put({ key, value });
    }),

    /** Para importadores: filas completas con identificador estable, todo o nada. */
    putAll: (rows: { [T in SyncTable]?: Draft<Rows[T]>[] }) => tx(async () => {
      for (const table of TABLES) for (const row of rows[table] ?? []) await save(table, row);
    }),

    /**
     * Suma una copia a lo que hay: de cada fila queda la edición más reciente y nada se borra.
     * Lo que depende de la persona toma la identidad de este teléfono, para no duplicarlo.
     */
    merge: (rows: AllRows, photos: Photo[] = []) => tx(async () => {
      const user_id = await userId();
      const fresh = (await db.items.count()) === 0; // teléfono sin estrenar: manda el perfil de la copia
      const own = ownedBy(user_id, rows);
      const moved = pathMoves(user_id, rows.paths);
      for (const p of photos) {
        const id = moved.get(p.id) ?? p.id;
        if (!(await db.photos.get(id))) await db.photos.put({ id, image: p.image }); // la de aquí manda
      }
      for (const table of TABLES) {
        const store = db.table<Rows[typeof table], UUID>(table);
        for (const row of own[table]) {
          const old = await store.get(row.id);
          const wins = !old || row.updated_at > old.updated_at || (fresh && table === 'profiles');
          const next = !old ? row : wins ? keepBoth(row, old) : keepBoth(old, row);
          if (next === old) continue;
          await store.put({ ...next, rev: old?.rev ?? 0 });
          await db.outbox.put({ table, id: row.id, queued_at: clock.now(), attempts: 0 });
        }
      }
    }),
  };
}
export type Repo = ReturnType<typeof createRepo>;
