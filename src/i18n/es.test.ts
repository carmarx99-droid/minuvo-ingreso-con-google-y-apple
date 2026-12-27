import { describe, expect, it } from 'vitest';
import { BUILT, COACH_CUES, COACH_MAX, FREE } from '../domain/index.ts';
import { es } from './es.ts';

it('cada frase del coach cabe en dos líneas y hay varias por situación', () => {
  for (const cue of COACH_CUES) {
    expect(new Set(es.coach[cue]).size, cue).toBeGreaterThanOrEqual(3);
    for (const line of es.coach[cue]) expect(line.length, line).toBeLessThanOrEqual(COACH_MAX);
  }
});
it('ningún texto usa culpa ni cuenta fallos', () => {
  const all: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === 'string') all.push(v);
    else if (typeof v === 'object' && v !== null) Object.values(v).forEach(walk);
  };
  walk(es);
  expect(all.length).toBeGreaterThan(150);
  // La única que nombra un fallo es la que promete que no se cobra: la primera lámina del recorrido.
  const promise = es.entry.tour.guilt.text;
  expect(promise).toMatch(/no vuelves a cero/);
  expect(all.filter((s) => s !== promise && /fallaste|perdiste|racha|vencid|deber[ií]as|otra vez no/i.test(s))).toEqual([]);
});

describe('lo que prometen los planes', () => {
  const { rows } = es.entry.offer;
  it('cada módulo está en una sola fila, del lado correcto', () => {
    expect(rows.flatMap(([, , ids]) => ids).sort()).toEqual(BUILT.map((m) => m.id).sort());
    for (const [text, free, ids] of rows) for (const id of ids) expect(FREE.has(id), `${text}: ${id}`).toBe(free);
  });
  it('los conectores que se cuentan son los que hay', () => {
    const { connectors: c } = es;
    const all = [c.feed.title, c.shortcuts.title, c.markdown.title, c.anki.title, c.webhook.title];
    expect(rows.at(-1)![0]).toMatch(new RegExp(`^${all.length} conectores: calendario, Siri, Markdown para Notion, Anki y webhook$`));
  });
  it('nada promete que la mascota nunca se marchita', () => {
    expect(JSON.stringify(es)).not.toMatch(/nunca se marchita/);
  });
});
