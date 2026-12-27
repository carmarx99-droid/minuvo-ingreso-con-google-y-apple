import { describe, expect, it } from 'vitest';
import { FREE, isOpen, mayStart, openModules, readPlan, type Plan } from './access.ts';
import { activeModules, BUILT, visibleTabs, type ModulePrefs } from './modules.ts';

const plan = (p: Partial<Plan> = {}): Plan => ({ source: 'hotmart', kind: 'subscription', state: 'active', valid_until: '2027-01-10T00:00:00.000Z', renews_at: null, ...p });
const full: ModulePrefs = { level: 'full', changes: {} };

describe('Plus', () => {
  it('está abierto hasta la fecha pagada, también cancelado o con un cobro pendiente', () => {
    for (const state of ['active', 'past_due', 'canceled'] as const) {
      expect(isOpen(plan({ state }), '2027-01-09T23:59:59.000Z')).toBe(true);
      expect(isOpen(plan({ state }), '2027-01-10T00:00:00.001Z')).toBe(false);
    }
  });
  it('un pago único es para siempre, y un reembolso lo cierra', () => {
    expect(isOpen(plan({ kind: 'one_time', valid_until: null }), '2099-01-01T00:00:00.000Z')).toBe(true);
    expect(isOpen(plan({ state: 'revoked', valid_until: null }), '2026-01-01T00:00:00.000Z')).toBe(false);
    expect(isOpen(null, '2026-01-01T00:00:00.000Z')).toBe(false);
  });
  it('lee lo del servidor y descarta lo que no entiende', () => {
    expect(readPlan({ ...plan(), valid_until: '2027-01-10T00:00:00+00:00' })).toEqual(plan());
    for (const raw of [null, 'x', {}, { ...plan(), state: 'otro' }, { ...plan(), valid_until: 'mañana' }, { ...plan(), source: 5 }]) expect(readPlan(raw), JSON.stringify(raw)).toBeNull();
  });
});

describe('sin Plus', () => {
  it('Hoy queda completo, y lo demás se esconde sin tocar lo que la persona eligió', () => {
    const open = openModules(full, true);
    expect([...open].sort()).toEqual([...FREE].sort());
    for (const m of BUILT.filter((b) => b.tab === 'today')) expect(open.has(m.id), m.id).toBe(true);
    expect(visibleTabs(open)).toEqual(['today', 'focus', 'grow', 'more']);
    expect(openModules(full, false)).toEqual(activeModules(full));
  });
  it('en Mínima no aparece nada nuevo', () => {
    expect(openModules({ level: 'minimal', changes: {} }, true).size).toBe(0);
  });
  it('un camino a la vez: el que ya está en marcha sigue, y otro espera', () => {
    const a = { id: 'a' };
    expect(mayStart([], null, true)).toBe(true);
    expect(mayStart([a], 'a', true)).toBe(true);
    expect(mayStart([a], null, true)).toBe(false);
    expect(mayStart([a], 'b', true)).toBe(false);
    expect(mayStart([a, { id: 'b' }], 'c', false)).toBe(true);
  });
});
