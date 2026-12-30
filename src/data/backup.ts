import { POSTCARDS, readAmbient, readLook, readModules, readQuestions, readReviewDay, readScene, TINTS, type Item } from '../domain/index.ts';
import type { AllRows, AppDb, Photo, Rows, SyncTable } from './db.ts';
import { TABLES, type Repo } from './repo.ts';

/** Sube solo si el formato deja de poder leerse. */
export const FORMAT = 1;

export async function makeBackup(db: AppDb, now: string): Promise<string> {
  const rows: Partial<Record<SyncTable, unknown[]>> = {};
  await db.transaction('r', TABLES.map((t) => db[t]), async () => {
    for (const table of TABLES) rows[table] = await db[table].toArray();
  });
  return JSON.stringify({ kind: 'backup', format: FORMAT, made_at: now, rows, photos: await db.photos.toArray() });
}

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown) => typeof v === 'string';
const isDay = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isHour = (v: unknown) => typeof v === 'string' && /^\d{2}:\d{2}$/.test(v);
const isPositive = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const isMoment = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const orNull = (check: (v: unknown) => boolean) => (v: unknown) => v === null || check(v);
const oneOf = (...options: unknown[]) => (v: unknown) => options.includes(v);
const isStep = (v: unknown) => isObject(v) && isDay(v['from']) && typeof v['paused'] === 'boolean' && orNull(Array.isArray)(v['weekdays']);

/** Lo que cada tabla necesita para que las pantallas no fallen. */
const SHAPE: Record<SyncTable, Record<string, (v: unknown) => boolean>> = {
  profiles: { style: oneOf('companion', 'text'), closing_from: isHour },
  areas: { name: isText, position: Number.isFinite },
  systems: { name: isText, position: Number.isFinite, area_id: orNull(isText) },
  items: {
    kind: oneOf('habit', 'task'), title: isText, micro_action: isText, energy_level: oneOf('low', 'medium', 'high'),
    position: Number.isFinite, system_id: orNull(isText), weekdays: orNull(Array.isArray), due_on: orNull(isDay),
    identity: (v) => v === undefined || orNull(isText)(v), // las copias anteriores no la traen
  },
  item_logs: { item_id: isText, local_date: isDay, level: oneOf('micro', 'full') },
  day_states: {
    local_date: isDay, energy: oneOf(null, 'low', 'medium', 'high'), rested: oneOf(true, false), mission_id: orNull(isText),
    good_things: (v) => Array.isArray(v) && v.every(isText), closed_at: orNull(isMoment),
  },
  notes: { text: isText },
  routines: {
    name: isText, position: Number.isFinite, template: orNull(isText),
    steps: (v) => Array.isArray(v) && v.every((x) => isObject(x) && isText(x['title']) && Number.isFinite(x['minutes']) && orNull(isText)(x['item_id'])),
  },
  focus_sessions: {
    kind: oneOf('timer', 'breathe', 'routine'), title: orNull(isText), item_id: orNull(isText), local_date: isDay,
    started_at: isMoment, ended_at: isMoment, planned_seconds: Number.isFinite, done_seconds: Number.isFinite,
    strict: oneOf(true, false), dried: oneOf(true, false),
  },
  paths: {
    name: isText, note: isText, color: oneOf(...TINTS), memory: (v) => v === undefined || isText(v), started_on: orNull(isDay), position: Number.isFinite, template: orNull(isText),
    steps: (v) => Array.isArray(v) && v.every((x) => isObject(x) && ['id', 'title', 'action', 'why'].every((k) => isText(x[k]))),
  },
  path_steps: { path_id: isText, step_id: isText, local_date: isDay },
  cards: { front: isText, back: isText, topic: orNull(isText), box: Number.isInteger, due_on: isDay },
  card_reviews: { card_id: isText, local_date: isDay, answer: oneOf('again', 'hard', 'good') },
  dates: { title: isText, on_date: isDay, at_time: orNull(isHour), yearly: oneOf(true, false) },
  goals: {
    name: isText, why: isText, unit: isText, target: orNull(isPositive), amount: Number.isFinite, habit_id: orNull(isText), counts_from: orNull(isDay),
    due_on: orNull(isDay), achieved_on: orNull(isDay), position: Number.isFinite,
    steps: (v) => Array.isArray(v) && v.every((x) => isObject(x) && isText(x['id']) && isText(x['title']) && orNull(isDay)(x['done_on'])),
  },
  weekly_reviews: {
    week: isDay, closed_at: orNull(isMoment),
    answers: (v) => Array.isArray(v) && v.every((x) => isObject(x) && ['id', 'question', 'text'].every((k) => isText(x[k]))),
  },
  commitments: {
    starts_on: isDay, days: isPositive, time_zone: isText, quit_asked_at: orNull(isMoment), closed_at: orNull(isMoment),
    habits: (v) => Array.isArray(v) && v.every((x) => isObject(x) && isText(x['id']) && isText(x['title']) && Array.isArray(x['weekdays'])),
  },
  postcards: { postcard: oneOf(...POSTCARDS), dates: (v) => Array.isArray(v) && v.length > 0 && v.every(isDay), seen: oneOf(true, false) },
};
/** Llegaron después de la primera versión de la copia: un archivo anterior no las trae. */
const LATER: readonly SyncTable[] = ['routines', 'focus_sessions', 'paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews', 'commitments'];

