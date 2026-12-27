import { v4 } from 'uuid';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { openServer, type Server } from './base.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());
const send = (id: string, stars: number, review = '', show = false, uid: string | null = null) => db.as(uid, () => db.sql('select send_rating($1, $2, $3, $4, $5)', [id, stars, review, show, '1.0.0']));
const DENIED = /permission denied/;

it('sin cuenta se envía, se cambia y se borra, y no queda quién fue', async () => {
  const id = v4();
  await send(id, 4, '  Me gusta ');
  await send(id, 5, 'Me encanta', true);
  expect(await db.sql('select stars, review, may_show from ratings')).toEqual([{ stars: 5, review: 'Me encanta', may_show: true }]);
  expect((await db.sql<{ c: string }>(`select column_name c from information_schema.columns where table_name = 'ratings'`)).map((r) => r.c)).not.toContain('user_id');
  await db.as(null, () => db.sql('select drop_rating($1)', [id]));
  expect(await db.sql('select 1 from ratings')).toEqual([]);
});
it('la base revisa lo que llega', async () => {
  await expect(send(v4(), 6)).rejects.toThrow(/check/);
  await expect(send(v4(), 0)).rejects.toThrow(/check/);
  await expect(send(v4(), 5, 'x'.repeat(501))).rejects.toThrow(/check/);
});
it('nadie lee ni escribe la tabla directo, y el resumen es solo de quien administra', async () => {
  const [eva, jefa] = [await db.person(), await db.person('jefa@ejemplo.test')];
  await db.sql(`select make_admin('jefa@ejemplo.test')`);
  await send(v4(), 3, 'Regular');
  for (const who of [null, eva]) for (const text of ['select * from ratings', 'delete from ratings', `update ratings set stars = 1`]) await expect(db.as(who, () => db.sql(text)), text).rejects.toThrow(DENIED);
  await expect(db.as(null, () => db.sql('select admin_ratings()'))).rejects.toThrow(DENIED);
  await expect(db.as(eva, () => db.sql('select admin_ratings()'))).rejects.toThrow(/administra/);
  const [r] = await db.as(jefa, () => db.sql<{ r: { count: number; mean: number; latest: object[] } }>('select admin_ratings() r'));
  expect(r!.r).toMatchObject({ count: 1, mean: 3, latest: [{ stars: 3, review: 'Regular', may_show: false }] });
  expect(r!.r.latest[0]).not.toHaveProperty('id');
});
it('hay un tope diario, y quien ya calificó todavía puede cambiarla', async () => {
  const id = v4();
  await send(id, 4);
  await db.sql(`insert into ratings (id, stars, version) select gen_random_uuid(), 5, '1' from generate_series(1, 500)`);
  await expect(send(v4(), 5)).rejects.toThrow(/demasiadas/);
  await send(id, 2);
  expect(await db.sql('select stars from ratings where id = $1', [id])).toEqual([{ stars: 2 }]);
});
