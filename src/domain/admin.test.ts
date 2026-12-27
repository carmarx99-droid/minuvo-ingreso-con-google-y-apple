import { expect, it } from 'vitest';
import { accessState, endOfDay, grantUntil } from './admin.ts';

const NOW = '2026-12-26T15:00:00.000Z';
it('da 30 días o un año desde hoy, y extender suma a lo que ya tiene', () => {
  expect(grantUntil(NOW, null, '30d')).toBe('2027-01-25T15:00:00.000Z');
  expect(grantUntil(NOW, null, '1y')).toBe('2027-12-26T15:00:00.000Z');
  expect(grantUntil(NOW, '2027-02-01T00:00:00.000Z', '30d')).toBe('2027-03-03T00:00:00.000Z');
  expect(grantUntil(NOW, '2026-01-01T00:00:00.000Z', '30d')).toBe('2027-01-25T15:00:00.000Z'); // lo vencido no resta
});
it('una fecha vale hasta el final de ese día', () => {
  expect(new Date(endOfDay('2027-01-15')!).getHours()).toBe(23);
  expect(endOfDay('')).toBeNull();
});
it('con la fecha pasada ya terminó, aunque diga activo', () => {
  expect(accessState({ state: 'active', valid_until: '2026-12-26T14:59:00+00:00' }, NOW)).toBe('ended');
  expect(accessState({ state: 'canceled', valid_until: '2027-01-01T00:00:00Z' }, NOW)).toBe('canceled');
  expect(accessState({ state: 'active', valid_until: null }, NOW)).toBe('active');
  expect(accessState({ state: 'revoked', valid_until: '2026-01-01T00:00:00Z' }, NOW)).toBe('revoked');
});
