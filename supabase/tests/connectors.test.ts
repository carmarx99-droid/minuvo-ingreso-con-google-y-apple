import { afterAll, beforeAll, expect, it } from 'vitest';
import { v4 } from 'uuid';
import { habit, openServer, row, type Server } from './base.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());

const HOOK = 'https://hook.ejemplo.com/abc';
const call = async <T>(uid: string | null, text: string, params: unknown[] = []) => (await db.as(uid, () => db.sql<{ r: T }>(`select ${text} r`, params)))[0]!.r;
const mine = (uid: string) => call<{ feed: string | null; hook: string | null; on: boolean } | null>(uid, 'my_connectors()');
const feedOn = (uid: string, on = true) => call<string | null>(uid, 'set_feed($1)', [on]);
const setHook = (uid: string, url: string | null, on = true) => call(uid, 'set_hook($1, $2)', [url, on]);
const hookOf = (uid: string, test = false) => call<{ url?: string; stop?: string }>(uid, 'use_hook($1)', [test]);
type Feed = { zone: string; events: { uid: string; kind: string; title: string; day: string; time: string | null; yearly: boolean }[] };
/** Como lo pide la función `calendar`, con el papel del servidor. */
const feed = async (token: string | null) => {
  await db.sql('set role service_role');
  try { return (await db.sql<{ r: Feed | null }>('select calendar_feed($1) r', [token]))[0]!.r; } finally { await db.sql('reset role'); }
};
/** Una cuenta con Plus. */
const plusPerson = async (email = `${v4()}@ejemplo.test`) => {
  const id = await db.person(email);
  await db.sql('select gift_plus($1)', [email]);
  await call(id, 'my_plan()'); // el acceso pasa a su cuenta
  return id;
};
const soon = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

it('nace apagado, y encenderlo da una llave larga, distinta cada vez', async () => {
  const ana = await plusPerson();
  expect(await mine(ana)).toBeNull();
  const first = await feedOn(ana);
  expect(first).toMatch(/^[0-9a-f]{64}$/);
  expect(await mine(ana)).toEqual({ feed: first, hook: null, on: false, links: {} });
  expect(await feed(first)).not.toBeNull();
  const second = await feedOn(ana);
  expect(second).not.toBe(first);
  expect(await feed(first)).toBeNull(); // regenerar corta el enlace anterior
  expect(await feed(second)).not.toBeNull();
  expect(await feedOn(ana, false)).toBeNull();
  expect(await feed(second)).toBeNull();
  expect(await feed(null)).toBeNull(); // apagado no es una llave vacía que sirva para todos
});

it('nadie ve, cambia ni apaga lo de otra persona, y nadie escribe directo en la tabla', async () => {
  const [ana, beto] = [await plusPerson(), await plusPerson()];
  await feedOn(ana);
  await setHook(ana, HOOK);
  const before = await mine(ana);
  expect(await mine(beto)).toBeNull();
  expect(await db.as(beto, () => db.sql('select * from connectors'))).toEqual([]);
  await feedOn(beto, false);
  await setHook(beto, null, false);
  expect(await mine(ana)).toEqual(before);
  for (const uid of [ana, beto]) for (const text of [
    `update connectors set hook_url = 'https://otro.ejemplo.com/'`, `insert into connectors (user_id) values ('${beto}')`, 'delete from connectors', 'select * from app_config', 'update app_config set checkout_year = null',
    `select calendar_feed('${'0'.repeat(64)}')`, `select plus_open('${ana}')`,
  ]) await expect(db.as(uid, () => db.sql(text)), text).rejects.toThrow(/permission denied/);
  for (const text of ['set_feed(true)', 'set_hook(null, false)', 'use_hook(true)', 'my_connectors()']) await expect(call(null, text), text).rejects.toThrow(/permission denied/);
});

