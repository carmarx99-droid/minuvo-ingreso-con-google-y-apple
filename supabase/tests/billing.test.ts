import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openServer, type Server } from './base.ts';
import { cancellation, chargeDate, DAY, ms, PRODUCT, purchase, switchPlan } from './hotmart.ts';

let db: Server;
beforeAll(async () => { db = await openServer(); }, 60_000);
afterAll(() => db.close());
beforeEach(async () => {
  await db.sql('delete from hotmart_events');
  await db.sql('delete from entitlements');
  await db.sql('delete from hotmart_offers');
  await db.sql(`insert into hotmart_offers (product_id) values (${PRODUCT})`);
});

const send = async (event: object) => (await db.sql<{ r: string }>('select process_hotmart_event($1) r', [JSON.stringify(event)]))[0]!.r;
const all = async (...events: object[]) => { const out: string[] = []; for (const e of events) out.push(await send(e)); return out; };
interface Access { state: string; kind: string; valid_until: string | null; ref: string; user_id: string | null }
const access = async (ref: string) => (await db.sql<Access>('select * from entitlements where ref = $1', [ref]))[0];
/** Hasta qué día (desde el 1 de enero de 2026) dura; null es para siempre. */
const lasts = async (ref: string) => { const a = await access(ref); return a?.valid_until ? (new Date(a.valid_until).getTime() - ms(0)) / DAY : null; };
interface Plan { state: string; kind: string; valid_until: string | null; renews_at: string | null }
const plan = (uid: string) => db.as(uid, async () => (await db.sql<{ p: Plan | null }>('select my_plan() p'))[0]!.p);
const TX = 'HP0000000001';
const GRACE = 7;

describe('pago único', () => {
  it('una compra aprobada dura para siempre, y el fin de la garantía no cambia nada', async () => {
    expect(await all(purchase('PURCHASE_APPROVED', { day: 0 }), purchase('PURCHASE_COMPLETE', { day: 8, status: 'COMPLETE' }))).toEqual(['applied', 'ignored']);
    expect(await access(TX)).toMatchObject({ state: 'active', kind: 'one_time', valid_until: null });
  });
  it('si solo llega el aviso de completada, también abre', async () => {
    expect(await send(purchase('PURCHASE_COMPLETE', { day: 8 }))).toBe('applied');
    expect(await access(TX)).toMatchObject({ state: 'active' });
  });
  it('un reembolso o un contracargo lo retiran', async () => {
    for (const [i, event] of ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK'].entries()) {
      const tx = `HP${i}`;
      expect(await all(purchase('PURCHASE_APPROVED', { day: 0, tx }), purchase(event, { day: 3, tx, status: 'REFUNDED' }))).toEqual(['applied', 'applied']);
      expect(await access(tx)).toMatchObject({ state: 'revoked' });
    }
  });
  it('un reembolso que llega antes que su aprobación sigue mandando', async () => {
    expect(await all(purchase('PURCHASE_REFUNDED', { day: 3, status: 'REFUNDED' }), purchase('PURCHASE_APPROVED', { day: 0 }))).toEqual(['applied', 'ignored']);
    expect(await access(TX)).toMatchObject({ state: 'revoked' });
  });
  it('un reembolso parcial, un reclamo o una cancelación tardía no quitan nada: quedan para revisar', async () => {
    await send(purchase('PURCHASE_APPROVED', { day: 0 }));
    expect(await all(
      purchase('PURCHASE_REFUNDED', { day: 1, status: 'PARTIALLY_REFUNDED' }), purchase('PURCHASE_PROTEST', { day: 2, status: 'DISPUTE' }), purchase('PURCHASE_CANCELED', { day: 3, status: 'CANCELLED' }),
    )).toEqual(['review', 'review', 'review']);
    expect(await access(TX)).toMatchObject({ state: 'active' });
  });
  it('un pago rechazado no abre nada ni guarda el correo', async () => {
    expect(await send(purchase('PURCHASE_CANCELED', { day: 0, status: 'CANCELLED' }))).toBe('ignored');
    expect(await access(TX)).toBeUndefined();
    expect(JSON.stringify(await db.sql('select * from hotmart_events'))).not.toContain('compra@');
  });
  it('una oferta puede durar un tiempo, y manda sobre la del producto', async () => {
    await db.sql(`insert into hotmart_offers values (${PRODUCT}, 'anual01', 'plus', '1 year')`);
    await all(purchase('PURCHASE_APPROVED', { day: 0, offer: 'anual01' }), purchase('PURCHASE_APPROVED', { day: 0, offer: 'otra', tx: 'HP2' }));
    expect([await lasts(TX), await lasts('HP2')]).toEqual([365, null]);
  });
  it('dos compras de la misma persona no se mezclan', async () => {
    await all(purchase('PURCHASE_APPROVED', { day: 0 }), purchase('PURCHASE_APPROVED', { day: 1, tx: 'HP2' }), purchase('PURCHASE_REFUNDED', { day: 2, status: 'REFUNDED' }));
    const uid = await db.person('compra@ejemplo.test');
    expect(await plan(uid)).toMatchObject({ state: 'active', valid_until: null });
    await db.sql('delete from auth.users where id = $1', [uid]);
  });
});

