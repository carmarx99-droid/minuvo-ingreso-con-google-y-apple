import { describe, expect, it } from 'vitest';
import { AIMS, SIM, simulate, SPANS, type Span } from './simulator.ts';

const spans = Object.keys(SPANS) as Span[];

describe('Tu año con 10 minutos', () => {
  it('leer 10 minutos al día', () => {
    expect(simulate('read', 10, 'month')).toEqual({ hours: 5, main: 240, whole: null });
    expect(simulate('read', 10, 'half')).toEqual({ hours: 30, main: 1460, whole: 5 });
    expect(simulate('read', 10, 'year')).toEqual({ hours: 61, main: 2920, whole: 11 });
  });
  it.each([
    ['language', { hours: 61, main: 1830, whole: null }],
    ['move', { hours: 61, main: 304, whole: null }],
    ['meditate', { hours: 61, main: 21_900, whole: null }],
    ['create', { hours: 61, main: 54_750, whole: 1 }],
  ] as const)('un año de %s', (aim, outcome) => expect(simulate(aim, 10, 'year')).toEqual(outcome));
  it('más minutos o más tiempo nunca dan menos', () => {
    for (const aim of AIMS) {
      for (const span of spans)
        for (let m = SIM.min; m < SIM.max; m++) expect(simulate(aim, m + 1, span).main, `${aim} ${m}`).toBeGreaterThanOrEqual(simulate(aim, m, span).main);
      const [a, b, c] = spans.map((s) => simulate(aim, 15, s).main);
      expect(a! < b! && b! < c!).toBe(true);
    }
  });
  it('hasta lo más pequeño se nota en un año', () => {
    expect(simulate('read', 2, 'year')).toMatchObject({ main: 584, whole: 2 });
    for (const aim of AIMS) expect(simulate(aim, 2, 'month').main, aim).toBeGreaterThan(0);
  });
  it('no se sale del rango del control', () => {
    expect(simulate('read', 0, 'year')).toEqual(simulate('read', SIM.min, 'year'));
    expect(simulate('read', 900, 'year')).toEqual(simulate('read', SIM.max, 'year'));
  });
});
