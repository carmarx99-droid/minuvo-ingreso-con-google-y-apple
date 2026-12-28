import type { Kind } from '../functions/connect/services.ts';

interface Item { [field: string]: unknown }
/**
 * Google, Microsoft y Notion de mentira, con las reglas que importan de cada uno: la llave corta se renueva,
 * un evento repetido se rechaza, y lo que la persona borra allá deja de existir.
 */
export function fakeServices() {
  /** Por calendario: sus eventos. */
  const calendars: Record<'google' | 'outlook', Map<string, Map<string, Item>>> = { google: new Map(), outlook: new Map() };
  const pages = new Map<string, { title: string; body: string; parent: string }>();
  const state = {
    calls: [] as string[],
    /** Ya no acepta las llaves: la persona quitó el permiso allá. */
    revoked: new Set<Kind>(),
    /** Responde 503. */
    down: new Set<Kind>(),
    /** Quitó la casilla del permiso. */
    partial: false,
    /** Códigos de eventos borrados del todo: Google no los devuelve ni los reutiliza. */
    burnt: new Set<string>(),
    shared: ['pagina-elegida'],
    ended: [] as Kind[],
  };
  let n = 0;
  const json = (body: unknown, status = 200) => Response.json(body, { status });
  const none = (status: number) => new Response(null, { status });
  const answer = (to: string, init?: RequestInit): Response => {
    const url = new URL(to);
    const method = init?.method ?? 'GET';
    const raw = typeof init?.body === 'string' ? init.body : '';
    const type = new Headers(init?.headers).get('content-type') ?? '';
    const body = (type.includes('json') && raw ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw))) as Item;
    const auth = new Headers(init?.headers).get('authorization') ?? '';
    const kind: Kind = /google/.test(url.hostname) ? 'google' : /microsoft/.test(url.hostname) ? 'outlook' : 'notion';
    state.calls.push(`${method} ${url.hostname}${url.pathname}`);
    if (state.down.has(kind)) return none(503);

    if (/\/token$/.test(url.pathname)) {
      if (kind === 'notion' ? auth !== `Basic ${btoa('id-notion:secreto-notion')}` : body['client_secret'] !== `secreto-${kind}`) return json({ error: 'invalid_client' }, 401);
      if (state.revoked.has(kind)) return json({ error: 'invalid_grant' }, 400);
      if (body['grant_type'] === 'authorization_code' && body['code'] !== 'codigo-bueno') return json({ error: 'invalid_grant' }, 400);
      return json({ access_token: `corta-${kind}-${++n}`, token_type: 'bearer', ...(state.partial ? {} : { refresh_token: `larga-${kind}${kind === 'google' ? '' : `-${n}`}` }) });
    }
    if (url.pathname.endsWith('/revoke')) { state.ended.push(kind); return none(200); }
    if (!auth.startsWith(`Bearer corta-${kind}-`) || state.revoked.has(kind)) return none(401);

    if (kind === 'notion') {
      if (url.pathname === '/v1/users/me') return json({ object: 'user' });
      if (url.pathname === '/v1/search') return json({ results: state.shared.map((id) => ({ id, parent: { type: 'workspace' } })) });
      const [, id = '', part] = /^\/v1\/pages\/([^/]+)(\/markdown)?$/.exec(url.pathname) ?? [];
      if (id && !pages.has(id)) return none(404);
      if (id && !part) return json({ id });
      if (id) { pages.get(id)!.body = (body['replace_content'] as { new_str: string }).new_str; return json({ id }); }
      const parent = (body['parent'] as { page_id?: string }).page_id ?? 'privada';
      if (parent !== 'privada' && !state.shared.includes(parent) && !pages.has(parent)) return none(404);
      const made = `pagina-${++n}`;
      const title = (body['properties'] as { title: { title: { text: { content: string } }[] } }).title.title[0]!.text.content;
      pages.set(made, { title, body: (body['markdown'] as string | undefined) ?? '', parent });
      return json({ id: made });
    }
    const all = calendars[kind];
    const [, cal = '', events, id = ''] = (kind === 'google' ? /^\/calendar\/v3\/calendars(?:\/([^/]+))?(\/events)?(?:\/([^/]+))?$/ : /^\/v1\.0\/me\/calendars(?:\/([^/]+))?(\/events)?(?:\/([^/]+))?$/).exec(url.pathname) ?? [];
    const direct = /^\/v1\.0\/me\/events\/([^/]+)$/.exec(url.pathname)?.[1]; // Outlook busca un evento sin decir el calendario
    if (direct) {
      const home = [...all.values()].find((c) => c.has(direct));
      if (!home) return none(404);
      if (method === 'DELETE') { home.delete(direct); return none(204); }
      home.set(direct, { ...home.get(direct), ...body });
      return json({ id: direct });
    }
    if (!cal && method === 'POST') { const made = `cal-${++n}`; all.set(made, new Map()); return json({ id: made }); }
    const here = all.get(decodeURIComponent(cal));
    if (!here) return none(404);
    if (!events) { if (method !== 'DELETE') return json({ id: cal }); all.delete(cal); return none(204); }
    if (kind === 'outlook') {
      if ((body['start'] as { timeZone: string }).timeZone === 'Pacific/Chatham') return json({ error: { code: 'TimeZoneNotSupported' } }, 400);
      const made = `evento-${++n}`;
      here.set(made, body);
      return json({ id: made }, 201);
    }
    if (!id) {
      const given = String(body['id']);
      if (!/^[0-9a-v]{5,}$/.test(given)) return none(400);
      if (here.has(given) || state.burnt.has(given)) return none(409);
      here.set(given, body);
      return json({ id: given });
    }
    if (!here.has(id)) return none(method === 'DELETE' ? 410 : 404);
    if (method === 'DELETE') { here.delete(id); return none(204); }
    here.set(id, body);
    return json({ id });
  };
  const send: typeof fetch = (to, init) => Promise.resolve(answer(to instanceof Request ? to.url : to.toString(), init));
  return { send, state, calendars, pages, events: (kind: 'google' | 'outlook') => [...calendars[kind].values()].flatMap((c) => [...c.values()]) };
}
export const FAKE_KEYS = {
  google: { id: 'id-google', secret: 'secreto-google' }, outlook: { id: 'id-outlook', secret: 'secreto-outlook' }, notion: { id: 'id-notion', secret: 'secreto-notion' },
};
