import { APP_NAME } from '../config/brand.ts';
import { hookUrl, sortHooks, type Instant } from '../domain/index.ts';
import type { Cloud, Linked, LinkKind, Problem, Relayed } from './cloud.ts';
import { CLOUD } from './session.ts';
import { clock, db } from './store.ts';

/** Lo que encendió en su cuenta. Se guarda aquí para mostrarlo sin internet. */
export interface Connectors {
  /** La llave de su calendario; null: apagado. */
  feed: string | null;
  hook: string | null;
  /** El webhook está encendido. */
  on: boolean;
  /** Los conectados con permiso. lost: ya no aceptan la llave y hay que conectar otra vez. */
  links: Links;
}
export type Links = Partial<Record<LinkKind, 'on' | 'lost'>>;
const KINDS = ['google', 'outlook', 'notion'] as const satisfies readonly LinkKind[];
const CALENDARS = ['google', 'outlook'] as const;
/** El último envío: cuándo y si llegó. */
export interface HookLast {
  at: Instant;
  ok: boolean;
  /** Lo que respondió el servicio; 0: no respondió. null: pasó el tope del día. */
  status: number | null;
}
/** Un documento para Notion: `body` va sin el título, que allá es el de la página. */
export interface Note {
  name: string;
  title: string;
  body: string;
}
const RETRY = 10 * 60_000;
const TRIES = 3;

export function readConnectors(raw: unknown): Connectors {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Connectors, unknown>>;
  const hook = typeof r.hook === 'string' ? hookUrl(r.hook) : null;
  const links = (typeof r.links === 'object' && r.links !== null ? r.links : {}) as Record<string, unknown>;
  return { feed: typeof r.feed === 'string' && /^[0-9a-f]{64}$/.test(r.feed) ? r.feed : null, hook, on: hook !== null && r.on === true,
    links: Object.fromEntries(KINDS.flatMap((k) => (links[k] === 'on' || links[k] === 'lost' ? [[k, links[k]]] : []))) };
}
export function readHookLast(raw: unknown): HookLast | null {
  const r = raw as Partial<HookLast> | null | undefined;
  return typeof r?.at === 'string' && typeof r.ok === 'boolean' ? { at: r.at, ok: r.ok, status: typeof r.status === 'number' ? r.status : null } : null;
}
export const feedUrl = (token: string): string => `${CLOUD?.url}/functions/v1/calendar/${token}.ics`;

/** Abren el calendario de cada quien con la suscripción ya puesta: solo falta aceptar. */
export const subscribeUrl = (app: 'apple' | 'google' | 'outlook', url: string): string => {
  const webcal = url.replace(/^https?:/, 'webcal:');
  if (app === 'apple') return webcal;
  if (app === 'google') return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  return `https://outlook.live.com/calendar/0/addfromweb?${new URLSearchParams({ url, name: APP_NAME }).toString()}`;
};

const here = async () => readConnectors((await db.meta.get('connectors'))?.value);
const save = (change: Partial<Connectors>) => db.transaction('rw', db.meta, async () => {
  const old = await here();
  if (change.links && JSON.stringify(change.links) !== JSON.stringify(old.links)) await db.meta.bulkDelete(['carried', 'noted']); // uno recién conectado empieza de cero
  await db.meta.put({ key: 'connectors', value: { ...old, ...change } });
});
const last = (ok: boolean, status: number | null) => db.meta.put({ key: 'hook_last', value: { at: clock.now(), ok, status } });
/** Anota lo que el servidor dijo de cada uno. */
const settle = async (said: Partial<Record<LinkKind, Linked>>) => {
  const { links } = await here();
  const next = { ...links };
  for (const kind of KINDS) {
    if (said[kind] === 'lost') next[kind] = 'lost';
    else if (said[kind] === 'off') delete next[kind]; // lo quitó desde otro teléfono
  }
  if (JSON.stringify(next) !== JSON.stringify(links)) await save({ links: next });
};
/**
 * Una huella de lo que va a un calendario: si no cambió, no hay nada que llevar. Trae el día, para revisar al menos
 * una vez en cada uno que el permiso siga vivo.
 */
async function footprint(on: readonly string[]): Promise<string> {
  const sum = (rows: { updated_at: Instant }[]) => rows.reduce((n, r) => (n * 31 + Date.parse(r.updated_at)) % 9_007_199_254_740, rows.length);
  const tasks = await db.items.filter((i) => i.kind === 'task' && i.due_on !== null).toArray();
  const [dates, goals, logs, profile] = await Promise.all([
    db.dates.toArray(), db.goals.toArray(), db.item_logs.where('item_id').anyOf(tasks.map((i) => i.id)).toArray(), db.profiles.toCollection().first(),
  ]);
  return [on.join('+'), clock.today(), profile?.timezone ?? '', ...[dates, tasks, goals, logs].map(sum)].join(' ');
}
/** Lo último que se llevó. `wait`: algo falló y no se intenta antes de ese momento. */
interface Carried { print: string | null; wait: number }
/** El servicio no pudo, u otro teléfono está en eso. */
const [PAUSE, BUSY] = [10 * 60_000, 60_000];
/** Más partes que estas en una sola vuelta es que algo anda mal. */
const PARTS = 15;
const problemOf = (error: unknown): Problem => (error as { problem?: Problem }).problem ?? 'server';

