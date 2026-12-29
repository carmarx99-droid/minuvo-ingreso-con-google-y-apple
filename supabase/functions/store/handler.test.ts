import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { bought, createHandler, type AppleKey } from './handler.ts';

const [ANA, BETO] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
const HOOK = 'aviso-de-revenuecat-para-pruebas';
const later = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const plan = (more: object = {}, it: object = {}, store = 'app_store') => ({ subscriber: {
  entitlements: { plus: { expires_date: later(30), grace_period_expires_date: null, product_identifier: 'plus_mes', ...it } },
  subscriptions: { plus_mes: { store, billing_issues_detected_at: null, unsubscribe_detected_at: null, ...more } },
} });

const net = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
let world: { people: Record<string, object>; cat: number; base: number; apple: number };
let saved: Record<string, unknown>[];
let lines: string[];
beforeEach(() => {
  world = { people: {}, cat: 200, base: 200, apple: 200 };
  saved = [];
  lines = [];
  net.mockReset().mockImplementation((text, init) => {
    const url = new URL(text);
    if (url.pathname === '/auth/v1/user') return Promise.resolve(new Headers(init?.headers).get('authorization') === 'Bearer sesion' ? Response.json({ id: ANA, email: 'ana@ejemplo.test' }) : new Response(null, { status: 401 }));
    if (url.host === 'api.revenuecat.com') return Promise.resolve(Response.json(world.people[url.pathname.split('/').at(-1)!] ?? { subscriber: { entitlements: {}, subscriptions: {} } }, { status: world.cat }));
    if (url.host === 'appleid.apple.com') return Promise.resolve(Response.json({ refresh_token: 'permiso' }, { status: world.apple }));
    saved.push(JSON.parse(init!.body as string) as Record<string, unknown>);
    return Promise.resolve(Response.json('applied', { status: world.base }));
  });
  vi.stubGlobal('fetch', net);
});
afterEach(() => vi.unstubAllGlobals());
const make = (more: Partial<Parameters<typeof createHandler>[0]> = {}) => createHandler({ url: 'https://base.test', secret: 'sb_secret_x', revenuecat: 'sk_x', hook: HOOK, log: (l) => lines.push(l), ...more });
const send = async (body: unknown, authorization: string, handle = make()) => {
  const r = await handle(new Request('https://f.test/store', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { authorization, apikey: 'publica' } }));
  return [r.status, await r.json()] as const;
};
const SESSION = 'Bearer sesion';

