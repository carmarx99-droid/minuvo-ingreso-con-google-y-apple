import { expect, it } from 'vitest';
import { PRICES } from '../config/plans.ts';
import { priceFacts } from './prices.ts';

it('saca las cuentas del ahorro con los precios reales', () => {
  expect(priceFacts(PRICES)).toEqual({ twelve: 95.88, percent: 53 });
});
it('redondea en contra: ni un punto de ahorro de más', () => {
  expect(priceFacts({ month: 9.99, year: 59.99 }).percent).toBe(49); // 49,96 %
});
