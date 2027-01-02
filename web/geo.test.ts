import { expect, it } from 'vitest';
import { onRequestGet } from '../functions/api/geo.js';

const pide = async (pais?: string): Promise<[unknown, string | null]> => {
  const reply = onRequestGet({ request: new Request('https://ejemplo.test/api/geo', pais ? { headers: { 'CF-IPCountry': pais } } : {}) });
  return [await reply.json(), reply.headers.get('Cache-Control')];
};

it('Colombia paga en pesos; el resto y lo desconocido, en dólares; nada se guarda en caché', async () => {
  expect(await pide('CO')).toEqual([{ country: 'CO', currency: 'COP' }, 'no-store']);
  expect(await pide('MX')).toEqual([{ country: 'MX', currency: 'USD' }, 'no-store']);
  expect(await pide()).toEqual([{ country: 'US', currency: 'USD' }, 'no-store']);
});