describe('suscripción', () => {
  const start = purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1', next: 30 });
  it('cada cobro extiende el mismo acceso, con unos días de gracia', async () => {
    expect(await all({ ...start, id: 'a' }, purchase('PURCHASE_APPROVED', { day: 30, sub: 'SUB1', tx: 'HP2', next: 60 }))).toEqual(['applied', 'applied']);
    expect(await access('SUB1')).toMatchObject({ state: 'active', kind: 'subscription' });
    expect(await lasts('SUB1')).toBe(60 + GRACE);
    expect(await db.sql('select count(*)::int c from entitlements')).toEqual([{ c: 1 }]);
  });
  it('sin fecha del próximo cobro usa el período de la oferta, o un mes', async () => {
    await db.sql(`insert into hotmart_offers values (${PRODUCT}, 'anual01', 'plus', '1 year')`);
    await all(purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1' }), purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB2', tx: 'HP2', offer: 'anual01' }));
    expect([await lasts('SUB1'), await lasts('SUB2')]).toEqual([31 + GRACE, 365 + GRACE]);
  });
  it('cancelar conserva lo ya pagado', async () => {
    expect(await all(start, cancellation({ day: 10, sub: 'SUB1', next: 30 }))).toEqual(['applied', 'applied']);
    expect(await access('SUB1')).toMatchObject({ state: 'canceled' });
    expect(await lasts('SUB1')).toBe(30);
  });
  it('la cancelación real trae la fecha en segundos, y también conserva lo ya pagado', async () => {
    const real = cancellation({ day: 10, sub: 'SUB1', next: 30 });
    real.data = { ...real.data, date_next_charge: ms(30) / 1000 };
    expect(await all(start, real)).toEqual(['applied', 'applied']);
    expect(await access('SUB1')).toMatchObject({ state: 'canceled' });
    expect(await lasts('SUB1')).toBe(30);
  });
  it('si Hotmart la cancela porque nunca pasó el cobro, se cierra ese día', async () => {
    await all(start, purchase('PURCHASE_DELAYED', { day: 30, sub: 'SUB1', tx: 'HP2', status: 'OVERDUE' }), cancellation({ day: 35, sub: 'SUB1', next: 30 }));
    expect(await lasts('SUB1')).toBe(35);
  });
  it('un cobro que no pasa avisa, y el siguiente que sí pasa lo pone al día', async () => {
    await all(start, purchase('PURCHASE_DELAYED', { day: 30, sub: 'SUB1', tx: 'HP2', status: 'OVERDUE' }));
    expect(await access('SUB1')).toMatchObject({ state: 'past_due' });
    expect(await lasts('SUB1')).toBe(30 + GRACE);
    await send(purchase('PURCHASE_APPROVED', { day: 32, sub: 'SUB1', tx: 'HP2', next: 60 }));
    expect(await access('SUB1')).toMatchObject({ state: 'active' });
    expect(await lasts('SUB1')).toBe(60 + GRACE);
  });
  it('solo la devolución del último cobro retira el acceso', async () => {
    await all(start, purchase('PURCHASE_APPROVED', { day: 30, sub: 'SUB1', tx: 'HP2', next: 60 }));
    expect(await send(purchase('PURCHASE_REFUNDED', { day: 31, sub: 'SUB1', tx: TX, status: 'REFUNDED' }))).toBe('review');
    expect(await access('SUB1')).toMatchObject({ state: 'active' });
    expect(await send(purchase('PURCHASE_REFUNDED', { day: 32, sub: 'SUB1', tx: 'HP2', status: 'REFUNDED' }))).toBe('applied');
    expect(await access('SUB1')).toMatchObject({ state: 'revoked' });
  });
  it('cambiar de plan o de fecha extiende', async () => {
    expect(await all(start, switchPlan({ day: 5, sub: 'SUB1', next: 370 }))).toEqual(['applied', 'applied']);
    expect(await lasts('SUB1')).toBe(370 + GRACE);
    expect(await send(chargeDate({ day: 6, sub: 'SUB1', next: 380 }))).toBe('applied');
    expect(await lasts('SUB1')).toBe(380 + GRACE);
    // Mover la fecha con un cobro pendiente no regala tiempo.
    await send(purchase('PURCHASE_DELAYED', { day: 7, sub: 'SUB1', tx: 'HP3', status: 'OVERDUE' }));
    expect(await send(chargeDate({ day: 8, sub: 'SUB1', next: 800 }))).toBe('review');
    expect(await lasts('SUB1')).toBe(380 + GRACE);
  });
  it('los avisos fuera de orden no deshacen lo más nuevo', async () => {
    expect(await all(cancellation({ day: 40, sub: 'SUB1', next: 60 }), start, purchase('PURCHASE_APPROVED', { day: 30, sub: 'SUB1', tx: 'HP2', next: 60 }))).toEqual(['applied', 'applied', 'applied']);
    expect(await access('SUB1')).toMatchObject({ state: 'canceled' });
    expect(await lasts('SUB1')).toBe(60 + GRACE);
    expect(await send(purchase('PURCHASE_DELAYED', { day: 35, sub: 'SUB1', status: 'OVERDUE' }))).toBe('stale');
  });
  it('volver después de cancelar la reabre', async () => {
    await all(start, cancellation({ day: 10, sub: 'SUB1', next: 30 }), purchase('PURCHASE_APPROVED', { day: 50, sub: 'SUB1', tx: 'HP2', next: 80 }));
    expect(await access('SUB1')).toMatchObject({ state: 'active' });
    expect(await lasts('SUB1')).toBe(80 + GRACE);
  });
});

