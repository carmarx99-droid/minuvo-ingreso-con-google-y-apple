import { afterAll, beforeAll, expect, it } from 'vitest';
import { v4 } from 'uuid';
import { openServer, row, type Server } from './base.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());

/** Como la función `connect`, con el papel del servidor. */
const server = async <T>(work: () => Promise<T>): Promise<T> => {
  await db.sql('set role service_role');
  try { return await work(); } finally { await db.sql('reset role'); }
};
const ask = async <T>(text: string, params: unknown[] = []) => (await server(() => db.sql<{ r: T }>(`select ${text} r`, params)))[0]?.r ?? null;
const mine = async (uid: string | null, text: string) => (await db.as(uid, () => db.sql<{ r: unknown }>(`select ${text} r`)))[0]!.r;
/** Las filas las escribe la función con la clave del servidor, que en Supabase pasa por encima de estas reglas. */
const link = (uid: string, kind = 'google', state = 'on') => db.sql(`insert into links (user_id, kind, token, place, sent, state) values ($1, $2, 'sellado', 'cal', '{"a":["b","c"]}', $3)`, [uid, kind, state]);
const plus = async () => {
  const email = `${v4()}@ejemplo.test`;
  const id = await db.person(email);
  await db.sql('select gift_plus($1)', [email]);
  await mine(id, 'my_plan()');
  return id;
};
const STATE = 'a'.repeat(64);

it('cada quien ve cuáles tiene conectados, y nadie puede leer la llave ni lo enviado', async () => {
  const [ana, beto] = [await plus(), await plus()];
  await link(ana);
  await link(ana, 'notion', 'lost');
  expect(await mine(ana, 'my_connectors()')).toEqual({ feed: null, hook: null, on: false, links: { google: 'on', notion: 'lost' } });
  expect(await mine(beto, 'my_connectors()')).toBeNull();
  expect(await db.as(beto, () => db.sql('select kind from links'))).toEqual([]);
  for (const text of ['select token from links', 'select sent from links', 'select * from links', 'select * from link_trips', `update links set state = 'on'`, 'delete from links',
    `insert into links (user_id, kind, token) values ('${beto}', 'google', 'x')`, `select link_take('${ana}', 'google')`, `select link_arrive('${STATE}')`, `select calendar_of('${ana}')`])
    for (const uid of [ana, beto]) await expect(db.as(uid, () => db.sql(text)), text).rejects.toThrow(/permission denied/);
  await expect(mine(null, 'link_person()')).rejects.toThrow(/permission denied/);
});

it('dice quién llama y si tiene Plus', async () => {
  const [ana, beto] = [await plus(), await db.person()];
  expect(await mine(ana, 'link_person()')).toEqual({ id: ana, plus: true });
  expect(await mine(beto, 'link_person()')).toEqual({ id: beto, plus: false });
});

it('un viaje sirve una sola vez y vence a la media hora', async () => {
  const ana = await plus();
  const trip = (state: string, ago = '0 minutes') => db.sql(`insert into link_trips values ($1, $2, 'google', now() - $3::interval)`, [state, ana, ago]);
  await trip(STATE);
  expect(await ask('link_arrive($1)', ['b'.repeat(64)])).toBeNull();
  expect(await ask('link_arrive($1)', [STATE])).toEqual({ user: ana, kind: 'google' });
  expect(await ask('link_arrive($1)', [STATE])).toBeNull();
  await trip(STATE, '31 minutes');
  expect(await ask('link_arrive($1)', [STATE])).toBeNull();
  expect(await db.sql('select * from link_trips')).toEqual([]);
});

it('una sola a la vez la toma, y no se toma la que ya no sirve', async () => {
  const ana = await plus();
  await link(ana);
  await link(ana, 'outlook', 'lost');
  expect(await ask('link_take($1, $2)', [ana, 'google'])).toEqual({ token: 'sellado', place: 'cal', sent: { a: ['b', 'c'] } });
  expect(await ask('link_take($1, $2)', [ana, 'google'])).toBeNull();
  await db.sql(`update links set busy_until = now() - interval '1 second' where user_id = $1`, [ana]); // quedó a medias: se libera sola
  expect(await ask('link_take($1, $2)', [ana, 'google'])).not.toBeNull();
  expect(await ask('link_take($1, $2)', [ana, 'outlook'])).toBeNull();
});

it('lleva lo mismo que el enlace privado, y borrar la cuenta borra la llave', async () => {
  const ana = await plus();
  await db.push(ana, [
    ['profiles', row(1, { id: ana, timezone: 'America/Bogota' })],
    ['dates', row(1, { title: 'Examen', on_date: '2027-03-01', at_time: '15:00' })],
    ['notes', row(1, { kind: 'journal', body: 'Privado', local_date: '2027-03-01' })],
  ]);
  const feed = String(await mine(ana, 'set_feed(true)'));
  const own = await ask<{ zone: string; events: { title: string }[] }>('calendar_of($1)', [ana]);
  expect([own!.zone, own!.events.map((e) => e.title)]).toEqual(['America/Bogota', ['Examen']]);
  expect(await ask('calendar_feed($1)', [feed])).toEqual(own);
  await link(ana);
  await db.sql('delete from auth.users where id = $1', [ana]);
  expect(await db.sql('select * from links where user_id = $1', [ana])).toEqual([]);
});
