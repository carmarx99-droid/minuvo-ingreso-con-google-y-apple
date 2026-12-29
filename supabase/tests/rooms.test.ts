import { afterAll, beforeAll, expect, it } from 'vitest';
import { PLANTS, readRoom, type Room, type SeatState } from '../../src/domain/index.ts';
import { openServer, type Server } from './base.ts';

let db: Server;
let plus: string;
beforeAll(async () => {
  db = await openServer();
  plus = await db.person('plus@ejemplo.test');
  await db.sql(`select gift_plus('plus@ejemplo.test')`);
  await db.as(plus, () => db.sql('select my_plan()')); // la app lo pregunta al entrar, y ahí se abre
}, 60_000);
afterAll(() => db.close());

/** Todo se llama sin sesión, como lo hace la app; menos crear, que es de Plus. */
const call = async <T>(text: string, params: unknown[]) => (await db.as(null, () => db.sql<{ r: T }>(`select ${text} r`, params)))[0]!.r;
type Entry = { key: string; room: Room; error?: string };
const openAs = async (uid: string | null, name = 'Menta', minutes = 25) => (await db.as(uid, () => db.sql<{ r: Entry }>('select room_open($1, $2) r', [minutes, name])))[0]!.r;
const open = (name?: string, minutes?: number) => openAs(plus, name, minutes);
const join = (code: string, name = 'Helecho') => call<Entry>('room_join($1, $2)', [code, name]);
const sync = async (code: string, key: string, state: SeatState, move: number | null = null, start = false) =>
  readRoom(await call('room_sync($1, $2, $3, $4, $5)', [code, key, state, move, start]));

it('crear es solo de Plus, también si alguien se salta la app', async () => {
  await expect(openAs(null)).rejects.toThrow();
  const free = await db.person('gratis@ejemplo.test');
  expect(await openAs(free)).toEqual({ error: 'plus' });
  await db.sql(`select gift_plus('gratis@ejemplo.test')`);
  await db.as(free, () => db.sql('select my_plan()'));
  expect((await openAs(free)).room.code).toHaveLength(5);
  await db.sql(`update entitlements set state = 'revoked' where user_id = $1`, [free]);
  expect(await openAs(free)).toEqual({ error: 'plus' });
});
it('sin cuenta se entra con el código y nadie ve las llaves', async () => {
  const a = await open();
  const { code } = a.room;
  expect(code).toMatch(/^[A-HJKMNP-Z2-9]{5}$/);
  const b = await join(code, ' Helecho ');
  expect(b.room.members.map((m) => m.name)).toEqual(['Menta', 'Helecho']);
  const seen = JSON.stringify(b.room);
  expect(seen).not.toContain(a.key);
  expect(seen).not.toContain(b.key);
  await expect(db.as(null, () => db.sql('select * from room_members'))).rejects.toThrow();
  await expect(db.as(await db.person(), () => db.sql('select * from rooms'))).rejects.toThrow();
  await expect(open('Menta', 60)).rejects.toThrow();
});
it('empieza sola cuando todos están boca abajo, y nadie entra después', async () => {
  const a = await open();
  const { code } = a.room;
  expect((await sync(code, a.key, 'down'))!.started_at).toBeNull(); // sola no es un grupo
  const b = await join(code);
  expect((await sync(code, a.key, 'down'))!.started_at).toBeNull();
  const going = await sync(code, b.key, 'down');
  expect(going!.started_at).toBeGreaterThan(0);
  expect((await sync(code, a.key, 'up'))!.started_at).toBe(going!.started_at);
  expect((await join(code)).error).toBe('started');
});
it('con un toque empieza solo quien la creó', async () => {
  const a = await open();
  const { code } = a.room;
  expect((await sync(code, a.key, 'ready', null, true))!.started_at).toBeNull();
  const b = await join(code);
  expect((await sync(code, b.key, 'ready', null, true))!.started_at).toBeNull();
  expect((await sync(code, a.key, 'ready', null, true))!.started_at).not.toBeNull();
});
it('caben seis; quien perdió la señal no frena a los demás', async () => {
  const a = await open();
  const { code } = a.room;
  const others = [];
  for (const n of [2, 3, 4, 5, 6]) others.push(await join(code, `P${n}`));
  expect((await join(code)).error).toBe('full');
  expect((await join('ZZZZZ')).error).toBe('missing');
  await db.sql(`update room_members set seen_at = now() - interval '1 minute' where code = $1 and seat > 2`, [code]);
  await sync(code, a.key, 'down');
  expect((await sync(code, others[0]!.key, 'down'))!.started_at).not.toBeNull();
});
it('cada llave cambia solo lo suyo, y el gesto les llega a todos', async () => {
  const a = await open();
  const { code } = a.room;
  const b = await join(code);
  await sync(code, b.key, 'ready', 3);
  const seen = await sync(code, a.key, 'here');
  expect(seen).toMatchObject({ touches: 1, move: 3 });
  expect(seen!.members.map((m) => m.state)).toEqual(['here', 'ready']);
  expect(await sync(code, '00000000-0000-4000-8000-000000000000', 'down')).toBeNull();
  await expect(sync(code, a.key, 'otro' as SeatState)).rejects.toThrow();
});
it('salir antes de empezar deja a cargo a otra persona; la última cierra la sala', async () => {
  const a = await open();
  const { code } = a.room;
  const b = await join(code);
  await call('room_leave($1, $2)', [code, a.key]);
  expect(await sync(code, b.key, 'here')).toMatchObject({ host: true, members: [{ name: 'Helecho' }] });
  await call('room_leave($1, $2)', [code, b.key]);
  expect((await join(code)).error).toBe('missing');
});
it('a las 24 horas no queda nada', async () => {
  const a = await open();
  await db.sql(`update rooms set created_at = now() - interval '25 hours' where code = $1`, [a.room.code]);
  expect((await join(a.room.code)).error).toBe('missing');
  await open();
  expect(await db.sql('select 1 from room_members where code = $1', [a.room.code])).toEqual([]);
});

it('nadie escribe su nombre: lo que no es una planta de la lista, o ya está en la sala, se cambia por una libre', async () => {
  const a = await open('Menta');
  const { code } = a.room;
  const names = [(await join(code, 'Menta')), (await join(code, '<b>grosería</b>')), (await join(code, ''))].map((r) => r.room.members.find((m) => m.me)!.name);
  expect(names).not.toContain('Menta');
  expect(new Set(names).size).toBe(3);
  for (const name of names) expect(PLANTS).toContain(name);
});
it('la lista de la base es la misma de la app', async () => {
  const [{ d }] = await db.sql<{ d: string }>(`select pg_get_functiondef('room_plant(text, text)'::regprocedure) d`) as [{ d: string }];
  expect([...d.slice(d.indexOf('array['), d.indexOf('])')).matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...PLANTS]);
});
