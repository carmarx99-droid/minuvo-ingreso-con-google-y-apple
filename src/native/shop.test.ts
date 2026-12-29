import type { CustomerInfo } from '@revenuecat/purchases-capacitor';
import { describe, expect, it } from 'vitest';
import { bestPlan, isPlant, PLANTS, readAlerts, type Plan } from '../domain/index.ts';
import { hexOf } from '../data/pkce.ts';
import { planOf } from './shop.ts';

const info = (it: object | null) => ({ entitlements: { all: it ? { plus: { identifier: 'plus', isActive: true, willRenew: true, store: 'APP_STORE', expirationDate: '2027-01-01T00:00:00Z', billingIssueDetectedAt: null, ...it } } : {}, active: {} } }) as unknown as Pick<CustomerInfo, 'entitlements'>;
const until = '2027-01-01T00:00:00.000Z';

describe('lo que dice la tienda, como plan', () => {
  it('sin compra o regalado desde el panel, no hay plan', () => {
    expect(planOf(info(null))).toBeNull();
    expect(planOf(info({ store: 'PROMOTIONAL' }))).toBeNull();
  });
  it('activa, cancelada, con cobro pendiente y vencida', () => {
    expect(planOf(info({}))).toEqual({ source: 'app_store', kind: 'subscription', state: 'active', valid_until: until, renews_at: until });
    expect(planOf(info({ store: 'PLAY_STORE', willRenew: false }))).toMatchObject({ source: 'google_play', state: 'canceled', valid_until: until, renews_at: null });
    expect(planOf(info({ billingIssueDetectedAt: '2026-12-30T00:00:00Z' }))).toMatchObject({ state: 'past_due', renews_at: null });
    expect(planOf(info({ isActive: false }))).toMatchObject({ state: 'canceled', renews_at: null });
  });
  it('sin fecha final es para siempre', () => { expect(planOf(info({ expirationDate: null }))).toMatchObject({ kind: 'one_time', valid_until: null }); });
});

describe('entre la cuenta y la tienda', () => {
  const now = '2026-12-29T00:00:00.000Z';
  const plan = (change: Partial<Plan>): Plan => ({ source: 'hotmart', kind: 'subscription', state: 'active', valid_until: until, renews_at: null, ...change });
  it('gana el abierto; entre abiertos, el que dure más; en empate, el de la cuenta', () => {
    const [closed, open, long, forever] = [plan({ state: 'revoked' }), plan({ source: 'app_store' }), plan({ valid_until: '2028-01-01T00:00:00.000Z' }), plan({ valid_until: null })];
    expect(bestPlan(null, null, now)).toBeNull();
    expect(bestPlan(null, open, now)).toBe(open);
    expect(bestPlan(closed, open, now)).toBe(open);
    expect(bestPlan(open, closed, now)).toBe(open);
    expect(bestPlan(open, long, now)).toBe(long);
    expect(bestPlan(forever, long, now)).toBe(forever);
    expect(bestPlan(long, forever, now)).toBe(forever);
    const mine = plan({});
    expect(bestPlan(mine, open, now)).toBe(mine);
  });
});

it('los avisos toleran un dato raro y empiezan apagados', () => {
  for (const raw of [null, 3, 'x', { daily: 'toString', timer: 'sí' }]) expect(readAlerts(raw)).toEqual({ daily: null, timer: false });
  expect(readAlerts({ daily: 'lunch', timer: true })).toEqual({ daily: 'lunch', timer: true });
});
it('solo valen los nombres de la lista', () => {
  expect(PLANTS.every(isPlant)).toBe(true);
  for (const raw of ['menta', 'Una grosería', '', null]) expect(isPlant(raw)).toBe(false);
});
it('la huella para Apple es la misma, escrita en hexadecimal', () => { expect(hexOf('-_8AAQ')).toBe('fbff0001'); });
