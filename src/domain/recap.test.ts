import { describe, expect, it } from 'vitest';
import { addDays, mayAsk, NO_RATING, readRating, recapOf, spansOf, type FocusSession, type Item, type ItemLog, type RecapTime } from './index.ts';

const row = { user_id: 'u', created_at: '', updated_at: '', deleted_at: null, rev: 0 };
const item = (id: string, position = 0) => ({ ...row, id, title: id, kind: 'habit', position }) as unknown as Item;
const log = (item_id: string, local_date: string, hour = 15) => ({ ...row, id: item_id + local_date, item_id, local_date, level: 'full', value: null, created_at: `${local_date}T${String(hour).padStart(2, '0')}:00:00Z` }) as ItemLog;
const focus = (local_date: string, minutes: number, kind = 'timer') => ({ ...row, id: local_date, local_date, kind, done_seconds: minutes * 60 }) as unknown as FocusSession;
const days = (from: string, n: number, every = 1) => Array.from({ length: n }, (_, i) => addDays(from, i * every));
const YEAR: RecapTime = { kind: 'year', from: '2026-01-01', to: '2026-12-25' };
const of = (logs: ItemLog[], sessions: FocusSession[] = []) => recapOf({ allItems: ['leer', 'correr', 'c', 'd', 'e'].map(item), logs, sessions, pathSteps: [] }, [], YEAR, 'UTC');

describe('de cuándo', () => {
  it('el mes y el año en curso', () => {
    expect(spansOf('2026-12-25')).toEqual([{ kind: 'month', from: '2026-12-01', to: '2026-12-25' }, YEAR]);
  });
  it('recién empezado, el que terminó', () => {
    expect(spansOf('2027-01-03')).toEqual([{ kind: 'month', from: '2026-12-01', to: '2026-12-31' }, { kind: 'year', from: '2026-01-01', to: '2026-12-31' }]);
    expect(spansOf('2027-01-16').map((s) => s.from)).toEqual(['2027-01-01', '2027-01-01']);
    expect(spansOf('2027-03-02')[0]).toMatchObject({ from: '2027-02-01', to: '2027-02-28' });
  });
});
describe('el resumen', () => {
  it('cuenta lo de ese tiempo y nombra el hábito que más se hizo', () => {
    const r = of([log('leer', '2026-05-01'), log('leer', '2026-05-02'), log('correr', '2026-05-02'), log('leer', '2025-12-31')], [focus('2026-05-03', 25), focus('2026-05-04', 3, 'breathe')]);
    expect(r).toMatchObject({ actions: 3, activeDays: 3, focus: 25, sessions: 1, ready: true, top: { title: 'leer', times: 2 } });
  });
  it('vacío no está listo ni inventa', () => {
    expect(of([])).toMatchObject({ actions: 0, activeDays: 0, top: null, ready: false, plant: 'sprout' });
  });
  it.each([
    ['sprout', days('2026-05-01', 4).map((d) => log('leer', d)), []],
    ['bamboo', days('2026-05-01', 12).map((d) => log('leer', d)), []],
    ['cactus', ['01', '02', '10', '11', '20', '21'].map((d) => log('leer', `2026-05-${d}`)), []],
    ['sunflower', days('2026-05-01', 8, 2).map((d) => log('leer', d, 8)), []],
    ['moonflower', days('2026-05-01', 8, 2).map((d) => log('leer', d, 22)), []],
    ['oak', days('2026-05-01', 6).map((d) => log('leer', d)), days('2026-05-01', 6).map((d) => focus(d, 30))],
    ['vine', days('2026-05-01', 8, 2).map((d, i) => log(['leer', 'correr', 'c', 'd', 'e'][i % 5]!, d)), []],
    ['fern', days('2026-05-01', 8, 2).map((d) => log('leer', d)), []],
  ] as const)('la planta: %s', (plant, logs, sessions) => {
    expect(of([...logs], [...sessions]).plant).toBe(plant);
  });
  it('lo marcado después no dice a qué hora se hizo', () => {
    const late = days('2026-05-01', 8, 2).map((d) => ({ ...log('leer', d), created_at: '2026-06-01T08:00:00Z' }));
    expect(of(late).plant).toBe('fern');
  });
});
describe('cuándo se pide calificar', () => {
  it('después de una semana y solo a quien la usó', () => {
    expect(mayAsk(NO_RATING, '2026-12-18', 3, '2026-12-25')).toBe(true);
    expect(mayAsk(NO_RATING, '2026-12-19', 5, '2026-12-25')).toBe(false);
    expect(mayAsk(NO_RATING, '2026-01-01', 2, '2026-12-25')).toBe(false);
  });
  it('«Ahora no» la calla dos meses, y la segunda vez para siempre', () => {
    const no = (times: number) => ({ ...NO_RATING, no: { times, on: '2026-10-26' } });
    expect(mayAsk(no(1), '2026-01-01', 9, '2026-12-24')).toBe(false);
    expect(mayAsk(no(1), '2026-01-01', 9, '2026-12-25')).toBe(true);
    expect(mayAsk(no(2), '2026-01-01', 9, '2027-12-25')).toBe(false);
  });
  it('quien ya calificó no vuelve a verla, y un dato dañado no rompe nada', () => {
    expect(mayAsk({ ...NO_RATING, id: 'x', stars: 2 }, '2026-01-01', 9, '2026-12-25')).toBe(false);
    for (const bad of [null, 3, { stars: 9, id: 'x' }, { no: 'a' }]) expect(readRating(bad)).toEqual(NO_RATING);
  });
});
