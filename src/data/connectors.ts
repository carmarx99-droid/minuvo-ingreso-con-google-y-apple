import { APP_NAME } from '../config/brand.ts';
import { hookUrl, sortHooks, type Instant } from '../domain/index.ts';
import type { Cloud, Problem, Relayed } from './cloud.ts';
import { CLOUD } from './session.ts';
import { clock, db } from './store.ts';

/** Lo que encendió en su cuenta. Se guarda aquí para mostrarlo sin internet. */
export interface Connectors {
  /** La llave de su calendario; null: apagado. */
  feed: string | null;
  hook: string | null;
  /** El webhook está encendido. */
  on: boolean;
}
/** El último envío: cuándo y si llegó. */
export interface HookLast {
  at: Instant;
  ok: boolean;
  /** Lo que respondió el servicio; 0: no respondió. null: pasó el tope del día. */
  status: number | null;
}
const RETRY = 10 * 60_000;
const TRIES = 3;

export function readConnectors(raw: unknown): Connectors {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Connectors, unknown>>;
  const hook = typeof r.hook === 'string' ? hookUrl(r.hook) : null;
  return { feed: typeof r.feed === 'string' && /^[0-9a-f]{64}$/.test(r.feed) ? r.feed : null, hook, on: hook !== null && r.on === true };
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

const save = (change: Partial<Connectors>) => db.transaction('rw', db.meta, async () => {
  const old = readConnectors((await db.meta.get('connectors'))?.value);
  await db.meta.put({ key: 'connectors', value: { ...old, ...change } });
});
const last = (ok: boolean, status: number | null) => db.meta.put({ key: 'hook_last', value: { at: clock.now(), ok, status } });
const problemOf = (error: unknown): Problem => (error as { problem?: Problem }).problem ?? 'server';

export const connectors = {
  /** Trae lo que haya encendido desde otro teléfono. */
  refresh: async (cloud: Cloud): Promise<void> => {
    const now = readConnectors(await cloud.connectors());
    const old = (await db.meta.get('connectors'))?.value;
    if (old === undefined ? now.feed || now.hook : JSON.stringify(old) !== JSON.stringify(now)) await db.meta.put({ key: 'connectors', value: now });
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
