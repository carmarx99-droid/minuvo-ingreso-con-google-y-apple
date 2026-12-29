import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { openServer, type Server } from './base.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());
beforeEach(() => db.sql('delete from entitlements'));

const later = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const put = async (uid: string, source: string | null, state: string | null = 'active', until: string | null = later(30), asked = new Date().toISOString()) =>
  (await db.sql<{ r: string }>('select store_access($1, $2, $3, $4, $5) r', [uid, source, state, until, asked]))[0]!.r;
const plan = (uid: string) => db.as(uid, async () => (await db.sql<{ p: { source: string; state: string; renews_at: string | null } | null }>('select my_plan() p'))[0]!.p);
const open = async (uid: string) => (await db.sql<{ o: boolean }>('select plus_open($1) o', [uid]))[0]!.o;

it('lo comprado en la tienda abre Plus, y la fecha es la del próximo cobro', async () => {
  const ana = await db.person();
  const until = later(30);
  expect(await put(ana, 'app_store', 'active', until)).toBe('applied');
  expect(await open(ana)).toBe(true);
  const it = (await plan(ana))!;
  expect([it.source, it.state]).toEqual(['app_store', 'active']);
  expect(new Date(it.renews_at!).toISOString()).toBe(until);
  await put(ana, 'app_store', 'canceled', until);
  expect(await plan(ana)).toMatchObject({ state: 'canceled', renews_at: null });
  expect(await open(ana)).toBe(true); // hasta la fecha pagada
});
it('un reembolso o el fin lo cierra, sin tocar lo de Hotmart ni un regalo', async () => {
  const ana = await db.person('ana@ejemplo.test');
  await put(ana, 'google_play');
  expect(await put(ana, null, null, null)).toBe('none');
  expect(await open(ana)).toBe(false);
  await db.sql(`select gift_plus('ana@ejemplo.test')`);
  await plan(ana);
  await put(ana, null, null, null);
  expect(await open(ana)).toBe(true);
});
it('de un teléfono a otro de marca distinta queda una sola compra abierta', async () => {
  const ana = await db.person();
  await put(ana, 'app_store');
  await put(ana, 'google_play');
  expect(await db.sql(`select source, state from entitlements order by source`)).toEqual([{ source: 'app_store', state: 'revoked' }, { source: 'google_play', state: 'active' }]);
});
it('una respuesta vieja no pisa una nueva', async () => {
  const ana = await db.person();
  await put(ana, 'app_store', 'canceled', later(5));
  await put(ana, 'app_store', 'active', later(30), later(-1));
  await put(ana, null, null, null, later(-1));
  expect(await plan(ana)).toMatchObject({ state: 'canceled' });
});
it('borrar la cuenta también borra esa compra; la de Hotmart queda por si vuelve', async () => {
  const ana = await db.person('vuelve@ejemplo.test');
  await db.sql(`select gift_plus('vuelve@ejemplo.test')`);
  await plan(ana);
  await put(ana, 'app_store');
  await db.as(ana, () => db.sql('select delete_account()'));
  expect(await db.sql('select source from entitlements')).toEqual([{ source: 'manual' }]);
  expect(await put(ana, 'app_store')).toBe('unknown');
});
it('una compra de la tienda no se pasa con un código de correo', async () => {
  const [ana, beto] = [await db.person(), await db.person()];
  await put(ana, 'app_store');
  expect((await db.as(ana, () => db.sql<{ t: string | null }>('select offer_purchase() t')))[0]!.t).toBeNull();
  expect(await db.sql('select 1 one from auth.users where id = $1', [ana])).toHaveLength(1);
  expect(await plan(beto)).toBeNull();
});
it('solo la llama el servidor, y solo con datos completos', async () => {
  const ana = await db.person();
  await expect(db.as(ana, () => put(ana, 'app_store'))).rejects.toThrow();
  await expect(db.as(null, () => put(ana, 'app_store'))).rejects.toThrow();
  await expect(put(ana, 'hotmart')).rejects.toThrow();
  await expect(put(ana, 'app_store', 'active', null)).rejects.toThrow();
  await expect(db.sql(`insert into entitlements (source, kind, ref, state, last_event_at) values ('hotmart', 'one_time', 'x', 'active', now())`)).rejects.toThrow();
});
