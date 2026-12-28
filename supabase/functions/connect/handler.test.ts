import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { APP_NAME } from '../../../src/config/brand.ts';
import { FAKE_KEYS, fakeServices } from '../../tests/services.ts';
import { createHandler, type Env } from './handler.ts';
import { sealer } from './seal.ts';

const ANA = '11111111-1111-4111-8111-111111111111';
const ID = (n: number) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
interface Link { user_id: string; kind: string; token: string; place: string | null; sent: Record<string, [string, string]>; state: string; busy: boolean }
let links: Link[], trips: { state: string; user_id: string; kind: string }[], logs: string[], plus: boolean, zone: string | null, events: object[];
let there: ReturnType<typeof fakeServices>;
let handle: (req: Request) => Promise<Response>;
const make = (env: Partial<Env> = {}) => createHandler({ url: 'https://base.test', secret: 'sb_secret_prueba', done: 'https://app.test/', keys: FAKE_KEYS, log: (l) => logs.push(l), send: there.send, ...env });
/** La base, con lo justo: las reglas de verdad se prueban en `links.test.ts` y en el navegador. */
const base = (to: string, init?: RequestInit): Response => {
  const url = new URL(to);
  const body = init?.body ? (JSON.parse(init.body as string) as Record<string, string>) : {};
  const q = (k: string) => url.searchParams.get(k)?.replace(/^eq\./, '');
  const server = new Headers(init?.headers).get('apikey') === 'sb_secret_prueba';
  if (url.pathname.endsWith('/link_person')) return new Headers(init?.headers).get('authorization') === 'Bearer ana' ? Response.json({ id: ANA, plus }) : new Response(null, { status: 401 });
  if (!server) return new Response(null, { status: 403 });
  if (url.pathname.endsWith('/calendar_of')) return Response.json({ zone, events });
  if (url.pathname.endsWith('/link_arrive')) {
    const trip = trips.find((t) => t.state === body['state_']);
    trips = trips.filter((t) => t !== trip);
    return Response.json(trip ? { user: trip.user_id, kind: trip.kind } : null);
  }
  const mine = links.find((l) => l.user_id === (q('user_id') ?? body['uid'] ?? body['user_id']) && l.kind === (q('kind') ?? body['kind_'] ?? body['kind']));
  if (url.pathname.endsWith('/link_take')) {
    if (!mine || mine.busy || mine.state !== 'on') return Response.json(null);
    mine.busy = true;
    return Response.json({ token: mine.token, place: mine.place, sent: mine.sent });
  }
  if (url.pathname.endsWith('/link_trips')) { if (init?.method === 'POST') trips.push(...(body as unknown as typeof trips)); return new Response(null, { status: 204 }); }
  if (init?.method === 'GET') return Response.json(mine ? [mine] : []);
  if (init?.method === 'DELETE') links = links.filter((l) => l !== mine);
  else {
    const row = { ...mine, ...body, busy: 'busy_until' in body ? false : mine?.busy ?? false } as unknown as Link;
    links = [...links.filter((l) => l !== mine), row];
  }
  return new Response(null, { status: 204 });
};
beforeEach(() => {
  [links, trips, logs, plus, zone, events] = [[], [], [], true, 'America/Bogota', []];
  there = fakeServices();
  handle = make();
  vi.stubGlobal('fetch', (to: string, init?: RequestInit) => Promise.resolve(base(to, init)));
});
afterEach(() => vi.unstubAllGlobals());

const ask = async (body: object, who = 'ana') => {
  const r = await handle(new Request('https://f.test/connect', { method: 'POST', body: JSON.stringify(body), headers: { authorization: `Bearer ${who}`, apikey: 'k' } }));
  return { status: r.status, ...((await r.json()) as { result: string; doors?: Record<string, string>; calendars?: Record<string, string> }) };
};
const come = async (query: Record<string, string>) => (await handle(new Request(`https://f.test/connect/back?${new URLSearchParams(query)}`))).headers.get('location');
const connect = async (kind: string) => {
  const { doors } = await ask({ do: 'doors' });
  const state = new URL(doors![kind]!).searchParams.get('state')!;
  return come({ code: 'codigo-bueno', state });
};
const event = (n: number, extra: object = {}) => ({ uid: ID(n), kind: 'date', title: `Fecha ${n}`, day: '2027-01-05', time: null, yearly: false, updated: '2026-12-26T00:00:00Z', ...extra });
const link = (kind: string) => links.find((l) => l.kind === kind);

it('solo ofrece los servicios que tienen sus claves, y a Google le pide lo mínimo', async () => {
  const { doors } = await ask({ do: 'doors' });
  expect(Object.keys(doors!)).toEqual(['google', 'outlook', 'notion']);
  const google = new URL(doors!['google']!);
  expect([google.searchParams.get('scope'), google.searchParams.get('access_type'), google.searchParams.get('redirect_uri')])
    .toEqual(['https://www.googleapis.com/auth/calendar.app.created', 'offline', 'https://base.test/functions/v1/connect/back']);
  expect(JSON.stringify(doors)).not.toContain('secreto');
  expect(trips.map((t) => t.state)).not.toContain(google.searchParams.get('state')); // la base solo tiene su huella
  handle = make({ keys: {} });
  expect((await ask({ do: 'doors' })).doors).toEqual({});
});