describe('avisos repetidos y ofertas', () => {
  it('el mismo aviso no se aplica dos veces', async () => {
    const event = purchase('PURCHASE_APPROVED', { day: 0, id: 'uno' });
    expect(await all(event, event, event)).toEqual(['applied', 'duplicate', 'duplicate']);
    expect(await db.sql('select count(*)::int c from entitlements')).toEqual([{ c: 1 }]);
  });
  it('un producto sin registrar no abre nada, y al registrarlo se aplica solo y en orden', async () => {
    const other = { product: 77 };
    expect(await all(
      purchase('PURCHASE_REFUNDED', { day: 3, tx: 'HP2', status: 'REFUNDED', ...other }), purchase('PURCHASE_APPROVED', { day: 1, tx: 'HP2', ...other }),
      purchase('PURCHASE_APPROVED', { day: 2, ...other }),
    )).toEqual(['unknown_offer', 'unknown_offer', 'unknown_offer']);
    expect(await db.sql('select * from entitlements')).toEqual([]);
    await db.sql('insert into hotmart_offers (product_id) values (77)');
    expect(await access(TX)).toMatchObject({ state: 'active' });
    expect(await access('HP2')).toMatchObject({ state: 'revoked' });
    expect(await db.sql(`select outcome from hotmart_events where outcome = 'unknown_offer'`)).toEqual([]);
  });
  it('fechas como texto, un producto raro o un aviso incompleto', async () => {
    const odd = purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1', next: 30 });
    Object.assign(odd, { creation_date: String(odd.creation_date) });
    Object.assign(odd.data.purchase, { approved_date: '123243546', date_next_charge: String(ms(30)) });
    expect(await send(odd)).toBe('applied');
    expect(await lasts('SUB1')).toBe(30 + GRACE);
    expect(await send({ ...purchase('PURCHASE_APPROVED', { day: 0 }), data: { product: { id: 'x' }, purchase: {} } })).toBe('unknown_offer');
    await expect(send({ event: 'PURCHASE_APPROVED', data: {} })).rejects.toThrow('incompleto');
  });
  it('sin correo queda registrada para revisar', async () => {
    expect(await send(purchase('PURCHASE_APPROVED', { day: 0, email: '' }))).toBe('review');
    expect(await access(TX)).toMatchObject({ state: 'active', user_id: null });
  });
});

