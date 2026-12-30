import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AMBIENTS, HOURS, monoOf, paletteOf, toneOf, type Palette } from '../domain/index.ts';
import { contrast, parseHex } from './contrast.ts';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
type Tokens = Record<string, string>;

/** Todos los bloques cuyo selector incluye ese texto, en orden. */
function read(selector: string): Tokens {
  const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, names]) => names!.split(',').some((s) => s.trim() === selector));
  if (!found.length) throw new Error(`No está ${selector}`);
  return Object.fromEntries(found.flatMap(([, , body]) => [...body!.matchAll(/(--)?([\w-]+):\s*([^;]+);/g)].map((m) => [m[2]!, m[3]!.trim()])));
}
const base = read(':root');
const palettes = [...HOURS, ...AMBIENTS.filter((a) => a !== 'daylight').map((a) => paletteOf(a, '12:00'))];
const of = (p: Palette): Tokens => ({ ...base, ...read(`[data-tone='${toneOf(p)}']`), ...read(`[data-palette='${p}']`) });
const readable = read(':root[data-readable]');
const withReadable = (t: Tokens) => ({ ...t, ...Object.fromEntries(Object.entries(readable).map(([k, v]) => [k, t[/^var\(--([\w-]+)\)$/.exec(v)?.[1] ?? ''] ?? v])) });

/** Las del Modo Estricto no se eligen, pero se leen igual de bien. */
const modes = [...palettes, monoOf(false), monoOf(true)].flatMap((p) => [[p, of(p)], [`${p}, legible`, withReadable(of(p))]] as const);
const pairs = (texts: string[], grounds: string[]) => texts.flatMap((text) => grounds.map((ground) => [text, ground] as const));

it('hay cinco horas y cinco ambientes fijos', () => {
  expect(palettes).toEqual(['dawn', 'morning', 'afternoon', 'dusk', 'night', 'linen', 'cafe', 'forest', 'plum', 'ink']);
});
describe.each(modes)('contraste en %s', (_, t) => {
  const c = (name: string) => parseHex(t[name] ?? '');
  it.each([
    ...pairs(['ink', 'ink-2', 'ink-off', 'accent', 'danger'], ['bg', 'surface', 'press']),
    ...pairs(['ink', 'ink-2', 'accent'], ['sky-top', 'sky-end']), // el encabezado de Hoy va sobre el cielo
    ...pairs(['ink', 'ink-2'], ['sky-low', 'sky-mid', 'sky-high']), // la entrada
    ...pairs(['night-ink', 'night-ink-2'], ['night-top', 'night-end']),
    ...['mint', 'honey', 'sky', 'deep'].flatMap((b) => pairs([`${b}-ink`, `${b}-soft`], [b, `${b}-press`])), // los bloques de color
    ...['mint', 'honey', 'sky'].flatMap((b) => pairs([`${b}-ink`, `${b}-soft`], ['surface'])), // y lo blanco que llevan adentro
    ['on-accent', 'accent'] as const, ['bg', 'ink'] as const, // botones y avisos
  ])('%s sobre %s llega a 4,5:1', (text, ground) => {
    expect(contrast(c(text), c(ground))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(['bg', 'surface'])('el borde de un control se distingue sobre %s (3:1)', (ground) => {
    expect(contrast(c('control'), c(ground))).toBeGreaterThanOrEqual(3);
  });
  it.each(['energy-low', 'energy-mid', 'energy-high'])('%s se distingue dentro de la pila (3:1)', (fill) => {
    expect(contrast(c(fill), c('surface'))).toBeGreaterThanOrEqual(3);
  });
});

it.each([1, 2, 3, 4, 5, 6])('la lámina %i del resumen se lee', (n) => {
  expect(contrast(parseHex(base[`recap-${n}`]!), parseHex(base[`recap-${n}-ink`]!))).toBeGreaterThanOrEqual(7);
});

it('ningún ambiente oscuro es negro plano', () => {
  for (const p of palettes.filter((x) => toneOf(x) === 'dark')) {
    const [r, g, b] = parseHex(of(p)['bg']!);
    expect(Math.max(r, g, b) - Math.min(r, g, b), p).toBeGreaterThanOrEqual(8);
  }
});
it('cada ambiente define los mismos colores', () => {
  const names = (p: string) => Object.keys(read(`[data-palette='${p}']`)).filter((n) => n !== 'font-head').sort();
  for (const p of palettes) expect(names(p), p).toEqual(names('morning'));
});
it('el Modo Estricto define los mismos colores y es solo negro, blanco y grises', () => {
  for (const p of ['mono', 'mono-dark']) {
    const own = read(`[data-palette='${p}']`);
    expect(Object.keys(own)).toEqual(expect.arrayContaining(Object.keys(read("[data-palette='morning']")).filter((n) => n !== 'font-head')));
    for (const color of Object.values(own).filter((v) => v.startsWith('#'))) {
      const [r, g, b] = parseHex(color);
      expect(r === g && g === b, color).toBe(true);
    }
  }
});
it('la base es la mañana, y las páginas sueltas en oscuro son la noche', () => {
  expect(base).toMatchObject({ ...read("[data-palette='morning']"), ...read("[data-tone='light']") });
  const night = { ...read("[data-tone='dark']"), ...read("[data-palette='night']") };
  expect(Object.fromEntries([...css.slice(css.indexOf('@media (prefers-color-scheme: dark)')).split('}')[0]!.matchAll(/(--)?([\w-]+):\s*([^;{}]+);/g)].map((m) => [m[2]!, m[3]!.trim()]))).toEqual(night);
});
it('la fórmula coincide con valores conocidos', () => {
  expect(contrast(parseHex('#000000'), parseHex('#FFFFFF'))).toBeCloseTo(21, 5);
  expect(contrast(parseHex('#777777'), parseHex('#FFFFFF'))).toBeCloseTo(4.48, 2);
});
