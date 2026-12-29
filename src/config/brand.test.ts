import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, it } from 'vitest';
import { APP_NAME, STORAGE_PREFIX } from './brand.ts';

const ROOT = join(import.meta.dirname, '../..');
const SKIP = new Set(['node_modules', 'dist', 'dist-tienda', 'android', 'ios', '.git', 'redes']);
const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    SKIP.has(e.name) ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
const files = walk(ROOT).filter((f) => /\.(tsx?|jsx?|css|html|json|webmanifest|sql|md)$/.test(f));
const read = (f: string) => readFileSync(f, 'utf8');

it('el nombre de la app se escribe en un solo archivo', () => {
  const found = files.filter((f) => read(f).toLowerCase().includes(APP_NAME.toLowerCase())).map((f) => relative(ROOT, f));
  expect(found).toEqual([join('src', 'config', 'brand.ts')]);
});
it('lo guardado en el teléfono no depende del nombre', () => {
  expect(STORAGE_PREFIX.toLowerCase()).not.toContain(APP_NAME.toLowerCase());
});
/** Paisajes de las postales: no son interfaz, no llevan texto y se ven igual en claro y en oscuro. */
const ILLUSTRATIONS = join('ui', 'postcards.tsx');
it('los colores salen solo de los tokens y el texto se mide en rem', () => {
  const styles = files.filter((f) => /\.(css|tsx)$/.test(f) && !f.endsWith('tokens.css') && !f.endsWith(ILLUSTRATIONS) && !f.includes('.test.'));
  expect(styles.length).toBeGreaterThan(5);
  for (const f of styles) {
    expect(read(f), f).not.toMatch(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b(?![\w-])/i);
    expect(read(f), f).not.toMatch(/font-size:\s*[\d.]+px|fontSize:\s*['"]?[\d.]+(px|['",\s}])/);
  }
});
it('las ilustraciones con colores propios no llevan texto', () => {
  expect(read(join(ROOT, 'src', ILLUSTRATIONS))).not.toMatch(/<text|var\(--ink/);
});