describe('de quién es la compra', () => {
  let ana: string, beto: string;
  beforeEach(async () => { [ana, beto] = [await db.person(), await db.person()]; });
  const emailOf = async (uid: string) => (await db.sql<{ email: string }>('select email from auth.users where id = $1', [uid]))[0]!.email;

  it('quien ya tiene cuenta la recibe de una vez; quien no, al entrar con ese correo', async () => {
    await send(purchase('PURCHASE_APPROVED', { day: 0, email: (await emailOf(ana)).toUpperCase() }));
    expect(await access(TX)).toMatchObject({ user_id: ana });
    expect(await plan(beto)).toBeNull();
    await send(purchase('PURCHASE_APPROVED', { day: 0, tx: 'HP2', email: 'Nueva@Ejemplo.test ' }));
    expect(await access('HP2')).toMatchObject({ user_id: null });
    const nueva = await db.person('nueva@ejemplo.test');
    expect(await plan(nueva)).toMatchObject({ state: 'active', kind: 'one_time', valid_until: null, renews_at: null });
  });
  it('un correo sin confirmar no la reclama', async () => {
    await send(purchase('PURCHASE_APPROVED', { day: 0, email: 'falsa@ejemplo.test' }));
    const falsa = await db.person('falsa@ejemplo.test', false);
    expect(await plan(falsa)).toBeNull();
  });
  it('la fecha de renovación no muestra la gracia', async () => {
    await send(purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1', next: 30, email: await emailOf(ana) }));
    const p = await plan(ana);
    expect(new Date(p!.renews_at!).getTime()).toBe(ms(30));
    expect(new Date(p!.valid_until!).getTime()).toBe(ms(30 + GRACE));
  });
  it('nadie puede darse Plus, ver lo de otros ni leer los avisos', async () => {
    await send(purchase('PURCHASE_APPROVED', { day: 0, email: await emailOf(ana) }));
    const read = (uid: string, text: string) => db.as(uid, () => db.sql(text));
    expect(await read(ana, 'select ref from entitlements')).toEqual([{ ref: TX }]);
    expect(await read(beto, 'select ref from entitlements')).toEqual([]);
    for (const text of [
      `update entitlements set user_id = '${beto}'`, `insert into entitlements (buyer_email, source, kind, ref, state, last_event_at) values ('x', 'manual', 'one_time', 'x', 'active', now())`,
      'delete from entitlements', 'select * from hotmart_events', 'select * from hotmart_offers', 'select * from purchase_links',
      `select process_hotmart_event('{}')`, `select gift_plus('x@ejemplo.test')`, 'select claim_purchases()',
    ]) await expect(read(beto, text), text).rejects.toThrow('permission denied');
    await expect(db.as(null, () => db.sql('select my_plan()'))).rejects.toThrow();
  });

  describe('comprada con otro correo', () => {
    const offer = (uid: string) => db.as(uid, async () => (await db.sql<{ t: string | null }>('select offer_purchase() t'))[0]!.t);
    const take = (uid: string, token: string | null) => db.as(uid, async () => (await db.sql<{ ok: boolean }>('select take_purchase($1) ok', [token]))[0]!.ok);
    it('pasa a su cuenta de siempre, y la cuenta de paso desaparece', async () => {
      await send(purchase('PURCHASE_APPROVED', { day: 0, sub: 'SUB1', next: 30, email: 'otro@ejemplo.test' }));
      const paso = await db.person('otro@ejemplo.test');
      const token = await offer(paso);
      expect(await take(ana, token)).toBe(true);
      expect(await plan(ana)).toMatchObject({ kind: 'subscription' });
      expect(await db.sql('select id from auth.users where id = $1', [paso])).toEqual([]);
      // El permiso sirve una vez, y el cobro siguiente ya llega a la cuenta nueva.
      expect(await take(beto, token)).toBe(false);
      await send(purchase('PURCHASE_APPROVED', { day: 30, sub: 'SUB1', tx: 'HP2', next: 60, email: 'otro@ejemplo.test' }));
      expect(await access('SUB1')).toMatchObject({ user_id: ana });
    });
    it('no toca una cuenta que sí usa la app', async () => {
      await send(purchase('PURCHASE_APPROVED', { day: 0, email: await emailOf(beto) }));
      const now = new Date().toISOString();
      await db.push(beto, [['profiles', { id: beto, created_at: now, updated_at: now }]]);
      expect(await take(ana, await offer(beto))).toBe(true);
      expect(await plan(ana)).toMatchObject({ state: 'active' });
      expect(await plan(beto)).toBeNull();
      expect(await db.sql('select id from auth.users where id = $1', [beto])).toHaveLength(1);
    });
    it('sin compra no hay permiso, y la cuenta de paso no queda', async () => {
      const paso = await db.person();
      expect(await offer(paso)).toBeNull();
      expect(await db.sql('select id from auth.users where id = $1', [paso])).toEqual([]);
    });
    it('un permiso vencido no sirve, y usarlo uno mismo no rompe nada', async () => {
      await send(purchase('PURCHASE_APPROVED', { day: 0, email: await emailOf(beto) }));
      const token = await offer(beto);
      await db.sql(`update purchase_links set expires_at = now() - interval '1 second'`);
      expect(await take(ana, token)).toBe(false);
      expect(await take(beto, await offer(beto))).toBe(true);
      expect(await plan(beto)).toMatchObject({ state: 'active' });
    });
  });

  it('borrar la cuenta no borra la compra: al volver con el mismo correo, sigue ahí', async () => {
    const correo = await emailOf(ana);
    await send(purchase('PURCHASE_APPROVED', { day: 0, email: correo }));
    await db.as(ana, () => db.sql('select delete_account()'));
    expect(await access(TX)).toMatchObject({ user_id: null, state: 'active' });
    expect(await plan(await db.person(correo))).toMatchObject({ state: 'active' });
  });
  it('un regalo abre Plus, para siempre o hasta una fecha', async () => {
    await db.sql(`select gift_plus($1)`, [` ${(await emailOf(ana)).toUpperCase()}`]);
    expect(await plan(ana)).toMatchObject({ state: 'active', valid_until: null });
    await db.sql(`select gift_plus($1, now() + interval '30 days')`, [await emailOf(ana)]);
    expect((await plan(ana))?.valid_until).toBeTruthy();
  });
});
