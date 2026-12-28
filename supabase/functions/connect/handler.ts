// Conecta la cuenta con Google Calendar, Outlook y Notion con el permiso que la persona da en la página de cada uno.
// La app nunca ve esas llaves: aquí se piden, se sellan y se usan. A los calendarios van solo títulos, días y horas;
// a Notion, el documento que la app arma. Nada de eso se guarda: queda una huella para no repetir envíos.
import type { CalendarEvent } from '../../../src/domain/ics.ts';
import { hex, sealer } from './seal.ts';
import { CALENDARS, KINDS, NOTES, SERVICES, Trouble, type Answer, type Call, type Keys, type Kind, type Tokens } from './services.ts';

export interface Env {
  url: string;
  /** Clave del servidor. Supabase la pone sola. */
  secret: string;
  /** La app: ahí termina el permiso, y dice cómo salió. */
  done: string;
  /** Las de cada servicio. Sin ellas, ese servicio no se ofrece y la app usa el enlace privado. */
  keys: Partial<Record<Kind, Keys>>;
  log: (line: string) => void;
  /** Con qué se llama a los servicios de afuera. Las pruebas ponen el suyo. */
  send?: typeof fetch;
}
/**
 * ok: al día. more: falta, hay que pedirlo otra vez. busy: lo está haciendo otro teléfono. retry: el servicio no pudo ahora.
 * lost: hay que conectar de nuevo. off: no está conectado. plan: sin Plus.
 */
export type Sent = 'ok' | 'more' | 'busy' | 'retry' | 'lost' | 'off' | 'plan';

const MAX_BYTES = 200_000;
/** Cuántos cambios caben en una llamada, y cuántos van a la vez. */
const [MOST, TOGETHER] = [240, 4];
/** Pasado esto responde «falta», para no agotar a quien espera ni el tiempo que tiene apartada la conexión. */
const ENOUGH = 30_000;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' };
const kindOf = (v: unknown): Kind | null => KINDS.find((k) => k === v) ?? null;

type Ledger = Record<string, [mark: string, there: string]>;
interface Taken { token: string; place: string | null; sent: Ledger }
interface Feed { zone: string | null; events: (CalendarEvent & { kind: 'date' | 'task' | 'goal' })[] }
const known = (zone: string | null): string => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone ?? 'UTC' });
    return zone ?? 'UTC';
  } catch {
    return 'UTC';
  }
};

