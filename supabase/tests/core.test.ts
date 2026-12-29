import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { v4 } from 'uuid';
import { TABLES } from '../../src/data/repo.ts';
import { habit, openServer, row, type Server } from './base.ts';

let db: Server;
let ana: string;
let beto: string;
beforeAll(async () => {
  db = await openServer();
  ana = await db.person();
  beto = await db.person();
}, 60_000);
afterAll(() => db.close());

const refused = async (uid: string, table: string, r: Record<string, unknown>) => (await db.push(uid, [[table, r]])).length === 1;
const saved = async (uid: string, table: string, r: Record<string, unknown>) => !(await refused(uid, table, r));
const read = <T = Record<string, unknown>>(uid: string, text: string, params: unknown[] = []) => db.as(uid, () => db.sql<T>(text, params));

describe('acceso', () => {
  it('toda tabla de la app tiene RLS, y ninguna permite borrar ni entrar sin sesión', async () => {
    const tables = await db.sql<{ name: string; rls: boolean; policies: number; out: boolean; gone: boolean }>(`
      select c.relname as name, c.relrowsecurity as rls, (select count(*)::int from pg_policy where polrelid = c.oid) as policies,
        has_table_privilege('anon', c.oid, 'select, insert, update, delete') as out,
        has_table_privilege('authenticated', c.oid, 'delete, truncate') as gone
      from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'`);
    /** Las del cobro y los conectores: la persona solo puede leer su compra y sus enlaces. */
    const closed: Record<string, number> = { entitlements: 1, hotmart_events: 0, hotmart_offers: 0, purchase_links: 0, connectors: 1, links: 1, link_trips: 0, app_config: 0, admin_log: 0, daily_counts: 0, consents: 1, staff: 0, ratings: 0, rooms: 0, room_members: 0 };
    expect(tables.map((t) => t.name).sort()).toEqual([...TABLES, ...Object.keys(closed)].sort());
    for (const t of tables) expect(t, t.name).toEqual({ name: t.name, rls: true, policies: closed[t.name] ?? 3, out: false, gone: false });
  });
  it('una tabla o secuencia nueva nace cerrada, y el contador de cambios no se puede tocar', async () => {
    await db.sql('create table prueba_nueva (id int)');
    const [r] = await db.sql(`select has_table_privilege('anon', 'prueba_nueva', 'select') as a, has_table_privilege('authenticated', 'prueba_nueva', 'select') as b,
      has_sequence_privilege('anon', 'sync_rev', 'usage') as c, has_sequence_privilege('authenticated', 'sync_rev', 'usage, update') as d`);
    await db.sql('drop table prueba_nueva');
    expect(r).toEqual({ a: false, b: false, c: false, d: false });
  });
  it('sin sesión solo se pueden leer los datos de lanzamiento y usar las salas', async () => {
    const open = await db.sql<{ name: string }>(`select proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') order by proname`);
    expect(open.map((f) => f.name)).toEqual(['count_event', 'drop_rating', 'launch_settings', 'room_join', 'room_leave', 'room_sync', 'send_rating']);
    await expect(db.push(null, [])).rejects.toThrow();
    await expect(db.pull(null)).rejects.toThrow();
  });
  it('con sesión solo se pueden llamar las funciones de la app', async () => {
    const open = await db.sql<{ name: string }>(`select proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute') order by proname`);
    expect(open.map((f) => f.name)).toEqual([
      'admin_counts', 'admin_events', 'admin_find', 'admin_launch', 'admin_overview', 'admin_plus', 'admin_ratings', 'admin_revoke', 'count_event', 'delete_account', 'drop_rating', 'give_consent', 'i_am_admin', 'launch_settings', 'link_person', 'my_account', 'my_connectors',
      'my_plan', 'offer_purchase', 'pull_changes', 'push_changes', 'room_join', 'room_leave', 'room_open', 'room_sync', 'send_rating', 'set_feed', 'set_hook', 'set_sensitive', 'sync_tables', 'take_purchase', 'use_hook',
    ]);
  });
  it('la lista del servidor y la de la app van en el mismo orden', async () => {
    expect((await db.sql<{ t: string[] }>('select sync_tables() t'))[0]!.t).toEqual(TABLES);
  });

  it('nadie lee, cambia ni ocupa lo de otra persona', async () => {
    const mine = habit(1);
    expect(await db.push(ana, [['items', mine]])).toEqual([]);
    expect(await read(beto, 'select * from items')).toEqual([]);
    expect((await db.pull(beto)).rows).toEqual([]);
    // Con el mismo identificador y diciendo que es de Ana: queda como suya, aparte.
    expect(await db.push(beto, [['items', { ...mine, user_id: ana, title: 'De Beto', updated_at: '2026-06-01T00:00:00Z' }]])).toEqual([]);
    expect(await read(beto, 'select title, user_id from items')).toEqual([{ title: 'De Beto', user_id: beto }]);
    await expect(read(beto, `insert into items (id, user_id, kind, title, micro_action, history, created_at, updated_at) values ($1, $2, 'habit', 'x', 'y', '[]', now(), now())`, [v4(), ana])).rejects.toThrow();
    expect(await read(beto, `update items set title = 'x', updated_at = now() where user_id = $1 returning id`, [ana])).toEqual([]);
    expect(await read(ana, 'select title from items where id = $1', [mine.id])).toEqual([{ title: 'Leer' }]);
  });
  it('una fila no puede apuntar a algo de otra persona', async () => {
    const mine = habit(1);
    await db.push(ana, [['items', mine]]);
    expect(await refused(beto, 'item_logs', row(1, { item_id: mine.id, local_date: '2026-01-02', level: 'full' }))).toBe(true);
    expect(await refused(beto, 'day_states', row(1, { local_date: '2026-01-02', mission_id: mine.id }))).toBe(true);
    expect(await refused(beto, 'goals', row(1, { name: 'Leer', habit_id: mine.id }))).toBe(true);
    expect(await refused(beto, 'focus_sessions', row(1, { kind: 'timer', item_id: mine.id, local_date: '2026-01-02', started_at: '2026-01-02T10:00:00Z', ended_at: '2026-01-02T10:30:00Z', planned_seconds: 1500, done_seconds: 1500 }))).toBe(true);
  });
  it('borrar la cuenta se lleva todo lo suyo y nada de los demás', async () => {
    const eva = await db.person();
    const item = habit(1);
    await db.push(eva, [['profiles', { ...row(1, {}), id: eva }], ['items', item], ['item_logs', row(1, { item_id: item.id, local_date: '2026-01-02', level: 'full' })]]);
    expect((await db.pull(eva)).rows).toHaveLength(3);
    const others = (await db.pull(ana)).rows.length;
    await db.as(eva, () => db.sql('select delete_account()'));
    for (const t of TABLES) expect(await db.sql(`select id from ${t} where user_id = $1`, [eva]), t).toEqual([]);
    expect(await db.sql('select id from auth.users where id = $1', [eva])).toEqual([]);
    expect((await db.pull(ana)).rows).toHaveLength(others);
  });
});

