import { expect, it } from 'vitest';
import { DEFAULT_MICRO, LIBRARY, suggestMicro } from './library.ts';

it('toda idea trae una versión mínima que cabe en la base de datos', () => {
  const ideas = LIBRARY.flatMap((a) => a.ideas);
  for (const x of ideas) {
    expect(x.micro.length, x.title).toBeGreaterThan(5);
    expect(x.micro.length, x.title).toBeLessThanOrEqual(140);
  }
  expect(new Set(ideas.map((x) => x.title)).size).toBe(ideas.length);
  for (const a of LIBRARY) expect(a.ideas[0]).toBeTruthy();
});
it('sugiere sin importar tildes ni mayúsculas y siempre propone algo', () => {
  expect(suggestMicro('FRANCÉS con Ana')).toBe('Di tres palabras en voz alta');
  expect(suggestMicro('leer 10 paginas')).toBe('Lee una página');
  expect(suggestMicro('Xyz')).toBe(DEFAULT_MICRO);
});
