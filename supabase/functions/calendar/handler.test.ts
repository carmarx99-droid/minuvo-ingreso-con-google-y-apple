import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHandler } from './handler.ts';

const TOKEN = 'ab'.repeat(32);
const logs: string[] = [];
const handle = createHandler({ url: 'https://base.test', secret: 'sb_secret_prueba', log: (l) => logs.push(l) });
const base = vi.fn<typeof fetch>();
beforeEach(() => { logs.length = 0; base.mockReset(); vi.stubGlobal('fetch', base); });
afterEach(() => vi.unstubAllGlobals());

const get = (path = `/calendar/${TOKEN}.ics`, method = 'GET') => handle(new Request(`https://f.test${path}`, { method }));
const answers = (body: unknown, status = 200) => base.mockImplementation(() => Promise.resolve(Response.json(body, { status })));
const EVENT = { uid: 'u', kind: 'goal', title: 'Leer', day: '2026-12-29', time: null, yearly: false, updated: '2026-12-26T00:58:49.123456+00:00' };

it('con la llave correcta entrega un calendario que se puede suscribir', async () => {
  answers({ zone: 'America/Bogota', events: [EVENT, { ...EVENT, uid: 'v', kind: 'date', title: 'Examen', time: '15:00' }] });
  const r = await get();
  expect([r.status, r.headers.get('content-type'), r.headers.get('cache-control')]).toEqual([200, 'text/calendar; charset=utf-8', 'private, max-age=900']);
  const text = await r.text();
  for (const line of ['SUMMARY:Meta: Leer', 'SUMMARY:Examen', 'DTSTART;TZID=America/Bogota:20261229T150000', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'DTSTAMP:20261226T005849Z']) expect(text).toContain(`\r\n${line}\r\n`);
  const [url, init] = base.mock.calls[0]!;
  expect([url, JSON.parse(init!.body as string), init!.headers]).toEqual(['https://base.test/rest/v1/rpc/calendar_feed', { token: TOKEN }, { apikey: 'sb_secret_prueba', 'Content-Type': 'application/json' }]);
});
it('sin una llave bien escrita ni siquiera pregunta', async () => {
  for (const path of ['/calendar', '/calendar/', '/calendar/abc.ics', `/calendar/${TOKEN}x.ics`, `/calendar/${TOKEN.toUpperCase()}.ics`, `/calendar?token=${TOKEN}`]) expect((await get(path)).status, path).toBe(404);
  for (const method of ['POST', 'PUT', 'DELETE']) expect((await get(undefined, method)).status).toBe(405);
  expect(base).not.toHaveBeenCalled();
});
it('una llave apagada responde 404 y no se guarda en caché', async () => {
  answers(null);
  const r = await get();
  expect([r.status, r.headers.get('cache-control'), r.headers.get('content-type')]).toEqual([404, 'no-store', 'text/plain; charset=utf-8']);
});
it('una falla nuestra es temporal, y ni la llave ni los títulos quedan en el registro', async () => {
  answers({ message: `algo con ${TOKEN}` }, 500);
  expect((await get()).status).toBe(503);
  base.mockImplementation(() => Promise.reject(new TypeError('sin red')));
  expect((await get()).status).toBe(503);
  expect(logs).toEqual(['calendar: falló: base 500', 'calendar: falló: sin red']);
});
it('una fecha imposible no deja a la persona sin calendario', async () => {
  answers({ zone: 'America/Bogota', events: [{ ...EVENT, day: '12026-12-29', time: '10:00' }, EVENT] });
  const text = await (await get()).text();
  expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(1);
});
it('HEAD no lleva cuerpo, y una zona desconocida no lo rompe', async () => {
  answers({ zone: 'Marte/Base', events: [{ ...EVENT, time: '10:00' }] });
  expect(await (await get(undefined, 'HEAD')).text()).toBe('');
  expect(await (await get()).text()).toContain('DTSTART;TZID=UTC:20261229T100000');
});
