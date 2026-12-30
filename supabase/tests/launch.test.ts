import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { habit, openServer, row, type Server } from './base.ts';
import { cancellation, PRODUCT, purchase } from './hotmart.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());

const call = async <T>(uid: string | null, text: string, params: unknown[] = []) => (await db.as(uid, () => db.sql<{ r: T }>(`select ${text} r`, params)))[0]!.r;
const DENIED = /permission denied/;

describe('autorización de datos', () => {
  const mine = (uid: string) => call<{ data: boolean; sensitive: boolean | null; version: string | null; admin: boolean }>(uid, 'my_account()');
  const day = () => ['day_states', row(1, { local_date: '2026-01-02', mood: 2, good_things: [] })] as [string, Record<string, unknown>];

  it('sin autorizar no se guarda nada, aunque la app lo envíe', async () => {
    const eva = await db.person(undefined, true, false);
    expect(await mine(eva)).toEqual({ data: false, sensitive: null, version: null, admin: false });
    const item = habit(1);
    expect(await db.push(eva, [['items', item], day()])).toEqual([['items', item.id, '42501'], ['day_states', expect.any(String), '42501']]);
    expect(await db.sql('select 1 from items where user_id = $1', [eva])).toEqual([]);
    await call(eva, `give_consent('1')`);
    expect(await mine(eva)).toEqual({ data: true, sensitive: null, version: '1', admin: false });
    // Autorizar los datos básicos no autoriza los sensibles.
    expect(await db.push(eva, [['items', item], day(), ['notes', row(1, { text: 'x' })], ['weekly_reviews', row(1, { week: '2026-01-05', answers: [] })]])).toEqual([
      ['day_states', expect.any(String), '42501'], ['notes', expect.any(String), '42501'], ['weekly_reviews', expect.any(String), '42501'],
    ]);
  });
  it('retirar lo sensible lo borra de la nube y deja lo demás; se puede volver a dar', async () => {
    const eva = await db.person();
    await db.push(eva, [['items', habit(1)], day(), ['notes', row(1, { text: 'x' })], ['weekly_reviews', row(1, { week: '2026-01-05', answers: [] })]]);
    expect((await db.pull(eva)).rows).toHaveLength(4);
    await call(eva, `set_sensitive(false, '1')`);
    expect((await db.pull(eva)).rows.map(([t]) => t)).toEqual(['items']);
    expect(await db.push(eva, [day()])).toHaveLength(1);
    await call(eva, `set_sensitive(true, '1')`);
    expect(await db.push(eva, [day()])).toEqual([]);
  });
  it('cada decisión queda con su fecha y su texto, y nadie la cambia ni ve la de otra persona', async () => {
    const [eva, leo] = [await db.person(), await db.person()];
    await call(eva, `set_sensitive(true, '2')`); // repetir lo mismo no agrega
    await call(eva, `set_sensitive(false, '2')`);
    const kept = await db.as(eva, () => db.sql<{ kind: string; granted: boolean; version: string }>('select kind, granted, version from consents order by id'));
    expect(kept).toEqual([['adult', true, '1'], ['data', true, '1'], ['sensitive', true, '1'], ['sensitive', false, '2']].map(([kind, granted, version]) => ({ kind, granted, version })));
    expect(await db.as(leo, () => db.sql('select 1 from consents where user_id = $1', [eva]))).toEqual([]);
    for (const text of [`insert into consents (user_id, kind, granted, version) values ('${leo}', 'data', true, '1')`, 'update consents set granted = true', 'delete from consents', `select consent_of('${eva}', 'data')`]) await expect(db.as(leo, () => db.sql(text)), text).rejects.toThrow(DENIED);
    for (const text of [`give_consent('1')`, `set_sensitive(true, '1')`, 'my_account()']) await expect(call(null, text), text).rejects.toThrow(DENIED);
  });
  it('borrar la cuenta también se lleva sus autorizaciones', async () => {
    const eva = await db.person();
    await db.push(eva, [day()]);
    await db.as(eva, () => db.sql('select delete_account()'));
    for (const t of ['consents', 'day_states', 'staff']) expect(await db.sql(`select 1 from ${t} where user_id = $1`, [eva]), t).toEqual([]);
  });
});

