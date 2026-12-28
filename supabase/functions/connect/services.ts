// Lo propio de cada servicio: cómo se le pide permiso y cómo se escribe en él. Siempre lo mínimo:
// en Google, un permiso que solo alcanza el calendario que crea la app; en Outlook, su propio calendario; en Notion, las páginas que la persona eligió.
import { APP_NAME } from '../../../src/config/brand.ts';
import { instantOf, type CalendarEvent } from '../../../src/domain/ics.ts';

export type Kind = 'google' | 'outlook' | 'notion';
export const KINDS: readonly Kind[] = ['google', 'outlook', 'notion'];
export interface Keys { id: string; secret: string }
/** `a`: para llamar ahora. `r`: para pedir otra cuando venza. */
export interface Tokens { a: string; r: string | null }
export type Call = (url: string, init: { method?: string; token?: string; basic?: Keys; form?: Record<string, string>; json?: unknown; headers?: Record<string, string> }) => Promise<Answer>;
export interface Answer { status: number; ok: boolean; body: Record<string, unknown> }
/**
 * lost: ya no hay permiso o la persona borró el calendario; hay que conectar otra vez.
 * retry: el servicio no pudo ahora. skip: no acepta justo esto; lo demás sigue.
 */
export class Trouble extends Error {
  readonly what: 'lost' | 'retry' | 'skip';
  constructor(what: 'lost' | 'retry' | 'skip', detail: string) { super(detail); this.what = what; }
}
/** Qué significa una respuesta que no salió bien. */
export function trouble(a: Answer, where: string): Trouble {
  if (a.status === 401) return new Trouble('lost', `${where} 401`);
  const text = JSON.stringify(a.body);
  if (a.status === 403 && !/rate|quota|limit/i.test(text)) return new Trouble('lost', `${where} 403`);
  if (a.status === 400 || a.status === 422) return new Trouble('skip', `${where} ${a.status}`);
  return new Trouble('retry', `${where} ${a.status}`);
}
const text = (v: unknown) => (typeof v === 'string' && v ? v : null);

export interface Service {
  door: (keys: Keys, back: string, state: string) => string;
  /** Cambia el código de un solo uso por las llaves. null: la persona no dio el permiso completo. */
  trade: (call: Call, keys: Keys, back: string, code: string) => Promise<Tokens | null>;
  renew: (call: Call, keys: Keys, tokens: Tokens) => Promise<Tokens>;
  /** Crea el calendario o la página. Si `old` sigue ahí, lo reutiliza. */
  settle: (call: Call, token: string, old: string | null) => Promise<string>;
  /** Al desconectar: quita lo que creó, si es solo suyo, y devuelve el permiso. */
  end: (call: Call, keys: Keys, tokens: Tokens, place: string | null) => Promise<void>;
}
export interface Calendar extends Service {
  put: (call: Call, token: string, place: string, e: CalendarEvent, zone: string, there: string | null, mark: string) => Promise<string>;
  drop: (call: Call, token: string, place: string, there: string) => Promise<void>;
}

const form = async (call: Call, url: string, keys: Keys, fields: Record<string, string>, old: string | null = null): Promise<Tokens | null> => {
  const a = await call(url, { form: { client_id: keys.id, client_secret: keys.secret, ...fields } });
  if (!a.ok) throw a.status === 400 || a.status === 401 ? new Trouble('lost', `llave ${text(a.body['error']) ?? a.status}`) : new Trouble('retry', `llave ${a.status}`);
  const token = text(a.body['access_token']);
  return token ? { a: token, r: text(a.body['refresh_token']) ?? old } : null;
};
const renewed = (tokens: Tokens | null): Tokens => { if (!tokens) throw new Trouble('lost', 'sin llave'); return tokens; };
const nextDay = (day: string, days = 1) => new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** Cuánto dura algo con hora, igual que en el enlace privado. */
const HOUR = 3_600_000;

