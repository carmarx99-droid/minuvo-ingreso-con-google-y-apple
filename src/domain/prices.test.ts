import { expect, it } from 'vitest';
import { PRICES } from '../config/plans.ts';
import { priceFacts } from './prices.ts';

it('saca las cuentas del ahorro con los precios reales', () => {
  expect(priceFacts(PRICES)).toEqual({ twelve: 83.88, saved: 44.88, percent: 53, perMonth: 3.25, perDay: 0.11, share: 3900 / 8388 });
});
it('redondea siempre en contra: ni un punto de ahorro de más ni un centavo de menos', () => {
  const p = priceFacts({ month: 9.99, year: 59.99 });
  expect(p.percent).toBe(49); // 49,96 %
  expect(p.perMonth * 12).toBeGreaterThanOrEqual(59.99);
  expect(p.perDay * 365).toBeGreaterThanOrEqual(59.99);
});
