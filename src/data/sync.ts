import type { UUID } from '../domain/index.ts';
import { isRow } from './backup.ts';
import type { AllRows, AppDb, OutboxEntry, Rows, SyncTable } from './db.ts';
import { keepBoth, ownedBy, pathMoves, SENSITIVE, TABLES, type Clock } from './repo.ts';

export type Change = [table: string, row: Record<string, unknown>];
export type Refused = [table: string, id: string, code: string];
export interface Page {
  rows: Change[];
  cursor: number;
  more: boolean;
}
/** Lo que la sincronización necesita del servidor. En las pruebas es una base en memoria. */
export interface Remote {
  push: (changes: Change[]) => Promise<Refused[]>;
  pull: (since: number) => Promise<Page>;
}
export interface Account {
  id: UUID;
  email: string;
}
/** Lo que la persona autorizó. */
export interface Gate {
  /** Puede subir lo sensible. */
  open: () => boolean;
  /** El servidor no aceptó algo por falta de autorización: hay que volver a preguntarle qué vale. */
  denied: () => void;
}
const OPEN: Gate = { open: () => true, denied: () => undefined };
type AnyRow = Rows[SyncTable];
type Arrived = [SyncTable, AnyRow];

/** Filas y letras por envío. */
const BATCH = 300;
const BATCH_SIZE = 400_000;
/** Columnas con fecha y hora. El servidor las escribe de otra forma y aquí se comparan como texto. */
const MOMENTS = ['created_at', 'updated_at', 'deleted_at', 'paused_at', 'closed_at', 'started_at', 'ended_at', 'quit_asked_at'];

/** Lo que esta versión no conoce o no puede mostrar se deja pasar: no rompe las pantallas ni se borra de la nube. */
function arrive([table, raw]: Change): Arrived[] {
  if (!(TABLES as string[]).includes(table)) return [];
  const row = { ...raw };
  for (const key of MOMENTS) if (typeof row[key] === 'string') row[key] = new Date(row[key]).toISOString();
  return isRow(table as SyncTable, row) ? [[table as SyncTable, row]] : [];
}
/** Medio emoji, por un texto cortado, o un carácter nulo: Postgres rechazaría el envío entero. */
const clean = (_: string, v: unknown) => (typeof v === 'string' ? v.replace(/\p{Surrogate}|\0/gu, '') : v);
/** Una columna que aquí no existe para ese tipo viaja como vacía. */
const depart = (table: SyncTable, row: AnyRow): Change =>
  [table, JSON.parse(JSON.stringify(table === 'items' ? { history: null, ...row } : row, clean)) as Change[1]];