it.each(['google', 'outlook'] as const)('%s: conecta, lleva las fechas, cambia, quita y no repite lo que ya está', async (kind) => {
  events = [event(1), event(2, { time: '15:00:00' }), event(3, { kind: 'goal', title: 'Leer', yearly: true, day: '2024-02-29' })];
  expect(await connect(kind)).toBe('https://app.test/#conectado=listo');
  expect(link(kind)!.token).not.toContain('larga');
  expect((await ask({ do: 'sync' })).calendars).toEqual({ google: 'off', outlook: 'off', [kind]: 'ok' });
  const name = kind === 'google' ? 'summary' : 'subject';
  expect(there.events(kind).map((e) => e[name]).sort()).toEqual(['Fecha 1', 'Fecha 2', 'Meta: Leer']);
  const timed = there.events(kind).find((e) => e[name] === 'Fecha 2')!;
  expect([timed['start'], timed['end']]).toEqual([{ dateTime: '2027-01-05T15:00:00', timeZone: 'America/Bogota' }, { dateTime: '2027-01-05T16:00:00', timeZone: 'America/Bogota' }]);
  const whole = there.events(kind).find((e) => e[name] === 'Fecha 1')!;
  expect([whole['start'], whole['end']]).toEqual(kind === 'google' ? [{ date: '2027-01-05' }, { date: '2027-01-06' }]
    : [{ dateTime: '2027-01-05T00:00:00', timeZone: 'America/Bogota' }, { dateTime: '2027-01-06T00:00:00', timeZone: 'America/Bogota' }]);
  const yearly = there.events(kind).find((e) => e[name] === 'Meta: Leer')!;
  expect(yearly['recurrence']).toEqual(kind === 'google' ? ['RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1']
    : { pattern: { type: 'absoluteYearly', interval: 1, month: 2, dayOfMonth: 29 }, range: { type: 'noEnd', startDate: '2024-02-29' } });

  there.state.calls.length = 0;
  await ask({ do: 'sync' });
  expect(there.state.calls.filter((c) => c.includes('events'))).toEqual([]);

  events = [event(1, { title: 'Otro nombre' }), event(2, { time: '15:00:00' })];
  await ask({ do: 'sync' });
  expect(there.events(kind).map((e) => e[name]).sort()).toEqual(['Fecha 2', 'Otro nombre']);
  expect(logs).toEqual([]);
});

it('lo que la persona borró allá vuelve solo si cambia, y si borró el calendario se le avisa', async () => {
  events = [event(1)];
  await connect('google');
  await ask({ do: 'sync' });
  [...there.calendars.google.values()][0]!.clear();
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('ok');
  expect(there.events('google')).toHaveLength(0);
  events = [event(1, { title: 'Nuevo' })];
  await ask({ do: 'sync' });
  expect(there.events('google')).toHaveLength(1);
  there.calendars.google.clear();
  events = [event(1, { title: 'Otra vez' })];
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('lost');
  expect(link('google')!.state).toBe('lost');
  expect(await connect('google')).toMatch(/=listo$/); // conectar de nuevo lo rehace
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('ok');
  expect(there.events('google')).toHaveLength(1);
});

it('un código que Google ya no deja usar se cambia por otro', async () => {
  events = [event(1)];
  await connect('google');
  await ask({ do: 'sync' });
  [...there.calendars.google.values()][0]!.clear();
  there.state.burnt.add(ID(1).replaceAll('-', ''));
  events = [event(1, { title: 'Otra vez' })];
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('ok');
  expect(there.events('google').map((e) => e['summary'])).toEqual(['Otra vez']);
  events = [event(1, { title: 'Y otra' })];
  await ask({ do: 'sync' });
  expect(there.events('google').map((e) => e['summary'])).toEqual(['Y otra']);
});

it('conectar otra vez con el calendario vivo usa el mismo y no duplica', async () => {
  events = [event(1), event(2)];
  await connect('outlook');
  await ask({ do: 'sync' });
  await connect('outlook');
  await ask({ do: 'sync' });
  expect([there.calendars.outlook.size, there.events('outlook').length]).toEqual([1, 2]);
});

it('si quitó el permiso hay que conectar de nuevo; si el servicio está caído se intenta después', async () => {
  events = [event(1)];
  await connect('google');
  there.state.down.add('google');
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('retry');
  expect(link('google')!.state).toBe('on');
  there.state.down.clear();
  there.state.revoked.add('google');
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('lost');
  expect((await ask({ do: 'sync' })).calendars!['google']).toBe('lost');
});