export const connectors = {
  /** Trae lo que haya encendido desde otro teléfono. */
  refresh: async (cloud: Cloud): Promise<void> => {
    const now = readConnectors(await cloud.connectors());
    const old = (await db.meta.get('connectors'))?.value;
    if (old === undefined ? now.feed || now.hook || Object.keys(now.links).length : JSON.stringify(old) !== JSON.stringify(now)) await save(now);
  },
  /** Devuelve la llave nueva; null: quedó apagado. */
  setFeed: async (cloud: Cloud, on: boolean): Promise<string | null> => {
    const feed = await cloud.setFeed(on);
    await save({ feed });
    return feed;
  },
  setHook: async (cloud: Cloud, hook: string | null, on: boolean): Promise<void> => {
    await cloud.setHook(hook, on);
    await save({ hook, on: on && hook !== null });
    if (!on) await db.hooks.clear();
    await db.meta.delete('hook_last'); // lo que pasó con la dirección anterior ya no dice nada
  },
  test: async (cloud: Cloud): Promise<Relayed> => {
    const done = await cloud.relay({ id: `test:${clock.now()}`, event: 'test', date: clock.today(), ready_at: clock.now(), attempts: 0 });
    if (done.result === 'sent' || done.result === 'failed') await last(done.result === 'sent', done.status ?? 0);
    return done;
  },

  /** A dónde ir a dar cada permiso. Vacío si el servidor todavía no ofrece ninguno. */
  doors: async (cloud: Cloud): Promise<Partial<Record<LinkKind, string>>> => {
    const { doors = {} } = await cloud.link({ do: 'doors' });
    return Object.fromEntries(KINDS.flatMap((k) => (doors[k]?.startsWith('https://') ? [[k, doors[k]]] : [])));
  },
  unlink: async (cloud: Cloud, kind: LinkKind): Promise<void> => {
    await cloud.link({ do: 'stop', kind });
    const { links } = await here();
    delete links[kind];
    await save({ links });
  },
  /** Pone Google y Outlook iguales a la app, si algo cambió. No muestra errores: lo que no salió va en la próxima. */
  carry: async (cloud: Cloud): Promise<void> => {
    const { links } = await here();
    const on = CALENDARS.filter((k) => links[k] === 'on');
    if (!on.length) return;
    const [print, old] = [await footprint(on), (await db.meta.get('carried'))?.value as Carried | undefined];
    const now = Date.parse(clock.now());
    if (old?.print === print || (old && old.wait > now)) return;
    const note = (value: Carried) => db.meta.put({ key: 'carried', value });
    try {
      for (let part = 0; part < PARTS; part++) {
        const { result, calendars = {} } = await cloud.link({ do: 'sync' });
        const said = result === 'ok' ? on.map((k) => calendars[k] ?? 'off') : [];
        if (said.includes('more') && !said.includes('retry') && !said.includes('busy')) continue;
        await note(said.includes('retry') ? { print: null, wait: now + PAUSE } : said.includes('busy') ? { print: null, wait: now + BUSY } : { print, wait: 0 });
        if (result === 'ok') await settle(calendars);
        return;
      }
      await note({ print: null, wait: now + PAUSE });
    } catch (error) {
      const problem = problemOf(error);
      if (problem !== 'offline' && problem !== 'session') await note({ print: null, wait: now + PAUSE });
    }
  },
  /** Escribe un documento en Notion. Si ya estaba allá, lo cambia. */
  note: async (cloud: Cloud, doc: Note): Promise<Linked> => {
    const { result } = await cloud.link({ do: 'note', id: doc.name.replace(/\.md$/, ''), title: doc.title, text: doc.body });
    await settle({ notion: result });
    return result;
  },
  /** Lo mismo, solo: si es igual a lo último que llegó, no hace nada. */
  keepNoted: async (cloud: Cloud, doc: Note): Promise<void> => {
    const mark = `${doc.name}\n${doc.title}\n${doc.body}`;
    if ((await db.meta.get('noted'))?.value === mark) return;
    if ((await connectors.note(cloud, doc)) === 'ok') await db.meta.put({ key: 'noted', value: mark });
  },

  /**
   * Envía lo que ya esperó lo suficiente, o todo si la app se está cerrando. Nunca muestra un error:
   * sin red se queda en la cola, y si el servicio falla lo intenta tres veces.
   */
  send: async (cloud: Cloud, all: boolean): Promise<void> => {
    const waiting = await db.hooks.toArray();
    const { ready, old } = sortHooks(all ? waiting.map((w) => (w.attempts ? w : { ...w, ready_at: w.ready_at < clock.now() ? w.ready_at : clock.now() })) : waiting, clock.now());
    await db.hooks.bulkDelete(old.map((w) => w.id));
    const later = (id: string, attempts: number) => (attempts + 1 >= TRIES ? db.hooks.delete(id)
      : db.hooks.update(id, { attempts: attempts + 1, ready_at: new Date(Date.parse(clock.now()) + RETRY * (attempts + 1)).toISOString() }));
    for (const w of ready) {
      if (!(await db.hooks.get(w.id))) continue; // lo deshizo mientras tanto
      try {
        const { result, status = 0 } = await cloud.relay(w);
        if (result === 'sent') await db.hooks.delete(w.id);
        else if (result === 'failed') await later(w.id, w.attempts);
        else { // el servidor dice que no: apagado desde otro teléfono, sin Plus o pasado el tope
          await db.hooks.clear();
          if (result !== 'limit') return void (await save({ on: false }));
          return void (await last(false, null));
        }
        await last(result === 'sent', status);
      } catch (error) {
        const problem = problemOf(error);
        if (problem !== 'offline' && problem !== 'session') await later(w.id, w.attempts);
        return;
      }
    }
  },
};
