import { expect, it } from 'vitest';
import { estricto, leftText } from './estricto.ts';

const texts = (() => {
  const all: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') all.push(v);
    else if (typeof v === 'function') for (const a of [1, 3]) try { walk((v as (...x: unknown[]) => unknown)(a, 2, 5)); } catch { /* pide una lista: abajo */ }
    else if (typeof v === 'object' && v !== null) Object.values(v).forEach(walk);
  };
  walk(estricto);
  return [...all, ...(['kept', 'failed', 'free'] as const).flatMap((x) => [estricto.today.yesterday(x, 1, 3), estricto.record.result(x, 1, 3)]), estricto.today.pending(['Pagar la luz'], '3 h 40 min')];
})();

it('directo, pero sin humillar: juzga el día y no a la persona', () => {
  expect(texts.length).toBeGreaterThan(90);
  expect(texts.filter((s) => /flojo|vago|perdedor|débil|inútil|vergüenza|excusa|patétic|rendiste|racha|[¡!]/i.test(s))).toEqual([]);
});
it('las frases que se firmaron', () => {
  expect(estricto.today.yesterday('failed', 1, 3)).toBe('Ayer fallaste. 1 de 3.');
  expect(estricto.today.kept(3)).toBe('Día cumplido. 3 de 3.');
  expect(estricto.today.pending(['Pagar la luz'], leftText(220 * 60_000))).toBe('Pendiente: Pagar la luz. Cierra en 3\u00a0h 40\u00a0min.');
  expect(estricto.today.pending(['A', 'B', 'C', 'D'], '1 h')).toBe('Pendiente: A, B y 2 más. Cierra en 1 h.');
  expect(estricto.today.away('9 de enero', 2)).toBe('Último registro: 9 de enero. 2 días fallados.');
  expect(estricto.past.quit(12, 60)).toBe('Abandonado. Día 12 de 60');
  expect([leftText(59_000), leftText(60_000), leftText(7_200_000)]).toEqual(['menos de 1\u00a0min', '1\u00a0min', '2\u00a0h']);
});