export function createHandler({ url, secret, done, keys, log, send = fetch }: Env) {
  const box = sealer(secret);
  const back = `${url}/functions/v1/connect/back`;
  const reply = (status: number, body: object) => Response.json(body, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });
  const leave = (to: string) => new Response(null, { status: 302, headers: { Location: `${done}#conectado=${to}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  const why = (error: unknown) => (error instanceof Error ? error.message : 'error');

  /** La base, con la clave del servidor. */
  async function base<T>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<T> {
    const answer = await fetch(`${url}/rest/v1/${path}`, {
      method: init.method ?? 'POST', signal: AbortSignal.timeout(20_000), ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      headers: { apikey: secret, 'Content-Type': 'application/json', Prefer: init.prefer ?? 'return=minimal', ...(secret.startsWith('eyJ') ? { Authorization: `Bearer ${secret}` } : {}) },
    });
    if (!answer.ok) throw new Error(`base ${answer.status}`);
    const text = await answer.text();
    return (text ? JSON.parse(text) : null) as T;
  }
  const row = (user: string, kind: Kind) => `links?user_id=eq.${user}&kind=eq.${kind}`;
  const save = (user: string, kind: Kind, change: object) => base(row(user, kind), { method: 'PATCH', body: change });

  /** Un servicio de afuera. Sin respuesta es «ahora no», no un error nuestro. */
  const call: Call = async (to, { method, token, basic, form, json, headers }): Promise<Answer> => {
    let answer: Response;
    try {
      answer = await send(to, {
        method: method ?? (form || json !== undefined ? 'POST' : 'GET'), redirect: 'error', signal: AbortSignal.timeout(15_000),
        ...(form ? { body: new URLSearchParams(form).toString() } : json !== undefined ? { body: JSON.stringify(json) } : {}),
        headers: {
          Accept: 'application/json', ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : json !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : basic ? { Authorization: `Basic ${btoa(`${basic.id}:${basic.secret}`)}` } : {}), ...headers,
        },
      });
    } catch {
      throw new Trouble('retry', 'sin respuesta');
    }
    const text = await answer.text().catch(() => '');
    let body: unknown = null;
    try { body = JSON.parse(text); } catch { /* algunos responden vacío */ }
    return { status: answer.status, ok: answer.ok, body: typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {} };
  };

  /** Quién llama, con su propia sesión: solo puede tocar lo suyo. */
  async function person(req: Request): Promise<{ id: string; plus: boolean } | null> {
    const [session, key] = [req.headers.get('authorization') ?? '', req.headers.get('apikey') ?? ''];
    if (!/^Bearer \S+$/i.test(session) || !key) return null;
    const answer = await fetch(`${url}/rest/v1/rpc/link_person`, { method: 'POST', signal: AbortSignal.timeout(10_000), body: '{}', headers: { apikey: key, Authorization: session, 'Content-Type': 'application/json' } });
    if (answer.status === 401 || answer.status === 403) return null;
    if (!answer.ok) throw new Error(`base ${answer.status}`);
    return (await answer.json()) as { id: string; plus: boolean };
  }

  /** Una puerta por servicio disponible. Se piden al mostrar la pantalla, para que el toque la abra al instante. */
  async function doors(user: string): Promise<Partial<Record<Kind, string>>> {
    const open = KINDS.filter((k) => keys[k]);
    if (!open.length) return {};
    await base(`link_trips?user_id=eq.${user}&created_at=lt.${new Date(Date.now() - 30 * 60_000).toISOString()}`, { method: 'DELETE' });
    const states = open.map((kind) => ({ kind, state: [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('') }));
    await base('link_trips', { body: await Promise.all(states.map(async ({ kind, state }) => ({ state: await hex(state), user_id: user, kind }))) });
    return Object.fromEntries(states.map(({ kind, state }) => [kind, SERVICES[kind].door(keys[kind]!, back, state)]));
  }

  /** Volvió de dar el permiso. Aquí no hay sesión: el viaje, de un solo uso, dice de quién es. */
  async function arrive(query: URLSearchParams): Promise<Response> {
    const state = query.get('state') ?? '';
    if (!/^[0-9a-f]{64}$/.test(state)) return leave('no');
    const trip = await base<{ user: string; kind: Kind } | null>('rpc/link_arrive', { body: { state_: await hex(state) } });
    const code = query.get('code');
    const own = trip && keys[trip.kind];
    if (!trip || !own || !code) return leave('no');
    const service = SERVICES[trip.kind];
    const tokens = await service.trade(call, own, back, code);
    if (!tokens) return leave('no');
    const [old] = await base<{ place: string | null; sent: Ledger }[]>(`${row(trip.user, trip.kind)}&select=place,sent`, { method: 'GET' });
    const place = await service.settle(call, tokens.a, old?.place ?? null);
    await base('links?on_conflict=user_id,kind', {
      prefer: 'resolution=merge-duplicates,return=minimal',
      body: { user_id: trip.user, kind: trip.kind, token: await box.seal(tokens), place, sent: place === old?.place ? old.sent : {}, state: 'on', busy_until: '-infinity', updated_at: new Date().toISOString() },
    });
    return leave('listo');
  }

  /** Aparta la conexión, renueva la llave y hace el trabajo. Lo que alcanzó a salir queda anotado aunque algo falle. */
  async function using(user: string, kind: Kind, work: (token: string, place: string, sent: Ledger) => Promise<Sent>): Promise<Sent> {
    const own = keys[kind];
    const [now] = await base<{ state: string }[]>(`${row(user, kind)}&select=state`, { method: 'GET' });
    if (!now || !own) return 'off';
    if (now.state === 'lost') return 'lost';
    const taken = await base<Taken | null>('rpc/link_take', { body: { uid: user, kind_: kind } });
    if (!taken) return 'busy';
    const sent = { ...taken.sent };
    try {
      const old = await box.open<Tokens>(taken.token);
      if (!old || !taken.place) throw new Trouble('lost', 'llave ilegible');
      const tokens = await SERVICES[kind].renew(call, own, old);
      if (tokens.r !== old.r || (kind === 'notion' && tokens.a !== old.a)) await save(user, kind, { token: await box.seal(tokens) }); // la anterior ya no sirve
      return await work(tokens.a, taken.place, sent);
    } catch (error) {
      if (!(error instanceof Trouble)) throw error;
      log(`connect: ${kind}: ${error.message}`);
      if (error.what !== 'lost') return 'retry';
      await save(user, kind, { state: 'lost' });
      return 'lost';
    } finally {
      await save(user, kind, { busy_until: '-infinity', sent, updated_at: new Date().toISOString() }).catch((error: unknown) => log(`connect: falló: ${why(error)}`));
    }
  }

  /** Pone el calendario de allá igual al de la app: solo lo que cambió. */
  const sync = (user: string, kind: keyof typeof CALENDARS, feed: Feed) => using(user, kind, async (token, place, sent) => {
    const calendar = CALENDARS[kind];
    const zone = known(feed.zone);
    const events = await Promise.all(feed.events.filter((e) => /^\d{4}-\d\d-\d\d$/.test(e.day)).map(async (e) => {
      const event = { ...e, title: e.kind === 'goal' ? `Meta: ${e.title}` : e.title, time: e.time?.slice(0, 5) ?? null };
      return { event, mark: (await hex(JSON.stringify([event.title, event.day, event.time, event.yearly, event.time === null ? '' : zone]))).slice(0, 16) };
    }));
    const wanted = new Set(events.map((e) => e.event.uid));
    const jobs: (() => Promise<void>)[] = [
      ...Object.keys(sent).filter((id) => !wanted.has(id)).map((id) => async () => { await calendar.drop(call, token, place, sent[id]![1]); delete sent[id]; }),
      ...events.filter(({ event, mark }) => sent[event.uid]?.[0] !== mark).map(({ event, mark }) => async () => { sent[event.uid] = [mark, await calendar.put(call, token, place, event, zone, sent[event.uid]?.[1] ?? null, mark)]; }),
    ];
    const limit = Date.now() + ENOUGH;
    const now = jobs.slice(0, MOST);
    let next = 0;
    let stop: Trouble | null = null;
    let skipped = 0;
    await Promise.all(Array.from({ length: TOGETHER }, async () => {
      while (next < now.length && !stop && Date.now() < limit) {
        const job = now[next++]!;
        try {
          await job();
        } catch (error) {
          if (!(error instanceof Trouble)) throw error;
          if (error.what === 'skip') skipped++; // una fecha que no acepta no detiene a las demás
          else stop = error;
        }
      }
    }));
    if (stop) throw stop as Trouble;
    if (skipped) log(`connect: ${kind}: ${skipped} sin aceptar`);
    return next < jobs.length ? 'more' : 'ok';
  });

  const note = (user: string, id: string, title: string, text: string) => using(user, 'notion', async (token, place, sent) => {
    const mark = (await hex(`${title}\n${text}`)).slice(0, 16);
    if (sent[id]?.[0] !== mark) sent[id] = [mark, await NOTES.write(call, token, place, title, text, sent[id]?.[1] ?? null)];
    return 'ok';
  });

  /** Devuelve el permiso y borra la llave. Si el servicio no contesta, igual se borra de aquí. */
  async function stop(user: string, kind: Kind) {
    const [link] = await base<{ token: string; place: string | null }[]>(`${row(user, kind)}&select=token,place`, { method: 'GET' });
    const tokens = link && (await box.open<Tokens>(link.token));
    const own = keys[kind];
    if (tokens && own) {
      try {
        await SERVICES[kind].end(call, own, await SERVICES[kind].renew(call, own, tokens), link.place);
      } catch (error) {
        log(`connect: ${kind} al quitar: ${why(error)}`);
      }
    }
    await base(row(user, kind), { method: 'DELETE' });
  }

  return async (req: Request): Promise<Response> => {
    const { pathname, searchParams } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method === 'GET' && pathname.endsWith('/back')) {
      return arrive(searchParams).catch((error: unknown) => { log(`connect: volver: ${why(error)}`); return leave('no'); });
    }
    if (req.method !== 'POST') return reply(405, { result: 'method_not_allowed' });
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return reply(413, { result: 'too_large' });
    try {
      const who = await person(req);
      if (!who) return reply(401, { result: 'session' });
      const raw = await req.text();
      let body: Record<string, unknown>;
      try { body = JSON.parse(raw) as Record<string, unknown>; } catch { return reply(400, { result: 'invalid' }); }
      const kind = kindOf(body['kind']);
      // Quitar y ver qué hay no piden Plus: quien lo perdió debe poder desconectar.
      if (body['do'] === 'stop' && kind) { await stop(who.id, kind); return reply(200, { result: 'ok' }); }
      if (!who.plus) return reply(200, { result: 'plan' });
      if (body['do'] === 'doors') return reply(200, { result: 'ok', doors: await doors(who.id) });
      if (body['do'] === 'sync') {
        const list = (['google', 'outlook'] as const).filter((k) => !kind || k === kind);
        const feed = await base<Feed>('rpc/calendar_of', { body: { me: who.id } });
        const results = await Promise.all(list.map(async (k) => [k, await sync(who.id, k, feed)] as const));
        return reply(200, { result: 'ok', calendars: Object.fromEntries(results) });
      }
      if (body['do'] === 'note') {
        const [id, title, text] = [body['id'], body['title'], body['text']];
        if (typeof id !== 'string' || !/^[\w-]{1,80}$/.test(id) || typeof title !== 'string' || !title.trim() || title.length > 300 || typeof text !== 'string' || raw.length > MAX_BYTES) return reply(400, { result: 'invalid' });
        return reply(200, { result: await note(who.id, id, title.trim(), text) });
      }
      return reply(400, { result: 'invalid' });
    } catch (error) {
      log(`connect: falló: ${why(error)}`);
      return reply(503, { result: 'try_again' });
    }
  };
}