describe('administración', () => {
  let jefa: string;
  let ana: string;
  beforeAll(async () => {
    [jefa, ana] = [await db.person('jefa@ejemplo.test'), await db.person('ana.admin@ejemplo.test')];
    expect((await db.sql<{ r: string }>(`select make_admin(' JEFA@ejemplo.test ') r`))[0]!.r).toMatch(/^Listo/);
  });
  const find = (q: string) => call<{ email: string; account: boolean; plus: boolean; until: string | null; access: { source: string; state: string }[] }[]>(jefa, 'admin_find($1)', [q]);
  const plus = (mail: string, days: number) => call<{ plus: boolean; until: string }>(jefa, `admin_plus($1, now() + make_interval(days => $2))`, [mail, days]);
  const DAYS = (until: string) => Math.round((Date.parse(until) - Date.now()) / 86_400_000);

  it('una cuenta normal no entra, no lee, no escribe y no se nombra a sí misma', async () => {
    expect([await call(ana, 'i_am_admin()'), await call(jefa, 'i_am_admin()')]).toEqual([false, true]);
    for (const text of ['admin_overview()', `admin_find('ana')`, `admin_plus('ana.admin@ejemplo.test', now() + interval '1 year')`, `admin_revoke('jefa@ejemplo.test')`, 'admin_events()', `admin_launch('{"year": null}')`])
      await expect(call(ana, text), text).rejects.toThrow('solo administración');
    for (const text of [
      `select make_admin('ana.admin@ejemplo.test')`, 'select * from staff', `insert into staff values ('${ana}', true)`, 'update staff set is_admin = true', 'select * from admin_log', 'delete from admin_log',
      `select gift_plus('ana.admin@ejemplo.test')`, `select admin_person('jefa@ejemplo.test')`, `select admin_note('a', 'b', 'c')`, 'select require_admin()',
      `insert into entitlements (buyer_email, source, kind, ref, state, last_event_at) values ('ana.admin@ejemplo.test', 'manual', 'one_time', 'x', 'active', now())`, `update entitlements set state = 'active'`, 'select * from hotmart_events',
    ]) for (const uid of [ana, jefa]) await expect(db.as(uid, () => db.sql(text)), text).rejects.toThrow(DENIED); // ni administrando se toca una tabla directo
    expect(await call(ana, 'i_am_admin()')).toBe(false);
  });
  it('sin sesión no se puede ni preguntar', async () => {
    for (const text of ['i_am_admin()', 'admin_overview()', `admin_find('ana')`, 'admin_events()', `admin_launch('{}')`, `admin_revoke('x')`, `admin_plus('a@b.co', now())`]) await expect(call(null, text), text).rejects.toThrow(DENIED);
  });
  it('nombrar a quien no existe o no confirmó su correo explica qué falta, y se puede quitar', async () => {
    await db.person('sin.confirmar@ejemplo.test', false, false);
    for (const mail of ['nadie@ejemplo.test', 'sin.confirmar@ejemplo.test']) expect((await db.sql<{ r: string }>('select make_admin($1) r', [mail]))[0]!.r).toContain('todavía no tiene cuenta');
    const leo = await db.person('leo.admin@ejemplo.test');
    await db.sql(`select make_admin('leo.admin@ejemplo.test')`);
    expect(await call(leo, 'i_am_admin()')).toBe(true);
    await db.sql(`select make_admin('leo.admin@ejemplo.test', false)`);
    await expect(call(leo, 'admin_overview()')).rejects.toThrow('solo administración');
  });
  it('da Plus, corre la fecha y lo quita sin tocar lo guardado', async () => {
    await db.push(ana, [['items', habit(1)]]);
    expect(DAYS((await plus('Ana.Admin@ejemplo.test', 30)).until)).toBe(30);
    expect(await call(ana, 'my_plan()')).toMatchObject({ source: 'manual', state: 'active' });
    expect(DAYS((await plus('ana.admin@ejemplo.test', 365)).until)).toBe(365);
    expect(await find('ana.admin')).toMatchObject([{ email: 'ana.admin@ejemplo.test', account: true, plus: true, access: [{ source: 'manual' }] }]);
    expect(await call(jefa, `admin_revoke('ana.admin@ejemplo.test')`)).toMatchObject({ plus: false, until: null });
    expect(await call(ana, 'my_plan()')).toMatchObject({ state: 'revoked' });
    expect(await db.sql('select 1 from items where user_id = $1', [ana])).toHaveLength(1);
    expect(await plus('ana.admin@ejemplo.test', 30)).toMatchObject({ plus: true }); // y se puede volver a dar
  });
  it('sirve para un correo que todavía no tiene cuenta', async () => {
    expect(await plus('futura@ejemplo.test', 30)).toMatchObject({ plus: true, account: false });
    const futura = await db.person('futura@ejemplo.test');
    expect(await call(futura, 'my_plan()')).toMatchObject({ state: 'active' });
  });
  it('rechaza un correo o una fecha sin sentido', async () => {
    for (const mail of ['', 'ana', 'a b@c.co']) await expect(plus(mail, 30), mail).rejects.toThrow('correo inválido');
    for (const days of [-1, 0, 365 * 30]) await expect(plus('ana.admin@ejemplo.test', days), String(days)).rejects.toThrow('fecha inválida');
    await expect(call(jefa, `admin_plus('ana.admin@ejemplo.test', null)`)).rejects.toThrow('fecha inválida');
    expect(await find('a')).toEqual([]); // dos letras o menos listarían a todo el mundo
  });
  it('cuenta personas, no renglones, y muestra los avisos de Hotmart', async () => {
    await db.sql(`insert into hotmart_offers (product_id) values (${PRODUCT}) on conflict do nothing`);
    const before = await call<Record<string, number>>(jefa, 'admin_overview()');
    const day = Math.floor((Date.now() - Date.UTC(2026, 0, 1, 12)) / 86_400_000);
    for (const event of [
      purchase('PURCHASE_APPROVED', { day, tx: 'T1', email: 'uno@ejemplo.test', sub: 'S1', next: day + 30 }),
      purchase('PURCHASE_APPROVED', { day, tx: 'T2', email: 'dos@ejemplo.test', sub: 'S2', next: day + 30 }), cancellation({ day, sub: 'S2', next: day + 30, email: 'dos@ejemplo.test' }),
      purchase('PURCHASE_APPROVED', { day: day - 1, tx: 'T3', email: 'tres@ejemplo.test' }), purchase('PURCHASE_REFUNDED', { day, tx: 'T3', email: 'tres@ejemplo.test', status: 'REFUNDED' }),
      purchase('PURCHASE_APPROVED', { day, tx: 'T4', email: 'cuatro@ejemplo.test', product: 777 }),
    ]) await db.sql('select process_hotmart_event($1)', [JSON.stringify(event)]);
    await plus('uno@ejemplo.test', 90); // la misma persona con dos accesos cuenta una vez
    const after = await call<Record<string, number>>(jefa, 'admin_overview()');
    const grew = Object.fromEntries(['users', 'plus', 'grace', 'canceled', 'refunded', 'waiting'].map((k) => [k, after[k]! - before[k]!]));
    expect(grew).toEqual({ users: 0, plus: 2, grace: 0, canceled: 1, refunded: 1, waiting: 1 });
    await db.sql(`update entitlements set state = 'past_due' where ref = 'S1'`);
    expect((await call<Record<string, number>>(jefa, 'admin_overview()'))['grace']).toBe(before['grace']! + 1);
    const { events, actions } = await call<{ events: Record<string, unknown>[]; actions: Record<string, unknown>[] }>(jefa, 'admin_events()');
    expect(events.find((e) => e['email'] === 'cuatro@ejemplo.test')).toMatchObject({ event: 'PURCHASE_APPROVED', outcome: 'unknown_offer', product: '777', value: '10', currency: 'USD' });
    expect(events.find((e) => e['event'] === 'SUBSCRIPTION_CANCELLATION')).toMatchObject({ email: 'dos@ejemplo.test', outcome: 'applied' });
    expect(JSON.stringify(events)).not.toMatch(/Nombre Privado|1122334455|3001234567/);
    expect(actions[0]).toMatchObject({ admin: 'jefa@ejemplo.test', action: 'plus', email: 'uno@ejemplo.test' });
    expect(await find('dos@ejemplo')).toMatchObject([{ plus: true, account: false, access: [{ source: 'hotmart', state: 'canceled' }] }]);
  });
  it('los enlaces de pago solo pueden ir a Hotmart, y cualquiera puede leerlos', async () => {
    const set = (p: object) => call<object>(jefa, 'admin_launch($1)', [JSON.stringify(p)]);
    const YEAR = 'https://pay.hotmart.com/A1?off=abc';
    await set({ year: ` ${YEAR} `, month: 'https://pay.hotmart.com/A1?off=def', product: ' 1234567 ', founder: 'https://pay.hotmart.com/F1', founder_price: 19.99, owner: { name: 'Quien Vende', email: 'ayuda@ejemplo.test', extra: 'x' } });
    const shown = { year: YEAR, month: 'https://pay.hotmart.com/A1?off=def', founder: 'https://pay.hotmart.com/F1', founder_price: 19.99, founder_left: null, owner: { name: 'Quien Vende', email: 'ayuda@ejemplo.test' } };
    expect(await call(null, 'launch_settings()')).toEqual(shown);
    expect(await call(ana, 'launch_settings()')).toEqual(shown);
    expect(await db.sql('select 1 from hotmart_offers where product_id = 1234567')).toHaveLength(1);
    for (const bad of ['http://pay.hotmart.com/A', 'https://hotmart.com.malo.test/A', 'https://malo.test/hotmart.com/', 'https://malo.test/?x=.hotmart.com/A', 'https://pay.hotmart.com@malo.test/', 'javascript:alert(1)', 'https://malohotmart.com/A', 'https://pay.hotmart.com/A B'])
      await expect(set({ year: bad }), bad).rejects.toThrow(/violates check/);
    await expect(set({ founder: 'https://malo.test/' })).rejects.toThrow(/violates check/);
    await expect(set({ founder_price: 0 })).rejects.toThrow(/violates check/);
    await expect(set({ product: 'abc' })).rejects.toThrow('un número');
    expect(await set({ month: '' })).toEqual({ ...shown, month: null }); // lo que no llega no cambia
  });
  it('el Pase Fundador tiene 20 cupos: se cuentan las compras vivas de esa oferta', async () => {
    await call<object>(jefa, 'admin_launch($1)', [JSON.stringify({ founder: 'https://pay.hotmart.com/F1?off=fundador' })]);
    const left = async () => (await call<{ founder_left: number | null }>(null, 'launch_settings()')).founder_left;
    const send = (event: object) => db.sql('select process_hotmart_event($1)', [JSON.stringify(event)]);
    expect(await left()).toBe(20);
    await send(purchase('PURCHASE_APPROVED', { day: 1, tx: 'HPF1', offer: 'fundador', email: 'f1@ejemplo.test' }));
    await send(purchase('PURCHASE_COMPLETE', { day: 8, tx: 'HPF1', offer: 'fundador', email: 'f1@ejemplo.test', status: 'COMPLETE' }));
    await send(purchase('PURCHASE_APPROVED', { day: 2, tx: 'HPF2', offer: 'fundador', email: 'f2@ejemplo.test' }));
    await send(purchase('PURCHASE_APPROVED', { day: 2, tx: 'HPX1', offer: 'otra', email: 'x@ejemplo.test' }));
    expect(await left()).toBe(18);
    await send(purchase('PURCHASE_REFUNDED', { day: 3, tx: 'HPF2', offer: 'fundador', email: 'f2@ejemplo.test', status: 'REFUNDED' }));
    expect(await left()).toBe(19);
    await expect(call(null, 'founder_left()')).rejects.toThrow(DENIED);
  });
  it('el conteo suma por día y canal, ignora lo que no conoce y solo lo lee quien administra', async () => {
    await db.sql('delete from daily_counts');
    for (const [what, via] of [['start', "'ig'"], ['start', "'ig'"], ['start', 'null'], ['start', "'otra-cosa'"], ['tap_buy', "'ad1'"], ['inventado', "'ig'"]]) await call(null, `count_event('${what}', ${via})`);
    const got = await call<{ channel: string; event: string; n: number }[]>(jefa, 'admin_counts()');
    expect(got.sort((a, b) => a.channel.localeCompare(b.channel))).toEqual([{ channel: 'ad1', event: 'tap_buy', n: 1 }, { channel: 'directo', event: 'start', n: 2 }, { channel: 'ig', event: 'start', n: 2 }]);
    await expect(call(ana, 'admin_counts()')).rejects.toThrow();
    await expect(call(null, 'admin_counts()')).rejects.toThrow(DENIED);
    await expect(db.as(ana, () => db.sql('select * from daily_counts'))).rejects.toThrow(DENIED);
  });
});
