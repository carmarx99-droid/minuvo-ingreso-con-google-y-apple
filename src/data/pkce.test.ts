import { expect, it } from 'vitest';
import { challengeOf, newVerifier } from './pkce.ts';

it('la huella coincide con el ejemplo del estándar (RFC 7636, apéndice B)', async () => {
  expect(await challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
});
it('el secreto cambia cada vez y tiene el largo y las letras que acepta el servidor', () => {
  const all = Array.from({ length: 50 }, newVerifier);
  expect(new Set(all).size).toBe(50);
  for (const v of all) expect(v).toMatch(/^[\w-]{43,128}$/);
});