export function createSync(db: AppDb, clock: Pick<Clock, 'now'>, remote: Remote, gate = OPEN) {
  const tx = <R>(work: () => Promise<R>) => db.transaction('rw', [...TABLES.map((t) => db[t]), db.outbox, db.hooks, db.meta, db.photos], async () => work());
  const at = (table: SyncTable) => db.table<AnyRow, UUID>(table);
  const queue = (table: SyncTable, id: UUID) => db.outbox.put({ table, id, queued_at: clock.now(), attempts: 0 });
  const meta = async (key: string) => (await db.meta.get(key))?.value;

  /** Todo lo que cambió, ya completo en memoria: se guarda de una vez o no se guarda. */
  async function fetchSince(since: number): Promise<{ rows: Arrived[]; cursor: number }> {
    const rows: Arrived[] = [];
    let page: Page;
    let cursor = since;
    do {
      page = await remote.pull(cursor);
      rows.push(...page.rows.flatMap(arrive));
      cursor = page.cursor;
    } while (page.more);
    return { rows, cursor };
  }

  /** Envía lo pendiente. Si una fila cambió mientras viajaba, sigue pendiente. */
  async function send(): Promise<void> {
    // Lo sensible sin autorización se queda en el teléfono. Al autorizarlo, `share` lo pone en la cola.
    if (!gate.open()) await db.outbox.filter((e) => SENSITIVE.includes(e.table)).delete();
    const order = (e: OutboxEntry) => TABLES.indexOf(e.table);
    const waiting = (await db.outbox.toArray()).sort((a, b) => order(a) - order(b));
    while (waiting.length) {
      const batch: { table: SyncTable; sent: AnyRow; change: Change }[] = [];
      for (let size = 0; waiting.length && batch.length < BATCH && size < BATCH_SIZE;) {
        const { table, id } = waiting.shift()!;
        const sent = await at(table).get(id);
        if (!sent) {
          await db.outbox.delete([table, id]);
          continue;
        }
        const change = depart(table, sent);
        size += JSON.stringify(change).length;
        batch.push({ table, sent, change });
      }
      if (!batch.length) return;
      const answer = await remote.push(batch.map((b) => b.change));
      const refused = new Set(answer.map(([table, id]) => `${table}/${id}`));
      if (answer.some(([, , code]) => code === '42501')) return gate.denied(); // siguen en la cola, sin contar como un error
      await tx(async () => {
        for (const { table, sent } of batch) {
          const now = await at(table).get(sent.id);
          if (now?.updated_at !== sent.updated_at) continue;
          if (!refused.has(`${table}/${sent.id}`)) await db.outbox.delete([table, sent.id]);
          else await db.outbox.where('[table+id]').equals([table, sent.id]).modify((e) => { e.attempts += 1; });
        }
      });
    }
  }

  /** Lo que llega gana, salvo que aquí haya una edición más nueva sin enviar. Devuelve si hay algo que devolver. */
  const receive = (rows: Arrived[], cursor: number): Promise<boolean> =>
    tx(async () => {
      let answer = false;
      for (const [table, theirs] of rows) {
        const ours = await at(table).get(theirs.id);
        const pending = ours && (await db.outbox.get([table, theirs.id])) !== undefined;
        if (pending && ours.updated_at > theirs.updated_at) {
          const next = keepBoth(ours, theirs);
          await at(table).put({ ...next, rev: theirs.rev });
          continue; // sigue en la cola
        }
        const next = ours ? keepBoth(theirs, ours) : theirs;
        await at(table).put({ ...next, rev: theirs.rev });
        if (next !== theirs) {
          await queue(table, theirs.id);
          answer = true;
        } else if (pending) await db.outbox.delete([table, theirs.id]);
      }
      await db.meta.put({ key: 'cursor', value: cursor });
      return answer;
    });

  const readAll = async () => Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await at(t).toArray()] as const))) as unknown as AllRows;
  const wipe = async () => { for (const table of [...TABLES, 'outbox', 'hooks', 'photos']) await db.table(table).clear(); };
  /** Lo que es de la cuenta y no del teléfono. */
  const forget = async () => { await db.hooks.clear(); await db.meta.bulkDelete(['plan', 'connectors', 'carried', 'noted', 'hook_last', 'shared']); };

  return {
    /** De qué cuenta es lo guardado aquí; null si nunca tuvo una. Sigue al cerrar sesión. */
    owner: async (): Promise<Account | null> => ((await meta('account')) as Account | undefined) ?? null,

    /** Primero envía y después trae: al terminar, los dos lados tienen lo mismo. */
    run: async (): Promise<void> => {
      for (let turn = 0; turn < 3; turn++) {
        await send();
        const since = Number((await meta('cursor')) ?? 0);
        const { rows, cursor } = await fetchSince(since);
        if (cursor === since || !(await receive(rows, cursor))) return;
      }
    },

    /**
     * Une este teléfono con una cuenta. `add` suma lo de los dos; `replace` deja solo lo de la cuenta.
     * El perfil de la cuenta, si ya tiene uno, manda sobre el de este teléfono.
     */
    join: async (account: Account, how: 'add' | 'replace'): Promise<void> => {
      const { rows, cursor } = await fetchSince(0);
      await tx(async () => {
        const before = how === 'add' ? await readAll() : null;
        const local = before && ownedBy(account.id, before);
        const moved = pathMoves(account.id, before?.paths ?? []);
        const photos = before ? await db.photos.toArray() : [];
        await wipe();
        await db.photos.bulkPut(photos.map((p) => ({ ...p, id: moved.get(p.id) ?? p.id })));
        for (const [table, row] of rows) await at(table).put(row);
        for (const table of TABLES) for (const ours of local?.[table] ?? []) {
          const theirs = await at(table).get(ours.id);
          const theyWin = theirs && (table === 'profiles' || theirs.updated_at >= ours.updated_at);
          const next = !theirs ? ours : theyWin ? keepBoth(theirs, ours) : keepBoth(ours, theirs);
          if (next === theirs) continue;
          await at(table).put({ ...next, rev: theirs?.rev ?? 0 });
          await queue(table, ours.id);
        }
        await forget(); // era de la cuenta anterior
        await db.meta.bulkPut([{ key: 'user_id', value: account.id }, { key: 'account', value: account }, { key: 'cursor', value: cursor }]);
      });
    },

    /** Pone en la cola lo sensible que ya estaba en el teléfono, una vez por autorización. */
    share: async (): Promise<void> => {
      const done = (await meta('shared')) === true;
      if (done === gate.open()) return;
      await tx(async () => {
        if (!done) for (const table of SENSITIVE) for (const id of await at(table).toCollection().primaryKeys()) await queue(table, id);
        await db.meta.put({ key: 'shared', value: !done });
      });
    },

    /** La cuenta ya no existe: lo de aquí vuelve a ser solo de este teléfono. */
    part: () => tx(async () => {
      await forget();
      await db.meta.bulkDelete(['account', 'cursor']);
      await db.outbox.clear(); // al crear otra cuenta, `join` vuelve a poner todo en la cola
    }),
    /** Cerró la sesión y dejó sus datos en el teléfono. */
    leave: () => tx(forget),
    /** Deja el teléfono como recién instalado. */
    erase: () => tx(async () => {
      await wipe();
      await db.meta.clear();
    }),
  };
}
export type Sync = ReturnType<typeof createSync>;