/** Si una fila sirve para las pantallas. */
export const isRow = (table: SyncTable, row: unknown): row is Rows[SyncTable] => isObject(row)
  && isText(row['id']) && isMoment(row['created_at']) && isMoment(row['updated_at']) && orNull(isMoment)(row['deleted_at'])
  && Object.entries(SHAPE[table]).every(([key, check]) => check(row[key]))
  && (table !== 'items' || row['kind'] !== 'habit' || (Array.isArray(row['history']) && row['history'].every(isStep)));

/** Revisa el archivo entero antes de tocar nada: o sirve completo, o no se usa. */
export function readBackup(source: unknown): AllRows {
  if (!isObject(source) || source['kind'] !== 'backup' || source['format'] !== FORMAT || !isObject(source['rows'])) throw new Error('No es una copia');
  const rows: Json = { ...Object.fromEntries(LATER.map((t) => [t, []])), ...source['rows'] };
  for (const table of TABLES) {
    const list = rows[table];
    if (!Array.isArray(list)) throw new Error(`Falta ${table}`);
    if (!list.every((row) => isRow(table, row))) throw new Error(`Fila dañada en ${table}`);
  }
  const all = rows as unknown as AllRows;
  return { ...all, items: all.items.map((i) => ({ ...i, identity: i.identity ?? null }) as Item), profiles: all.profiles.map((p) => ({ ...p, ambient: readAmbient(p.ambient), scene: readScene(p.scene), companion: readLook(p.companion), modules: readModules(p.modules), review_day: readReviewDay(p.review_day), review_questions: readQuestions(p.review_questions) })) };
}

/** Las fotos del jardín. Una que no se pueda mostrar se deja pasar: no vale perder la copia por ella. */
const readPhotos = (source: unknown): Photo[] => {
  const list = isObject(source) ? source['photos'] : null;
  return !Array.isArray(list) ? [] : list.flatMap((p) => (isObject(p) && typeof p['id'] === 'string' && typeof p['image'] === 'string'
    && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p['image']) ? [{ id: p['id'], image: p['image'] }] : []));
};

/** Lee una copia de esta app y la suma a lo que hay. */
export async function importFile(repo: Repo, json: string): Promise<{ items: number; logs: number }> {
  const source: unknown = JSON.parse(json);
  const rows = readBackup(source);
  await repo.merge(rows, readPhotos(source));
  const live = (list: { deleted_at: string | null }[]) => list.filter((x) => x.deleted_at === null).length;
  return { items: live(rows.items), logs: live(rows.item_logs) };
}