const GOOGLE = 'https://www.googleapis.com/calendar/v3';
const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const google: Calendar = {
  door: (keys, back, state) => `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: keys.id, redirect_uri: back, response_type: 'code', scope: GOOGLE_SCOPE, access_type: 'offline', prompt: 'consent', state })}`,
  trade: async (call, keys, back, code) => {
    const got = await form(call, 'https://oauth2.googleapis.com/token', keys, { grant_type: 'authorization_code', code, redirect_uri: back });
    return got?.r ? got : null;
  },
  renew: async (call, keys, { r }) => renewed(await form(call, 'https://oauth2.googleapis.com/token', keys, { grant_type: 'refresh_token', refresh_token: r ?? '' }, r)),
  settle: async (call, token, old) => {
    if (old && (await call(`${GOOGLE}/calendars/${encodeURIComponent(old)}`, { token })).ok) return old;
    const a = await call(`${GOOGLE}/calendars`, { token, json: { summary: APP_NAME } });
    const id = text(a.body['id']);
    if (!a.ok || !id) throw trouble(a, 'crear calendario');
    return id;
  },
  end: async (call, _keys, { a, r }, place) => {
    if (place) await call(`${GOOGLE}/calendars/${encodeURIComponent(place)}`, { method: 'DELETE', token: a });
    await call('https://oauth2.googleapis.com/revoke', { form: { token: r ?? a } });
  },
  put: async (call, token, place, e, zone, there) => {
    const own = e.uid.replaceAll('-', '').toLowerCase(); // el mismo de la app: repetir el envío no lo duplica
    const events = `${GOOGLE}/calendars/${encodeURIComponent(place)}/events`;
    const at = (ms: number) => ({ dateTime: new Date(Date.parse(`${e.day}T${e.time}:00Z`) + ms).toISOString().slice(0, 19), timeZone: zone });
    const json = {
      summary: e.title, status: 'confirmed',
      ...(e.time === null ? { start: { date: e.day }, end: { date: nextDay(e.day) }, transparency: 'transparent' } : { start: at(0), end: at(HOUR) }),
      recurrence: e.yearly ? [`RRULE:FREQ=YEARLY${e.day.endsWith('-02-29') ? ';BYMONTH=2;BYMONTHDAY=-1' : ''}`] : [],
    };
    const change = (id: string) => call(`${events}/${id}`, { method: 'PUT', token, json: { id, ...json } });
    const add = (id: string) => call(events, { token, json: { id, ...json } });
    let id = there ?? own;
    let a = there ? await change(id) : await add(id);
    if (!there && a.status === 409) a = await change(id); // ya estaba: lo había enviado, o lo borraron allá
    if (a.status === 404 || a.status === 410) {
      // Google no reutiliza el código de algo borrado del todo: va con uno nuevo.
      id = `${own}${Date.now().toString(32)}`;
      a = await add(id);
    }
    if (a.status === 404) throw new Trouble('lost', 'el calendario ya no está');
    if (!a.ok) throw trouble(a, 'evento');
    return id;
  },
  drop: async (call, token, place, there) => {
    const a = await call(`${GOOGLE}/calendars/${encodeURIComponent(place)}/events/${there}`, { method: 'DELETE', token });
    if (!a.ok && a.status !== 404 && a.status !== 410) throw trouble(a, 'quitar');
  },
};

