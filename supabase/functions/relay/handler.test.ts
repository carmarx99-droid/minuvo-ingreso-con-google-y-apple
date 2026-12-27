import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHandler } from './handler.ts';

const HOOK = 'https://hook.ejemplo.com/abc';
const logs: string[] = [];
const send = vi.fn<typeof fetch>();
const base = vi.fn<typeof fetch>();
const handle = createHandler({ url: 'https://base.test', log: (l) => logs.push(l), send });
const answers = (body: unknown, status = 200) => base.mockImplementation(() => Promise.resolve(Response.json(body, { status })));
beforeEach(() => {
  logs.length = 0;
  send.mockReset().mockImplementation(() => Promise.resolve(new Response('secreto del otro lado', { status: 200 })));
  base.mockReset();
  answers({ url: HOOK });
  vi.stubGlobal('fetch', base);
});
afterEach(() => vi.unstubAllGlobals());

const DONE = { event: 'action_done', id: 'x1', name: 'Leer 15 minutos', date: '2026-12-25' };
const post = (body: unknown, headers: Record<string, string> = { Authorization: 'Bearer sesion', apikey: 'publica' }) =>
  handle(new Request('https://f.test/relay', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const result = async (r: Response) => [r.status, await r.json()] as [number, { result: string; status?: number }];
const sent = () => JSON.parse(send.mock.calls[0]![1]!.body as string) as Record<string, unknown>;

it('pregunta a dónde con la sesión de la persona y envía solo lo necesario', async () => {
  expect(await result(await post({ ...DONE, mood: 2, url: 'https://malo.ejemplo.com', user: 'ana' }))).toEqual([200, { result: 'sent', status: 200 }]);
  const [url, init] = base.mock.calls[0]!;
  expect([url, init!.headers, JSON.parse(init!.body as string)]).toEqual(['https://base.test/rest/v1/rpc/use_hook', { apikey: 'publica', Authorization: 'Bearer sesion', 'Content-Type': 'application/json' }, { test: false }]);
  expect([(send.mock.calls[0]![0] as URL).href, send.mock.calls[0]![1]!.redirect]).toEqual([HOOK, 'manual']);
  expect(sent()).toEqual({ app: expect.any(String) as string, id: 'x1', event: 'action_done', name: 'Leer 15 minutos', date: '2026-12-25', text: 'Hecho: Leer 15 minutos' });
  expect(send.mock.calls[0]![1]!.headers).toEqual({ 'Content-Type': 'application/json' }); // ni la sesión ni la clave salen
});
it('los demás avisos', async () => {
  await post({ event: 'focus_done', id: 'f', name: null, minutes: 25, date: '2026-12-25' });
  expect(sent()).toMatchObject({ event: 'focus_done', minutes: 25, text: 'Enfoque: 25 min' });
  send.mockClear();
  await post({ event: 'closing_saved', date: '2026-12-25', mood: 5, good_things: ['x'] });
  expect(Object.keys(sent()).sort()).toEqual(['app', 'date', 'event', 'id', 'text']);
  await post({ event: 'test', date: '2026-12-25' });
  expect(JSON.parse(base.mock.calls.at(-1)![1]!.body as string)).toEqual({ test: true });
});
it('a Discord le habla en su formato y sin mencionar a nadie', async () => {
  answers({ url: 'https://discord.com/api/webhooks/1/x' });
  await post({ ...DONE, name: '@everyone Leer' });
  expect(sent()).toEqual({ content: 'Hecho: @everyone Leer', allowed_mentions: { parse: [] } });
});
it('nunca llama a una red interna, aunque la base la tuviera guardada', async () => {
  for (const url of ['http://ejemplo.com', 'https://127.0.0.1/', 'https://169.254.169.254/latest/meta-data', 'https://localhost/', 'https://base.internal/', 'https://[::1]/', 'https://ejemplo.com:5432/']) {
    answers({ url });
    expect(await result(await post(DONE)), url).toEqual([200, { result: 'failed', status: 0 }]);
  }
  expect(send).not.toHaveBeenCalled();
});
it('una redirección o un error cuentan como que no llegó, y su respuesta no se devuelve', async () => {
  for (const status of [301, 302, 404, 500]) {
    send.mockImplementation(() => Promise.resolve(new Response(null, { status, headers: { Location: 'https://127.0.0.1/' } })));
    expect(await result(await post(DONE))).toEqual([200, { result: 'failed', status }]);
  }
  send.mockImplementation(() => Promise.reject(new TypeError('sin red')));
  expect(await result(await post(DONE))).toEqual([200, { result: 'failed', status: 0 }]);
  send.mockImplementation(() => Promise.resolve(new Response('secreto del otro lado')));
  expect(JSON.stringify(await result(await post(DONE)))).not.toContain('secreto');
});
it('sin sesión, apagado, sin Plus o pasado el tope no sale nada', async () => {
  for (const headers of [{}, { apikey: 'publica' }, { Authorization: 'Bearer x' }, { Authorization: 'Basic x', apikey: 'p' }] as Record<string, string>[]) expect((await post(DONE, headers)).status).toBe(401);
  expect(base).not.toHaveBeenCalled();
  for (const status of [401, 403]) { answers({}, status); expect((await post(DONE)).status).toBe(401); }
  for (const stop of ['off', 'plan', 'limit']) { answers({ stop }); expect(await result(await post(DONE))).toEqual([200, { result: stop }]); }
  answers({}, 500);
  expect((await post(DONE)).status).toBe(503);
  expect(send).not.toHaveBeenCalled();
});
it('lo mal formado se rechaza antes de preguntar', async () => {
  for (const body of ['', 'no', 'null', '[]', '{}', { ...DONE, event: 'mood' }, { ...DONE, date: 'ayer' }, { ...DONE, name: '' }, { ...DONE, name: 5 }]) expect((await post(body)).status, JSON.stringify(body)).toBe(400);
  expect((await post({ ...DONE, extra: 'x'.repeat(5000) })).status).toBeGreaterThanOrEqual(400);
  expect((await handle(new Request('https://f.test/relay'))).status).toBe(405);
  expect(base).not.toHaveBeenCalled();
});
it('el navegador puede llamarla', async () => {
  const r = await handle(new Request('https://f.test/relay', { method: 'OPTIONS' }));
  expect([r.status, r.headers.get('access-control-allow-origin'), r.headers.get('access-control-allow-headers')]).toEqual([204, '*', 'authorization, apikey, content-type']);
  expect((await post(DONE)).headers.get('access-control-allow-origin')).toBe('*');
});