describe('gana la edición más reciente', () => {
  it('ignora sin error una vieja o repetida', async () => {
    const item = habit(5, { title: 'Nueva' });
    await db.push(ana, [['items', item]]);
    const { cursor } = await db.pull(ana);
    expect(await db.push(ana, [['items', { ...item, title: 'Vieja', updated_at: habit(3).updated_at }], ['items', item]])).toEqual([]);
    expect((await db.pull(ana, cursor)).rows).toEqual([]);
    expect(await read(ana, 'select title from items where id = $1', [item.id])).toEqual([{ title: 'Nueva' }]);
  });
  it('no toca las columnas que no llegan ni falla con las que no conoce', async () => {
    const item = habit(1, { identity: 'alguien que lee' });
    await db.push(ana, [['items', item]]);
    expect(await db.push(ana, [['items', { id: item.id, updated_at: habit(2).updated_at, created_at: item.created_at, kind: 'habit', history: [], title: 'Otra', micro_action: 'x', del_futuro: 1 }]])).toEqual([]);
    expect(await read(ana, 'select title, identity from items where id = $1', [item.id])).toEqual([{ title: 'Otra', identity: 'alguien que lee' }]);
  });
  it('un reloj adelantado no gana para siempre', async () => {
    const item = habit(1, { updated_at: '2099-01-01T00:00:00Z' });
    await db.push(ana, [['items', item]]);
    expect(await read(ana, `select updated_at < now() + interval '6 minutes' as ok from items where id = $1`, [item.id])).toEqual([{ ok: true }]);
  });
  it('una fila mala no frena a las demás', async () => {
    const good = habit(1);
    const bad = habit(1, { title: '' });
    expect(await db.push(ana, [['items', bad], ['items', good], ['no_existe', row(1, {})]])).toEqual([['items', bad.id, '23514'], ['no_existe', expect.any(String), '22023']]);
    expect(await read(ana, 'select id from items where id = $1', [good.id])).toHaveLength(1);
  });
  it('un lote enorme o una fila enorme se rechazan', async () => {
    await expect(db.push(ana, Array.from({ length: 501 }, () => ['notes', row(1, { text: 'x' })]))).rejects.toThrow('lote');
    // Al azar, para que no se comprima.
    const text = Array.from({ length: 5000 }, () => v4()).join('');
    expect(await refused(ana, 'weekly_reviews', row(1, { week: '2026-01-05', answers: [{ id: 'a', question: '', text }] }))).toBe(true);
  });
});