const GRAPH = 'https://graph.microsoft.com/v1.0/me';
const MS = 'https://login.microsoftonline.com/common/oauth2/v2.0';
const MS_SCOPE = 'offline_access https://graph.microsoft.com/Calendars.ReadWrite';
const outlook: Calendar = {
  door: (keys, back, state) => `${MS}/authorize?${new URLSearchParams({ client_id: keys.id, redirect_uri: back, response_type: 'code', response_mode: 'query', scope: MS_SCOPE, prompt: 'select_account', state })}`,
  trade: async (call, keys, back, code) => {
    const got = await form(call, `${MS}/token`, keys, { grant_type: 'authorization_code', code, redirect_uri: back, scope: MS_SCOPE });
    return got?.r ? got : null;
  },
  renew: async (call, keys, { r }) => renewed(await form(call, `${MS}/token`, keys, { grant_type: 'refresh_token', refresh_token: r ?? '', scope: MS_SCOPE }, r)),
  settle: async (call, token, old) => {
    if (old && (await call(`${GRAPH}/calendars/${encodeURIComponent(old)}`, { token })).ok) return old;
    let a = await call(`${GRAPH}/calendars`, { token, json: { name: APP_NAME } });
    // Ya tenía uno con ese nombre: Outlook no deja dos iguales.
    if (a.status === 409) a = await call(`${GRAPH}/calendars`, { token, json: { name: `${APP_NAME} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}` } });
    const id = text(a.body['id']);
    if (!a.ok || !id) throw trouble(a, 'crear calendario');
    return id;
  },
  end: async (call, _keys, { a }, place) => {
    if (place) await call(`${GRAPH}/calendars/${encodeURIComponent(place)}`, { method: 'DELETE', token: a });
  },
  put: async (call, token, place, e, zone, there, mark) => {
    /** Outlook no conoce todas las zonas: si rechaza la de la persona, la misma hora va en la universal. */
    const json = (utc: boolean) => {
      const start = e.time === null ? `${e.day}T00:00:00` : utc ? new Date(instantOf(e.day, e.time, zone)).toISOString().slice(0, 19) : `${e.day}T${e.time}:00`;
      const end = e.time === null ? `${nextDay(e.day)}T00:00:00` : new Date(Date.parse(`${start}Z`) + HOUR).toISOString().slice(0, 19);
      const timeZone = utc ? 'UTC' : zone;
      return {
        subject: e.title, isAllDay: e.time === null, showAs: e.time === null ? 'free' : 'busy',
        start: { dateTime: start, timeZone }, end: { dateTime: end, timeZone },
        recurrence: e.yearly ? { pattern: { type: 'absoluteYearly', interval: 1, month: Number(start.slice(5, 7)), dayOfMonth: Number(start.slice(8, 10)) }, range: { type: 'noEnd', startDate: start.slice(0, 10) } } : null,
      };
    };
    const send = (utc: boolean, id: string | null) => (id
      ? call(`${GRAPH}/events/${encodeURIComponent(id)}`, { method: 'PATCH', token, json: json(utc) })
      : call(`${GRAPH}/calendars/${encodeURIComponent(place)}/events`, { token, json: { ...json(utc), transactionId: `${e.uid}-${mark.slice(0, 8)}` } }));
    const either = async (id: string | null) => {
      const a = await send(false, id);
      return a.status === 400 && zone !== 'UTC' ? send(true, id) : a;
    };
    let a = await either(there);
    if (there && a.status === 404) a = await either(null);
    if (a.status === 404) throw new Trouble('lost', 'el calendario ya no está');
    const id = text(a.body['id']) ?? there;
    if (!a.ok || !id) throw trouble(a, 'evento');
    return id;
  },
  drop: async (call, token, _place, there) => {
    const a = await call(`${GRAPH}/events/${encodeURIComponent(there)}`, { method: 'DELETE', token });
    if (!a.ok && a.status !== 404) throw trouble(a, 'quitar');
  },
};
export const CALENDARS = { google, outlook } as const;