it('entiende lo que responde RevenueCat', () => {
  const now = Date.now();
  expect(bought(plan(), now)).toMatchObject({ source: 'app_store', state: 'active' });
  expect(bought(plan({}, {}, 'play_store'), now)).toMatchObject({ source: 'google_play' });
  expect(bought(plan({ unsubscribe_detected_at: later(-1) }), now)?.state).toBe('canceled');
  const grace = later(3);
  expect(bought(plan({ billing_issues_detected_at: later(-1) }, { expires_date: later(-1), grace_period_expires_date: grace }), now)).toEqual({ source: 'app_store', state: 'past_due', until: grace });
  for (const none of [plan({}, { expires_date: later(-1) }), plan({}, {}, 'promotional'), plan({}, { expires_date: null }), {}, null, 'hola', { subscriber: [] }]) expect(bought(none, now)).toBeNull();
  // Google separa el producto de su plan.
  const google = plan({}, { product_identifier: 'plus' }, 'play_store').subscriber;
  expect(bought({ subscriber: { ...google, subscriptions: { 'plus:mes': google.subscriptions.plus_mes } } }, now)?.source).toBe('google_play');
});
it('un aviso no se cree: se pregunta cómo está cada cuenta y eso se anota', async () => {
  world.people[ANA] = plan();
  const event = { type: 'TRANSFER', app_user_id: ANA.toUpperCase(), aliases: ['$RCAnonymousID:abc', ANA], transferred_from: [BETO], expiration_at_ms: 1 };
  expect(await send({ event }, HOOK)).toEqual([200, { result: 'applied' }]);
  expect(saved.map((s) => [s['uid'], s['source_'], s['state_']])).toEqual([[ANA, 'app_store', 'active'], [BETO, null, null]]);
  expect(await send({ event: { type: 'TEST', app_user_id: '$RCAnonymousID:abc' } }, `Bearer ${HOOK}`)).toEqual([200, { result: 'ignored' }]);
});
it('si RevenueCat o la base fallan, pide que lo envíen otra vez', async () => {
  world.cat = 503;
  expect((await send({ event: { app_user_id: ANA } }, HOOK))[0]).toBe(500);
  expect((await send({ do: 'check' }, SESSION))[0]).toBe(502);
  Object.assign(world, { cat: 200, base: 500 });
  expect((await send({ event: { app_user_id: ANA } }, HOOK))[0]).toBe(500);
  expect(lines.join()).not.toContain(ANA);
});
it('una persona solo puede pedir que miren lo suyo', async () => {
  world.people[ANA] = plan();
  expect(await send({ do: 'check', event: { app_user_id: BETO } }, SESSION)).toEqual([200, {}]);
  expect(saved.map((s) => s['uid'])).toEqual([ANA]);
  for (const bad of ['', 'Bearer otra', 'aviso-falso']) expect((await send({ do: 'check' }, bad))[0]).toBe(401);
  expect((await send({ do: 'otra' }, SESSION))[0]).toBe(400);
  expect((await send('no es json', SESSION))[0]).toBe(400);
  expect((await send({ event: { app_user_id: BETO } }, SESSION))[0]).toBe(400);
});
it('sin configurar no acepta avisos, ni uno sin clave', async () => {
  expect((await send({ event: { app_user_id: ANA } }, '', make({ hook: '' })))[0]).toBe(401);
  expect((await send({ do: 'check' }, SESSION, make({ revenuecat: '' })))[0]).toBe(503);
  expect(await send({ do: 'forget', apple: 'codigo' }, SESSION, make({ revenuecat: '' }))).toEqual([200, { apple: false }]);
});
it('al borrar la cuenta, RevenueCat la olvida y Apple corta el ingreso', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const p8 = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64').replace(/(.{64})/g, '$1\n')}\n-----END PRIVATE KEY-----`;
  const apple: AppleKey = { app: 'app.ejemplo', team: 'EQUIPO', key: 'LLAVE', p8 };
  expect(await send({ do: 'forget', apple: 'codigo' }, SESSION, make({ apple }))).toEqual([200, { apple: true }]);
  const calls = net.mock.calls.map(([u, i]) => [u, i?.method] as const);
  expect(calls).toContainEqual([`https://api.revenuecat.com/v1/subscribers/${ANA}`, 'DELETE']);
  const [token, cut] = net.mock.calls.filter(([u]) => u.includes('appleid')).map(([u, i]) => [u, i!.body as URLSearchParams] as const);
  expect(token![1].get('code')).toBe('codigo');
  expect(cut![0]).toBe('https://appleid.apple.com/auth/revoke');
  expect(cut![1].get('token')).toBe('permiso');
  const [head, body, sign] = token![1].get('client_secret')!.split('.') as [string, string, string];
  expect(JSON.parse(Buffer.from(head, 'base64url').toString())).toEqual({ alg: 'ES256', kid: 'LLAVE' });
  expect(JSON.parse(Buffer.from(body, 'base64url').toString())).toMatchObject({ iss: 'EQUIPO', sub: 'app.ejemplo', aud: 'https://appleid.apple.com' });
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, Buffer.from(sign, 'base64url'), new TextEncoder().encode(`${head}.${body}`))).toBe(true);

  world.apple = 400; // un permiso vencido no detiene el borrado
  expect(await send({ do: 'forget', apple: 'viejo' }, SESSION, make({ apple }))).toEqual([200, { apple: false }]);
});
it('contesta a la app antes de enviar', async () => {
  const r = await make()(new Request('https://f.test/store', { method: 'OPTIONS' }));
  expect([r.status, r.headers.get('access-control-allow-headers')]).toEqual([204, 'authorization, apikey, content-type']);
  expect((await make()(new Request('https://f.test/store'))).status).toBe(405);
});