it('el calendario trae fechas, tareas pendientes con día y metas con fecha; nada escrito en privado', async () => {
  const ana = await plusPerson();
  const done = row(1, { kind: 'task', title: 'Ya hecha', micro_action: 'x', due_on: soon(1) });
  expect(await db.push(ana, [
    ['profiles', row(1, { id: ana, timezone: 'America/Bogota' })],
    ['dates', row(1, { title: 'Cumpleaños', on_date: '2020-02-29', yearly: true })],
    ['dates', row(1, { title: 'Examen', on_date: soon(3), at_time: '15:00' })],
    ['dates', row(1, { title: 'Borrada', on_date: soon(3), deleted_at: new Date().toISOString() })],
    ['items', row(1, { kind: 'task', title: 'Enviar informe', micro_action: 'Abrirlo', due_on: soon(2) })],
    ['items', row(1, { kind: 'task', title: 'Sin fecha', micro_action: 'x' })],
    ['items', row(1, { kind: 'task', title: 'Muy vieja', micro_action: 'x', due_on: soon(-40) })],
    ['items', row(1, { kind: 'task', title: 'En pausa', micro_action: 'x', due_on: soon(2), paused_at: new Date().toISOString() })],
    ['items', done], ['item_logs', row(1, { item_id: done.id, local_date: soon(0), level: 'full' })],
    ['items', habit(1, { title: 'Hábito' })],
    ['goals', row(1, { name: 'Leer 12 libros', why: 'algo muy privado', target: 12, due_on: soon(5) })],
    ['goals', row(1, { name: 'Lograda', target: 1, due_on: soon(5), achieved_on: soon(0) })],
    ['notes', row(1, { text: 'nota privada' })],
    ['day_states', row(1, { local_date: soon(0), mood: 2, good_things: ['cosa privada'] })],
  ])).toEqual([]);
  const got = (await feed(await feedOn(ana)))!;
  expect(got.zone).toBe('America/Bogota');
  expect(got.events.map((e) => [e.kind, e.title, e.day, e.time, e.yearly])).toEqual([
    ['date', 'Cumpleaños', '2020-02-29', null, true], ['task', 'Enviar informe', soon(2), null, false], ['date', 'Examen', soon(3), '15:00', false], ['goal', 'Leer 12 libros', soon(5), null, false],
  ]);
  expect(JSON.stringify(got)).not.toMatch(/privad|Hábito|mood/);
  // Lo de otra persona no se mezcla.
  const beto = await plusPerson();
  expect((await feed(await feedOn(beto)))!.events).toEqual([]);
});

it('el webhook solo acepta https, se apaga, se quita y tiene un tope diario', async () => {
  const ana = await plusPerson();
  expect(await hookOf(ana)).toEqual({ stop: 'off' });
  for (const url of ['http://ejemplo.com', 'ftp://x', 'hola', `https://ejemplo.com/${'a'.repeat(500)}`]) await expect(setHook(ana, url), url).rejects.toThrow(/check constraint/);
  await setHook(ana, HOOK, false);
  expect(await hookOf(ana)).toEqual({ stop: 'off' });
  expect(await hookOf(ana, true)).toEqual({ url: HOOK }); // la prueba sirve antes de encenderlo
  await setHook(ana, HOOK);
  expect(await hookOf(ana)).toEqual({ url: HOOK });
  await db.sql('update connectors set hook_count = 300 where user_id = $1', [ana]);
  expect(await hookOf(ana)).toEqual({ stop: 'limit' });
  await db.sql('update connectors set hook_day = current_date - 1 where user_id = $1', [ana]);
  expect(await hookOf(ana)).toEqual({ url: HOOK });
  expect((await db.sql('select hook_count from connectors where user_id = $1', [ana]))[0]).toEqual({ hook_count: 1 });
  await setHook(ana, ' ', true);
  expect(await mine(ana)).toEqual({ feed: null, hook: null, on: false, links: {} });
  expect(await hookOf(ana, true)).toEqual({ stop: 'off' });
});

it('pide Plus: el calendario queda vacío, no roto, y vuelve al renovar', async () => {
  const ana = await db.person('ana.plus@ejemplo.test');
  await db.push(ana, [['dates', row(1, { title: 'Examen', on_date: soon(3) })]]);
  const token = await feedOn(ana);
  await setHook(ana, HOOK);
  const state = async () => [(await feed(token))!.events.length, (await hookOf(ana)).stop ?? 'sí'];
  expect(await state()).toEqual([0, 'plan']);
  await db.sql(`select gift_plus('ana.plus@ejemplo.test')`);
  await call(ana, 'my_plan()'); // la compra pasa a su cuenta
  expect(await state()).toEqual([1, 'sí']);
  await db.sql(`update entitlements set valid_until = now() - interval '1 minute' where user_id = $1`, [ana]);
  expect(await state()).toEqual([0, 'plan']);
});

it('al borrar la cuenta se van la llave y la dirección', async () => {
  const ana = await plusPerson();
  const token = await feedOn(ana);
  await db.as(ana, () => db.sql('select delete_account()'));
  expect(await feed(token)).toBeNull();
  expect(await db.sql('select 1 from connectors where user_id = $1', [ana])).toEqual([]);
});

it('una llave inventada no revela nada', async () => {
  for (const token of ['', '0'.repeat(64), v4(), `' or true --`]) expect(await feed(token)).toBeNull();
});
