import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cancellation, chargeDate, purchase, switchPlan } from '../../tests/hotmart.ts';
import { createHandler } from './handler.ts';

const HOTTOK = 'hottok-de-prueba-0123456789';
const logs: string[] = [];
const handle = createHandler({ hottok: HOTTOK, url: 'https://base.test', secret: 'sb_secret_prueba', log: (l) => logs.push(l) });
const base = vi.fn<typeof fetch>();
beforeEach(() => { logs.length = 0; base.mockReset().mockImplementation(() => Promise.resolve(Response.json('applied'))); vi.stubGlobal('fetch', base); });
afterEach(() => vi.unstubAllGlobals());

const post = (body: unknown, headers: Record<string, string> = { 'X-HOTMART-HOTTOK': HOTTOK }) =>
  handle(new Request('https://f.test/hotmart', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const result = async (r: Response) => [r.status, ((await r.json()) as { result: string }).result];
const sent = () => (JSON.parse(base.mock.calls[0]![1]!.body as string) as { p: Record<string, unknown> }).p;
const ok = purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1', next: 30 });

it('sin el Hottok correcto no lee ni guarda nada', async () => {
  for (const headers of [{}, { 'X-HOTMART-HOTTOK': '' }, { 'X-HOTMART-HOTTOK': `${HOTTOK} x` }, { 'X-HOTMART-HOTTOK': HOTTOK.slice(0, -1) }, { Authorization: HOTTOK }] as Record<string, string>[])
    expect(await result(await post(ok, headers)), JSON.stringify(headers)).toEqual([401, 'unauthorized']);
  expect(await result(await post({ ...ok, hottok: HOTTOK }, {}))).toEqual([401, 'unauthorized']); // en el cuerpo no vale
  expect(base).not.toHaveBeenCalled();
});
it('si falta configurar el Hottok, no acepta nada, ni siquiera un aviso sin él', async () => {
  const empty = createHandler({ hottok: '', url: 'https://base.test', secret: 'x', log: () => undefined });
  expect((await empty(new Request('https://f.test', { method: 'POST', body: JSON.stringify(ok) }))).status).toBe(503);
  expect((await empty(new Request('https://f.test', { method: 'POST', body: JSON.stringify(ok), headers: { 'x-hotmart-hottok': '' } }))).status).toBe(503);
  expect(base).not.toHaveBeenCalled();
});
it('lo mal formado se rechaza', async () => {
  for (const body of ['', 'no es json', '[]', '{}', { ...ok, version: '1.0.0' }, { ...ok, id: 5 }, { ...ok, creation_date: 'ayer' }, { ...ok, data: null }])
    expect((await post(body)).status, JSON.stringify(body).slice(0, 40)).toBeGreaterThanOrEqual(400);
  expect(await result(await post({ ...ok, extra: 'x'.repeat(200_001) }))).toEqual([413, 'too_large']);
  expect((await handle(new Request('https://f.test'))).status).toBe(405);
  expect(base).not.toHaveBeenCalled();
});
it('los avisos que no cambian un acceso se responden sin guardarlos', async () => {
  for (const event of ['PURCHASE_OUT_OF_SHOPPING_CART', 'PURCHASE_BILLET_PRINTED', 'PURCHASE_EXPIRED', 'CLUB_FIRST_ACCESS', 'ALGO_NUEVO'])
    expect(await result(await post({ ...ok, event }))).toEqual([200, 'ignored']);
  expect(base).not.toHaveBeenCalled();
});
it('pasa a la base solo lo necesario, sin documento, dirección, teléfono ni nombre', async () => {
  expect(await result(await post(ok))).toEqual([200, 'applied']);
  const [url, init] = base.mock.calls[0]!;
  expect(url).toBe('https://base.test/rest/v1/rpc/process_hotmart_event');
  expect(init!.headers).toEqual({ apikey: 'sb_secret_prueba', 'Content-Type': 'application/json' });
  expect(sent()).toEqual({
    id: ok.id, event: ok.event, creation_date: ok.creation_date, version: '2.0.0',
    data: {
      product: { id: 1000001, name: 'Producto' }, buyer: { email: 'compra@ejemplo.test' },
      purchase: {
        transaction: 'HP0000000001', status: 'APPROVED', approved_date: ok.data.purchase.approved_date, date_next_charge: ok.data.purchase.date_next_charge, recurrence_number: 1,
        offer: { code: 'unico01' }, price: { value: 10, currency_value: 'USD' }, payment: { type: 'CREDIT_CARD' },
      },
      subscription: { status: 'ACTIVE', subscriber: { code: 'SUB1' }, plan: { id: 1, name: 'Mensual' } },
    },
  });
  for (const event of [cancellation({ day: 1, sub: 'S', next: 2 }), switchPlan({ day: 1, sub: 'S', next: 2 }), chargeDate({ day: 1, sub: 'S', next: 2 })]) {
    base.mockClear();
    await post(event);
    expect(JSON.stringify(sent())).not.toMatch(/Privad|3001234567/);
  }
});
it('la clave antigua también va en Authorization', async () => {
  const old = createHandler({ hottok: HOTTOK, url: 'https://base.test', secret: 'eyJhbGciOi.x.y', log: () => undefined });
  await old(new Request('https://f.test', { method: 'POST', headers: { 'x-hotmart-hottok': HOTTOK }, body: JSON.stringify(ok) }));
  expect(base.mock.calls[0]![1]!.headers).toMatchObject({ Authorization: 'Bearer eyJhbGciOi.x.y' });
});
it('si la base falla, pide que lo envíen otra vez; el registro no muestra correos', async () => {
  base.mockImplementationOnce(() => Promise.resolve(new Response('error de compra@ejemplo.test', { status: 500 })));
  expect(await result(await post(ok))).toEqual([500, 'try_again']);
  base.mockImplementationOnce(() => Promise.reject(new TypeError('sin red')));
  expect((await post(ok)).status).toBe(500);
  base.mockImplementationOnce(() => Promise.resolve(Response.json('unknown_offer')));
  expect(await result(await post(ok))).toEqual([200, 'unknown_offer']); // Hotmart desactiva el webhook si ve errores
  expect(logs).toHaveLength(3);
  expect(logs.join()).not.toContain('@');
});
