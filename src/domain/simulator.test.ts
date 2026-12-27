import { describe, expect, it } from 'vitest';
import { readActivity, readPace, SIM, simulate, SPANS, type Pace, type Span } from './simulator.ts';

const spans = Object.keys(SPANS) as Span[];
const pages: Pace = { count: 8, every: 10, unit: 'páginas' };
const songs: Pace = { count: 1, every: 60, unit: 'canciones' };

describe('Tu año con 10 minutos', () => {
  it('leer 10 minutos al día', () => {
    expect(simulate(pages, 10, 'month')).toEqual({ hours: 5, main: 240, books: null });
    expect(simulate(pages, 10, 'half')).toEqual({ hours: 30, main: 1460, books: 5 });
    expect(simulate(pages, 10, 'year')).toEqual({ hours: 61, main: 2920, books: 11 });
  });
  it('lo propio se cuenta en horas, o con la medida que la persona diga', () => {
    expect(simulate(null, 22, 'year')).toEqual({ hours: 134, main: 134, books: null });
    expect(simulate(songs, 10, 'year')).toEqual({ hours: 61, main: 61, books: null });
    expect(simulate({ ...songs, count: 5, every: 10 }, 10, 'year').main).toBe(1830);
    expect(simulate({ count: 5, every: 60, unit: 'km' }, 10, 'year').main).toBe(304);
  });
  it('los libros salen solo de páginas, también si la persona cambió su ritmo', () => {
    expect(simulate({ ...pages, count: 4 }, 10, 'year').books).toBe(5);
    expect(simulate({ ...pages, unit: 'Paginas ' }, 10, 'year').books).toBe(11);
    expect(simulate({ ...pages, unit: 'versículos' }, 10, 'year').books).toBeNull();
  });
  it('más minutos o más tiempo nunca dan menos', () => {
    for (const m of [null, pages, songs]) {
      for (const span of spans)
        for (let n = SIM.min; n < SIM.max; n++) expect(simulate(m, n + 1, span).main, `${m?.unit} ${n}`).toBeGreaterThanOrEqual(simulate(m, n, span).main);
      const [a, b, c] = spans.map((s) => simulate(m, 15, s).main);
      expect(a! < b! && b! < c!).toBe(true);
    }
  });
  it('no se sale del rango del control', () => {
    expect(simulate(pages, 0, 'year')).toEqual(simulate(pages, SIM.min, 'year'));
    expect(simulate(pages, 900, 'year')).toEqual(simulate(pages, SIM.max, 'year'));
  });
  it('una medida incompleta o rara no cuenta, y lo guardado se lee sin confiar', () => {
    for (const raw of [null, 5, {}, { ...songs, unit: ' ' }, { ...songs, every: 0 }, { ...songs, count: -1 }, { ...songs, count: '3' }]) expect(readPace(raw), JSON.stringify(raw)).toBeNull();
    expect(readPace({ ...songs, count: 1e9, unit: ` ${'x'.repeat(50)}` })).toEqual({ count: 9999, every: 60, unit: 'x'.repeat(20) });
    expect(readActivity({ name: 'Tocar guitarra', measure: { every: 3 } })).toEqual({ name: 'Tocar guitarra', measure: null });
    expect(readActivity({ measure: songs })).toBeNull();
  });
});
