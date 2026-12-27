import { expect, it } from 'vitest';
import { chime, LOOP } from './chime.ts';

it.each([44_100, 48_000])('la alarma a %s Hz se repite sin saltos y nunca satura', (rate) => {
  const wave = chime(rate);
  expect(wave.length).toBe(Math.round(rate * LOOP));
  const peak = wave.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
  expect(peak).toBeGreaterThan(0.4);
  expect(peak).toBeLessThan(1);
  expect(Math.abs(wave[0]!)).toBeLessThan(0.001);
  expect(wave.slice(-Math.round(rate * 0.05)).every((v) => Math.abs(v) < 0.004)).toBe(true); // termina callada
});