it('dos teléfonos no envían a la vez, y muchas fechas salen por partes', async () => {
  events = Array.from({ length: 300 }, (_, i) => event(i));
  await connect('google');
  const both = await Promise.all([ask({ do: 'sync', kind: 'google' }), ask({ do: 'sync', kind: 'google' })]);
  expect(both.map((r) => r.calendars!['google']).sort()).toEqual(['busy', 'more']);
  expect((await ask({ do: 'sync', kind: 'google' })).calendars!['google']).toBe('ok');
  expect(there.events('google')).toHaveLength(300);
});

it('una zona que Outlook no conoce va en la hora universal', async () => {
  zone = 'Pacific/Chatham'; // +13:45 en enero
  events = [event(1, { time: '10:00:00' })];
  await connect('outlook');
  expect((await ask({ do: 'sync' })).calendars!['outlook']).toBe('ok');
  expect(there.events('outlook')[0]!['start']).toEqual({ dateTime: '2027-01-04T20:15:00', timeZone: 'UTC' });
});

it('Notion: escribe dentro de la página elegida, la cambia sin duplicar y la rehace si la borran', async () => {
  expect(await connect('notion')).toMatch(/=listo$/);
  const [home] = [...there.pages];
  expect(home![1]).toMatchObject({ title: APP_NAME, parent: 'pagina-elegida' });
  const send = (text: string) => ask({ do: 'note', id: 'app-semana-2026-12-21', title: 'Revisión semanal', text });
  expect((await send('Hola')).result).toBe('ok');
  expect((await send('Hola, otra vez')).result).toBe('ok');
  const notes = () => [...there.pages.values()].filter((p) => p.parent === home![0]);
  expect(notes()).toEqual([{ title: 'Revisión semanal', body: 'Hola, otra vez', parent: home![0] }]);
  for (const id of there.pages.keys()) if (id !== home![0]) there.pages.delete(id);
  expect((await send('Tercera')).result).toBe('ok');
  expect(notes()).toHaveLength(1);
  there.pages.clear();
  expect((await send('Cuarta')).result).toBe('lost');
  expect(JSON.stringify(links)).not.toContain('Hola'); // no se guarda lo escrito
});
it('Notion sin ninguna página elegida crea una privada', async () => {
  there.state.shared = [];
  await connect('notion');
  expect([...there.pages.values()][0]).toMatchObject({ title: APP_NAME, parent: 'privada' });
});

it('volver sin permiso, con un código malo, dos veces o con un viaje inventado no conecta nada', async () => {
  const state = async () => new URL((await ask({ do: 'doors' })).doors!['google']!).searchParams.get('state')!;
  expect(await come({ error: 'access_denied', state: await state() })).toMatch(/=no$/);
  expect(await come({ code: 'codigo-malo', state: await state() })).toMatch(/=no$/);
  expect(await come({ code: 'codigo-bueno', state: 'f'.repeat(64) })).toMatch(/=no$/);
  expect(await come({ code: 'codigo-bueno' })).toMatch(/=no$/);
  there.state.partial = true;
  expect(await come({ code: 'codigo-bueno', state: await state() })).toMatch(/=no$/);
  there.state.partial = false;
  expect(links).toEqual([]);
  const once = await state();
  expect(await come({ code: 'codigo-bueno', state: once })).toMatch(/=listo$/);
  expect(await come({ code: 'codigo-bueno', state: once })).toMatch(/=no$/);
});

it('desconectar quita el calendario y devuelve el permiso, también sin Plus o con el servicio caído', async () => {
  events = [event(1)];
  await connect('google');
  await ask({ do: 'sync' });
  plus = false;
  expect((await ask({ do: 'sync' })).result).toBe('plan');
  expect((await ask({ do: 'doors' })).result).toBe('plan');
  expect((await ask({ do: 'stop', kind: 'google' })).result).toBe('ok');
  expect([links, there.calendars.google.size, there.state.ended]).toEqual([[], 0, ['google']]);
  plus = true;
  await connect('notion');
  there.state.down.add('notion');
  expect((await ask({ do: 'stop', kind: 'notion' })).result).toBe('ok');
  expect(links).toEqual([]);
});

it('sin sesión no hace nada, y rechaza lo que no entiende', async () => {
  expect((await ask({ do: 'doors' }, 'otra')).status).toBe(401);
  for (const body of [{}, { do: 'borrar' }, { do: 'stop', kind: 'dropbox' }, { do: 'note', id: '../x', title: 't', text: '' }, { do: 'note', id: 'x', title: ' ', text: '' }]) expect((await ask(body)).status, JSON.stringify(body)).toBe(400);
  expect((await handle(new Request('https://f.test/connect'))).status).toBe(405);
});

it('las llaves selladas solo se abren con la misma clave', async () => {
  const text = await sealer('una').seal({ a: 'secreta' });
  expect(text).not.toContain('secreta');
  expect(await sealer('una').open(text)).toEqual({ a: 'secreta' });
  expect(await sealer('otra').open(text)).toBeNull();
  expect(await sealer('una').open('basura')).toBeNull();
});
