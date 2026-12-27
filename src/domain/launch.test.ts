import { expect, it } from 'vitest';
import { ownerGaps, payUrl, readLaunch, type Launch } from './launch.ts';

const EMPTY: Launch = { year: '', month: '', founder: '', founder_price: 19.99, owner: { name: '', nit: '', city: '', address: '', phone: '', email: '', since: '', site: '' } };
it('un enlace de pago solo puede ir a Hotmart, con https', () => {
  for (const ok of ['https://pay.hotmart.com/A1?off=x', ' https://hotmart.com/es/a ', 'https://go.hotmart.com/B']) expect(payUrl(ok)).toBe(ok.trim());
  for (const bad of ['', 'hola', 'http://pay.hotmart.com/A', 'https://hotmart.com.malo.test/', 'https://malohotmart.com/', 'https://pay.hotmart.com@malo.test/', 'https://a:b@pay.hotmart.com/', 'javascript:alert(1)']) expect(payUrl(bad), bad).toBe('');
});
it('lo del servidor manda, lo que falte sale del código, y lo raro no rompe nada', () => {
  const base: Launch = { ...EMPTY, year: 'https://pay.hotmart.com/base', owner: { ...EMPTY.owner, name: 'Base', email: 'a@base.test' } };
  const got = readLaunch({ year: null, month: 'https://pay.hotmart.com/m', owner: { name: ' Nueva ', nit: 5 } }, base);
  expect(got).toEqual({ ...base, month: 'https://pay.hotmart.com/m', owner: { ...base.owner, name: 'Nueva' } });
  for (const odd of [null, undefined, 'x', 3, [], { owner: 'x', year: 'https://malo.test/' }]) expect(readLaunch(odd, base)).toEqual(base);
});
it('el Pase Fundador es opcional: solo con un enlace válido, y con su propio precio', () => {
  expect(readLaunch({ founder: 'https://pay.hotmart.com/F1', founder_price: 24.5 }, EMPTY)).toMatchObject({ founder: 'https://pay.hotmart.com/F1', founder_price: 24.5 });
  expect(readLaunch({ founder: 'https://malo.test/F1', founder_price: null }, EMPTY)).toMatchObject({ founder: '', founder_price: 19.99 });
  for (const odd of [0, -5, 1e9, '19', NaN]) expect(readLaunch({ founder_price: odd }, EMPTY).founder_price).toBe(19.99);
});
it('dice qué le falta a la política; el dominio no hace falta', () => {
  expect(ownerGaps(EMPTY.owner)).toEqual(['name', 'nit', 'city', 'address', 'phone', 'email', 'since']);
  expect(ownerGaps({ name: 'a', nit: 'b', city: 'c', address: 'd', phone: 'e', email: 'f', since: 'g', site: '' })).toEqual([]);
});
