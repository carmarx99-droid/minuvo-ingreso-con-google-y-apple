import { expect, it } from 'vitest';
import type { Item, ItemLog, LocalDate, Task } from './model.ts';
import { keepFor, readShift, shiftFor, standing, unmoved, type Shift } from './shift.ts';

const T = '2026-12-01T00:00:00.000Z', HOY = '2026-12-29';
const base = { user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0, system_id: null, micro_action: 'm', micro_seconds: 120, energy_level: 'medium' as const, target_value: null, unit: null, paused_at: null, identity: null };
const task = (id: string, due_on: LocalDate | null, position = 0): Task => ({ ...base, id, title: id, kind: 'task', weekdays: null, due_on, position });
const habit = (id: string): Item => ({ ...base, id, title: id, kind: 'habit', weekdays: null, due_on: null, position: 0, history: [{ from: '2026-01-01', weekdays: null, paused: false }] });
const log = (item_id: string): ItemLog => ({ user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0, id: `l${item_id}`, item_id, local_date: HOY, level: 'full', value: null });
const none = readShift(null, HOY);
const seis = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => task(id, HOY, i));
const plan = (items: Item[], energy: 'low' | 'medium' | 'high', more: Partial<Parameters<typeof shiftFor>[0]> = {}) =>
  shiftFor({ items, logs: [], day: undefined, shift: none, energy, today: HOY, ...more });
const applied = (items: Item[], shift: Shift) => items.map((i) => { const m = shift.moves.find((x) => x.id === i.id); return m && i.kind === 'task' ? { ...i, due_on: m.to } : i; });

it('con poca energía queda una cosa en hoy y el resto pasa a mañana', () => {
  expect(plan(seis, 'low')).toEqual(['b', 'c', 'd', 'e', 'f'].map((id) => ({ id, from: HOY, to: '2026-12-30' })));
  expect(plan(seis, 'medium').map((m) => m.id)).toEqual(['e', 'f']);
  expect(plan(seis, 'high')).toEqual([]);
});
it('al bajar la pila salen de una en una, nunca en bloques, y siempre en el mismo orden', () => {
  let antes: string[] = [];
  for (let level = 100; level >= 0; level--) {
    const salen = plan(seis, 'low', { level }).map((m) => m.id).sort();
    expect(salen.length - antes.length).toBeLessThanOrEqual(1);
    expect(salen).toEqual(expect.arrayContaining(antes));
    antes = salen;
  }
  expect(antes).toEqual(['b', 'c', 'd', 'e', 'f']);
});
it('se queda primero la fecha más vieja y sale primero lo que menos apura', () => {
  const items = [task('sin-dia', null, 0), task('hoy', HOY, 1), task('atrasada', '2026-12-20', 2)];
  expect(plan(items, 'low').map((m) => m.id)).toEqual(['hoy', 'sin-dia']);
  expect(plan(items, 'low', { level: 50 }).map((m) => m.id)).toEqual(['sin-dia']);
});
it('lo innegociable nunca pasa a mañana, ni con la pila vacía', () => {
  const anchors = new Set(['e', 'f']);
  expect(plan(seis, 'low', { level: 0, anchors }).map((m) => m.id)).toEqual(['a', 'b', 'c', 'd']);
  expect(plan(seis, 'low', { level: 0, anchors: new Set(seis.map((t) => t.id)) })).toEqual([]);
});
it('entre las que no tienen fecha se quedan las más livianas, y las demás pasan', () => {
  const pesada = { ...task('pesada', null), energy_level: 'high' as const }, liviana = { ...task('liviana', null, 1), energy_level: 'low' as const };
  expect(plan([pesada, liviana], 'low').map((m) => m.id)).toEqual(['pesada']);
});
it('no mueve hábitos, la misión, lo hecho ni lo que la persona trajo de vuelta; se queda lo que tenía fecha', () => {
  expect(plan([habit('h1'), habit('h2'), task('suelta', null), task('hoy', HOY)], 'low')).toEqual([{ id: 'suelta', from: null, to: '2026-12-30' }]);
  expect(keepFor(17, 5)).toBe(1);
  expect(keepFor(83, 5)).toBe(5);
  expect(plan(seis.slice(0, 3), 'low', { day: { mission_id: 'c' } }).map((m) => m.id)).toEqual(['b']);
  expect(plan(seis.slice(0, 3), 'low', { logs: [log('b')] }).map((m) => m.id)).toEqual(['c']);
  expect(plan(seis.slice(0, 3), 'low', { shift: { ...none, kept: ['b'] } }).map((m) => m.id)).toEqual(['c']);
});
it('cambiar de idea parte siempre de lo que había: subir la pila las devuelve a su fecha, también a «sin día»', () => {
  const items = [task('a', HOY), task('b', null, 1), task('c', '2026-12-20', 2)];
  const shift = { ...none, moves: plan(items, 'low') };
  const luego = applied(items, shift);
  expect(shift.moves).toHaveLength(2);
  expect(plan(luego, 'low', { shift })).toEqual(shift.moves);
  expect(unmoved(luego, standing(shift, luego, []))).toEqual(items);
  expect(plan(luego, 'high', { shift })).toEqual([]);
});
it('lo que la persona cambió, borró o hizo después ya no se toca', () => {
  const shift = { ...none, moves: plan(seis.slice(0, 4), 'low') };
  const [a, b, c, d] = applied(seis.slice(0, 4), shift) as [Task, Task, Task, Task];
  expect(standing(shift, [a, { ...b, due_on: '2027-02-01' }, { ...c, deleted_at: T }, d], [log('d')])).toEqual([]);
});
it('lo movido vale solo ese día, y un dato dañado se lee como nada', () => {
  const guardado = { day: HOY, moves: [{ id: 'a', from: null, to: '2026-12-30' }], kept: ['b'] };
  expect(readShift(guardado, HOY)).toEqual(guardado);
  for (const raw of [null, 'x', { ...guardado, day: '2026-12-28' }, { day: HOY, moves: 3, kept: [] }]) expect(readShift(raw, HOY)).toEqual({ day: HOY, moves: [], kept: [] });
  expect(readShift({ day: HOY, moves: [null, { id: 1 }], kept: [4] }, HOY)).toEqual({ day: HOY, moves: [], kept: [] });
});