const NOTION = 'https://api.notion.com/v1';
const VERSION = { 'Notion-Version': '2026-03-11' };
export interface Notes extends Service {
  write: (call: Call, token: string, place: string, title: string, body: string, there: string | null) => Promise<string>;
}
const titled = (title: string) => ({ title: { title: [{ text: { content: title } }] } });
const notion: Notes = {
  door: (keys, back, state) => `${NOTION}/oauth/authorize?${new URLSearchParams({ client_id: keys.id, redirect_uri: back, response_type: 'code', owner: 'user', state })}`,
  trade: async (call, keys, back, code) => {
    const a = await call(`${NOTION}/oauth/token`, { basic: keys, headers: VERSION, json: { grant_type: 'authorization_code', code, redirect_uri: back } });
    const token = text(a.body['access_token']);
    if (!a.ok || !token) throw new Trouble(a.status >= 500 || a.status === 429 ? 'retry' : 'lost', `llave ${a.status}`);
    return { a: token, r: text(a.body['refresh_token']) };
  },
  renew: async (call, keys, tokens) => {
    // La llave de Notion no vence por reloj: solo se cambia si dejó de servir.
    const now = await call(`${NOTION}/users/me`, { token: tokens.a, headers: VERSION });
    if (now.ok) return tokens;
    if (now.status !== 401) throw trouble(now, 'quién soy');
    if (!tokens.r) throw new Trouble('lost', 'sin llave');
    const a = await call(`${NOTION}/oauth/token`, { basic: keys, headers: VERSION, json: { grant_type: 'refresh_token', refresh_token: tokens.r } });
    const token = text(a.body['access_token']);
    if (!a.ok || !token) throw new Trouble(a.status >= 500 || a.status === 429 ? 'retry' : 'lost', `llave ${a.status}`);
    return { a: token, r: text(a.body['refresh_token']) ?? tokens.r };
  },
  settle: async (call, token, old) => {
    if (old) {
      const page = await call(`${NOTION}/pages/${old}`, { token, headers: VERSION });
      if (page.ok && page.body['in_trash'] !== true && page.body['archived'] !== true) return old;
    }
    // Dentro de la página que eligió; si no eligió ninguna, una suya y privada.
    const found = await call(`${NOTION}/search`, { token, headers: VERSION, json: { filter: { property: 'object', value: 'page' }, page_size: 20 } });
    const pages = (Array.isArray(found.body['results']) ? found.body['results'] : []) as { id?: unknown; parent?: { type?: unknown } }[];
    const chosen = text((pages.find((p) => p.parent?.type === 'workspace') ?? pages[0])?.id);
    const make = (parent: object) => call(`${NOTION}/pages`, { token, headers: VERSION, json: { parent, properties: titled(APP_NAME), icon: { type: 'emoji', emoji: '🌱' } } });
    let a = await make(chosen ? { page_id: chosen } : { workspace: true });
    if (!a.ok && chosen) a = await make({ workspace: true });
    const id = text(a.body['id']);
    if (!a.ok || !id) throw trouble(a, 'crear página');
    return id;
  },
  end: async (call, keys, { a }) => { await call(`${NOTION}/oauth/revoke`, { basic: keys, headers: VERSION, json: { token: a } }); }, // lo escrito se queda: ya es suyo
  write: async (call, token, place, title, body, there) => {
    if (there) {
      const a = await call(`${NOTION}/pages/${there}/markdown`, { method: 'PATCH', token, headers: VERSION, json: { type: 'replace_content', markdown_version: 'v2', replace_content: { new_str: body, allow_deleting_content: true } } });
      if (a.ok) return there;
      if (a.status !== 404 && a.status !== 400) throw trouble(a, 'cambiar página');
      // La borró o la movió a la papelera: va una nueva.
    }
    const a = await call(`${NOTION}/pages`, { token, headers: VERSION, json: { parent: { page_id: place }, properties: titled(title), markdown: body, markdown_version: 'v2' } });
    if (a.status === 404 || (a.status === 400 && /archived|trash/i.test(JSON.stringify(a.body)))) throw new Trouble('lost', 'la página ya no está');
    const id = text(a.body['id']);
    if (!a.ok || !id) throw trouble(a, 'crear página');
    return id;
  },
};
export const NOTES = notion;
export const SERVICES: Readonly<Record<Kind, Service>> = { google, outlook, notion };
