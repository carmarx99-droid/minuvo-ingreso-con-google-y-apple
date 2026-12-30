import { Dexie, type EntityTable, type Table } from 'dexie';
import { STORAGE_PREFIX } from '../config/brand.ts';
import {
  CLOSING_FROM, DEFAULT_LOOK, DEFAULT_MODULES, REVIEW_DAY,
  type Area, type Card, type CardReview, type Commitment, type DateMark, type DayState, type FocusSession, type Goal, type HookEvent, type Instant, type Item, type ItemLog, type Note,
  type Path, type PathStepDone, type Postcard, type Profile, type Routine, type System, type UUID, type WeeklyReview,
} from '../domain/index.ts';

export interface Rows {
  profiles: Profile;
  areas: Area;
  systems: System;
  items: Item;
  item_logs: ItemLog;
  day_states: DayState;
  notes: Note;
  routines: Routine;
  focus_sessions: FocusSession;
  paths: Path;
  path_steps: PathStepDone;
  cards: Card;
  card_reviews: CardReview;
  postcards: Postcard;
  dates: DateMark;
  goals: Goal;
  weekly_reviews: WeeklyReview;
  commitments: Commitment;
}
export type SyncTable = keyof Rows;
export type AllRows = { [T in SyncTable]: Rows[T][] };
/** Lo que falta enviar. Solo la clave: al enviar se lee la fila más reciente. */
export interface OutboxEntry {
  table: SyncTable;
  id: UUID;
  queued_at: Instant;
  attempts: number;
}

export interface Photo {
  /** El del camino. */
  id: UUID;
  /** Un JPEG como `data:`. */
  image: string;
}

/** Un aviso para el webhook, que espera su turno. No se sincroniza: cada teléfono envía lo que se hizo en él. */
export type HookRow = HookEvent & { id: string; ready_at: Instant; attempts: number };

export type AppDb = Dexie & { [T in SyncTable]: EntityTable<Rows[T], 'id'> } & {
  /** Las fotos del jardín, por camino. No salen del teléfono salvo en la copia de seguridad. */
  photos: EntityTable<Photo, 'id'>;
  outbox: Table<OutboxEntry, [SyncTable, UUID]>;
  hooks: EntityTable<HookRow, 'id'>;
  /** Datos de este teléfono que no se sincronizan. */
  meta: EntityTable<{ key: string; value: unknown }, 'key'>;
};

/** Un día sin nada anotado. */
export const EMPTY_DAY = {
  energy: null, mood: null, rested: false, mission_id: null, closing_energy: null, good_things: [], closed_at: null,
} satisfies Partial<DayState>;

export function openDb(name = STORAGE_PREFIX): AppDb {
  const db = new Dexie(name) as AppDb;
  db.version(1).stores({
    profiles: 'id',
    areas: 'id',
    systems: 'id',
    items: 'id, system_id',
    item_logs: 'id, item_id, local_date',
    day_states: 'id, local_date',
    outbox: '[table+id], queued_at',
    meta: 'key',
  });
  // 2: la mascota se puede vestir.
  db.version(2).stores({}).upgrade((tx) =>
    tx.table<Partial<Profile>>('profiles').toCollection().modify((p) => { p.companion ??= DEFAULT_LOOK; }));
  // 3: módulos a elección en lugar de niveles automáticos, misión, cierre del día y notas.
  db.version(3).stores({ notes: 'id' }).upgrade(async (tx) => {
    const seen = await tx.table<{ value: unknown }>('meta').get('reached');
    const systems = await tx.table('systems').count();
    await tx.table<Partial<Profile> & { disclosure_level?: number | null }>('profiles').toCollection().modify((p) => {
      // Quien ya veía «Todo» lo sigue viendo.
      const had = systems > 0 || Number(p.disclosure_level ?? seen?.value ?? 1) > 1;
      p.modules ??= had ? { ...DEFAULT_MODULES, changes: { systems: true } } : DEFAULT_MODULES;
      p.closing_from ??= CLOSING_FROM;
      delete p.disclosure_level;
    });
    await tx.table<Partial<DayState>>('day_states').toCollection().modify((d) => { Object.assign(d, { ...EMPTY_DAY, ...d }); });
    await tx.table('meta').delete('reached');
    if (await tx.table('items').count()) await tx.table('meta').put({ key: 'choose_level', value: true });
  });
  // 4: sesiones de enfoque y rutinas.
  db.version(4).stores({ routines: 'id', focus_sessions: 'id, local_date' });
  // 5: caminos, repaso y postales.
  db.version(5).stores({ paths: 'id', path_steps: 'id, path_id', cards: 'id', card_reviews: 'id, card_id, local_date', postcards: 'id' });
  // 6: cada hábito puede votar por una identidad.
  db.version(6).stores({}).upgrade((tx) => tx.table<Partial<Item>>('items').toCollection().modify((i) => { i.identity ??= null; }));
  // 7: calendario, metas y revisión semanal.
  db.version(7).stores({ dates: 'id', goals: 'id', weekly_reviews: 'id' }).upgrade((tx) =>
    tx.table<Partial<Profile>>('profiles').toCollection().modify((p) => { p.review_day ??= REVIEW_DAY; p.review_questions ??= null; }));
  // 8: avisos para el webhook.
  db.version(8).stores({ hooks: 'id' });
  // 9: ambiente y escena.
  db.version(9).stores({}).upgrade((tx) =>
    tx.table<Partial<Profile>>('profiles').toCollection().modify((p) => { p.ambient ??= 'daylight'; p.scene ??= 'greenhouse'; }));
  // 10: las fotos del jardín.
  db.version(10).stores({ photos: 'id' });
  // 11: los retos del Modo Estricto. Se vuelve a traer todo una vez: uno firmado en otro teléfono pudo llegar antes que esta versión.
  db.version(11).stores({ commitments: 'id' }).upgrade((tx) => tx.table('meta').delete('cursor'));
  return db;
}
