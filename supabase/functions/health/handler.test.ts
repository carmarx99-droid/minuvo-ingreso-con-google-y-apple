import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { APP_ID } from '../../../src/config/brand.ts';
import { createHandler, type Health } from './handler.ts';

const APP = 'https://app.ejemplo.com/';
const net = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>();
/** Lo que respondería Supabase. `allowed`: las direcciones escritas en Redirect URLs. */
let world: { site: string; allowed: string[]; verify: number; admin: unknown; adminStatus: number; hotmart: number };
let handle: ReturnType<typeof createHandler>;
beforeEach(() => {
  world = { site: 'http://localhost:3000', allowed: [APP], verify: 303, admin: false, adminStatus: 200, hotmart: 401 };
  net.mockReset().mockImplementation((text) => {
    const url = new URL(text);
    if (url.pathname === '/auth/v1/verify') {
      const asked = url.searchParams.get('redirect_to');
      return Promise.resolve(new Response(null, { status: world.verify, headers: world.verify === 303 ? { Location: `${world.allowed.includes(asked ?? '') ? asked : world.site}#error=access_denied` } : {} }));
    }
    if (url.pathname.endsWith('/i_am_admin')) return Promise.resolve(Response.json(world.admin, { status: world.adminStatus }));
    return Promise.resolve(Response.json({}, { status: world.hotmart }));
  });
  vi.stubGlobal('fetch', net);
  handle = createHandler({ url: 'https://base.test', log: () => undefined });
});
afterEach(() => vi.unstubAllGlobals());
const ask = async (app: string | null, headers: Record<string, string> = {}): Promise<[number, Health]> => {
  const r = await handle(new Request(`https://f.test/health${app === null ? '' : `?app=${encodeURIComponent(app)}`}`, { headers }));
  return [r.status, (await r.json()) as Health];
};
const SESSION = { Authorization: 'Bearer sesion', apikey: 'publica' };

it('dice si la app está entre las direcciones permitidas', async () => {
  expect(await ask(APP)).toEqual([200, { returns: true }]);
  expect(await ask('https://otra.ejemplo.com/')).toEqual([200, { returns: false }]);
  expect(new URL(net.mock.calls[0]![0]).searchParams.get('redirect_to')).toBe(APP);
  expect(net.mock.calls[0]![1]!.redirect).toBe('manual'); // no se sigue: solo se mira
});
it('la app de las tiendas vuelve con su propia dirección', async () => {
  const deep = `${APP_ID}://entrar`;
  expect(await ask(deep)).toEqual([200, { returns: false }]);
  world.allowed = [deep];
  expect(await ask(deep)).toEqual([200, { returns: true }]);
  expect((await ask('otra.app://entrar'))[0]).toBe(400);
});
it('un «sí» se recuerda un rato; un «no» se vuelve a mirar, para que corregirlo se vea al momento', async () => {
  await ask(APP);
  await ask(APP);
  expect(net).toHaveBeenCalledTimes(1);
  world.allowed = [];
  expect(await ask('https://b.ejemplo.com/')).toEqual([200, { returns: false }]);
  world.allowed = ['https://b.ejemplo.com/'];
  expect(await ask('https://b.ejemplo.com/')).toEqual([200, { returns: true }]);
});
it('si Supabase no contesta o cambia, no inventa: no se sabe', async () => {
  world.verify = 429;
  expect(await ask(APP)).toEqual([200, { returns: null }]);
  net.mockImplementation(() => Promise.reject(new TypeError('sin red')));
  expect(await ask(APP, SESSION)).toEqual([200, { returns: null }]);
});
it('el estado de Hotmart es solo para quien administra, y lo decide la base', async () => {
  expect(await ask(APP, SESSION)).toEqual([200, { returns: true }]);
  expect(await ask(APP, { Authorization: 'Bearer sesion' })).toEqual([200, { returns: true }]);
  for (const odd of ['true', 1, { ok: true }]) { world.admin = odd; expect(await ask(APP, SESSION)).toEqual([200, { returns: true }]); }
  world.admin = true;
  world.adminStatus = 401;
  expect(await ask(APP, SESSION)).toEqual([200, { returns: true }]);
  world.adminStatus = 200;
  for (const [status, state] of [[401, 'ready'], [503, 'no_token'], [500, 'down']] as const) {
    world.hotmart = status;
    expect(await ask(APP, SESSION)).toEqual([200, { returns: true, hotmart: state, site: 'http://localhost:3000/' }]);
  }
  const { headers } = net.mock.calls.find(([u]) => u.endsWith('/i_am_admin'))![1]!;
  expect(headers).toMatchObject({ Authorization: 'Bearer sesion', apikey: 'publica' });
});
it('rechaza lo que no es la dirección de una página', async () => {
  for (const bad of [null, '', 'hola', 'javascript:alert(1)', 'file:///etc/passwd', 'https://a:b@ejemplo.com/', `${APP}?x=1`, `${APP}#x`, `https://ejemplo.com/${'a'.repeat(400)}`]) expect((await ask(bad))[0], String(bad)).toBe(400);
  expect((await handle(new Request('https://f.test/health', { method: 'POST' }))).status).toBe(405);
  expect((await handle(new Request('https://f.test/health', { method: 'OPTIONS' }))).status).toBe(204);
  expect(net).not.toHaveBeenCalled();
});