it('trae en orden, por partes y sin saltarse nada', async () => {
  const leo = await db.person();
  await db.push(leo, Array.from({ length: 25 }, (_, i) => ['notes', row(1, { text: `Nota ${i}` })]));
  const seen: unknown[] = [];
  let since = 0;
  for (let more = true, n = 0; more; n++) {
    const page = await db.pull(leo, since, 10);
    seen.push(...page.rows.map(([, r]) => r['text']));
    expect(page.cursor).toBeGreaterThan(since);
    ({ cursor: since, more } = page);
    expect(n).toBeLessThan(5);
  }
  expect(seen).toEqual(Array.from({ length: 25 }, (_, i) => `Nota ${i}`));
  expect(await db.pull(leo, since)).toEqual({ rows: [], cursor: since, more: false });
});

describe('reglas de cada tabla', () => {
  it('hábitos y tareas', async () => {
    expect(await saved(ana, 'items', row(1, { kind: 'task', title: 'a', micro_action: 'b', due_on: '2026-01-05' }))).toBe(true);
    expect(await refused(ana, 'items', habit(1, { micro_action: '  ' }))).toBe(true);
    expect(await refused(ana, 'items', habit(1, { history: null }))).toBe(true);
    expect(await refused(ana, 'items', habit(1, { due_on: '2026-01-05' }))).toBe(true);
    expect(await refused(ana, 'items', habit(1, { identity: 'x'.repeat(61) }))).toBe(true);
    expect(await refused(ana, 'items', row(1, { kind: 'task', title: 'a', micro_action: 'b', weekdays: [1] }))).toBe(true);
    expect(await refused(ana, 'items', row(1, { kind: 'task', title: 'a', micro_action: 'b', identity: 'x' }))).toBe(true);
  });
  it('perfil: uno por persona, con valores conocidos', async () => {
    const profile = { ...row(1, {}), id: ana };
    expect(await saved(ana, 'profiles', profile)).toBe(true);
    expect(await read(ana, 'select style, ambient, scene, modules, closing_from from profiles')).toEqual([{ style: 'companion', ambient: 'daylight', scene: 'greenhouse', modules: { level: 'essential', changes: {} }, closing_from: '19:00' }]);
    const next = row(9, {}).updated_at;
    for (const wrong of [{ style: 'rosa' }, { ambient: 'neon' }, { scene: 'playa' }, { closing_from: '25:00' }, { review_day: 7 }, { companion: [] }]) expect(await refused(ana, 'profiles', { ...profile, updated_at: next, ...wrong }), JSON.stringify(wrong)).toBe(true);
    expect(await refused(ana, 'profiles', row(1, {}))).toBe(true);
  });
  it('el día', async () => {
    const day = (d: string, extra = {}) => row(1, { local_date: d, energy: 'medium', closing_energy: 2, mood: 4, good_things: ['Sol'], ...extra });
    expect(await saved(ana, 'day_states', day('2026-01-02'))).toBe(true);
    for (const wrong of [{ mood: 6 }, { closing_energy: 0 }, { good_things: ['a', 'b', 'c', 'd'] }]) expect(await refused(ana, 'day_states', day('2026-01-03', wrong)), JSON.stringify(wrong)).toBe(true);
  });
  it('enfoque', async () => {
    const session = (extra = {}) => row(1, { kind: 'timer', local_date: '2026-01-02', started_at: '2026-01-02T10:00:00Z', ended_at: '2026-01-02T10:30:00Z', planned_seconds: 1500, done_seconds: 1500, ...extra });
    expect(await saved(ana, 'focus_sessions', session({ strict: true, dried: true }))).toBe(true);
    for (const wrong of [{ done_seconds: 59 }, { dried: true }, { ended_at: '2026-01-02T09:00:00Z' }]) expect(await refused(ana, 'focus_sessions', session(wrong)), JSON.stringify(wrong)).toBe(true);
    const routine = (extra = {}) => row(1, { name: 'Mañana', steps: [{ title: 'Agua', minutes: 1, item_id: null }], ...extra });
    expect(await saved(ana, 'routines', routine({ template: 'morning' }))).toBe(true);
    expect(await saved(beto, 'routines', routine({ template: 'morning' }))).toBe(true);
    expect(await refused(ana, 'routines', routine({ template: 'morning' }))).toBe(true);
    expect(await refused(ana, 'routines', routine({ steps: { a: 1 } }))).toBe(true);
  });
  it('crecer', async () => {
    const path = row(1, { name: 'Camino', color: 'sky', steps: [{ id: 'a', title: 'Uno', action: '', why: '' }] });
    expect(await saved(ana, 'paths', path)).toBe(true);
    expect(await refused(ana, 'paths', { ...path, id: v4(), steps: [] })).toBe(true);
    const step = () => row(1, { path_id: path.id, step_id: 'a', local_date: '2026-01-02' });
    expect(await saved(ana, 'path_steps', step())).toBe(true);
    expect(await refused(ana, 'path_steps', step())).toBe(true);
    expect(await refused(beto, 'path_steps', step())).toBe(true);
    const card = row(1, { front: 'Dog', back: 'Perro', due_on: '2026-01-02' });
    expect(await saved(ana, 'cards', card)).toBe(true);
    expect(await refused(ana, 'cards', { ...card, id: v4(), box: 6 })).toBe(true);
    const review = () => row(1, { card_id: card.id, local_date: '2026-01-02', answer: 'good' });
    expect(await saved(ana, 'card_reviews', review())).toBe(true);
    expect(await refused(ana, 'card_reviews', review())).toBe(true);
    const postcard = (dates: string[]) => row(1, { postcard: 'lake', dates });
    expect(await refused(ana, 'postcards', postcard([]))).toBe(true);
    expect(await saved(ana, 'postcards', postcard(['2026-01-02']))).toBe(true);
    expect(await refused(ana, 'postcards', postcard(['2026-01-03']))).toBe(true);
  });
  it('fechas, metas y revisión semanal', async () => {
    const date = (extra = {}) => row(1, { title: 'Examen', on_date: '2027-01-08', at_time: '09:00', yearly: false, ...extra });
    expect(await saved(ana, 'dates', date())).toBe(true);
    expect(await refused(ana, 'dates', date({ at_time: '24:10' }))).toBe(true);
    expect(await refused(ana, 'dates', date({ title: '' }))).toBe(true);
    expect(await saved(ana, 'goals', row(1, { name: 'Leer', target: 12 }))).toBe(true);
    expect(await refused(ana, 'goals', row(1, { name: 'Leer', target: 0 }))).toBe(true);
    const review = (week: string) => row(1, { week, answers: [] });
    expect(await saved(ana, 'weekly_reviews', review('2026-12-21'))).toBe(true);
    expect(await refused(ana, 'weekly_reviews', review('2026-12-21'))).toBe(true);
    expect(await refused(ana, 'weekly_reviews', review('2026-12-22'))).toBe(true);
  });
});
