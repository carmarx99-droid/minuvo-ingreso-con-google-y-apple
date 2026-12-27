import { describe, expect, it } from 'vitest';
import {
  addDays, answer, dueCards, flowerFor, flowersOf, isSameEveryDay, MODULES, parseCards, pathView, POSTCARDS, postcardFor, questsDone, questsOf, reword, sortPaths, sow, stretches, waited,
  type CardAnswer, type DayFacts, type ModuleId, type PathStepDone, type PostcardId,
} from './index.ts';

const HOY = '2026-12-25';
const step = (id: string, title = id) => ({ id, title, action: '', why: '' });
const path = (ids: string[], started_on: string | null = '2026-12-20', id: string | null = 'p') => ({ id, steps: ids.map((i) => step(i)), started_on });
const did = (step_id: string, local_date: string, path_id = 'p') => ({ path_id, step_id, local_date }) as PathStepDone;

describe('caminos', () => {
  it('el paso de hoy es el primero sin hacer, y faltar no lo reinicia', () => {
    const p = path(['a', 'b', 'c']);
    expect(pathView(p, [], HOY)).toMatchObject({ next: { id: 'a', day: 1 }, count: 0, doneToday: false, finished: false });
    const v = pathView(p, [did('a', '2026-12-20'), did('b', '2026-12-21')], HOY); // cuatro días después
    expect(v).toMatchObject({ next: { id: 'c', day: 3 }, count: 2, doneToday: false });
  });
  it('editar, mover, quitar o agregar pasos conserva lo hecho', () => {
    const done = [did('a', '2026-12-20'), did('b', HOY)];
    expect(pathView(path(['b', 'x', 'a', 'c']), done, HOY)).toMatchObject({ next: { id: 'x', day: 2 }, count: 2, doneToday: true });
    expect(pathView(path(['b', 'c']), done, HOY)).toMatchObject({ next: { id: 'c' }, count: 1 });
    expect(pathView(path(['a', 'b']), done, HOY)).toMatchObject({ next: null, finished: true });
    expect(pathView(path(['a', 'b', 'nuevo']), done, HOY).finished).toBe(false); // alargarlo lo reabre
  });
  it('un ejemplo sin tocar y un camino vacío no rompen nada', () => {
    expect(pathView(path(['a'], null, null), [did('a', HOY)], HOY).count).toBe(0);
    expect(pathView(path([]), [], HOY)).toMatchObject({ next: null, finished: false });
  });
  it('primero el que se movió más recientemente; los terminados no estorban', () => {
    const ps = [path(['a'], '2026-12-01', '1'), path(['a', 'b'], '2026-12-02', '2'), path(['a', 'b'], '2026-12-24', '3'), path(['a'], null, null)];
    const { active, rest } = sortPaths(ps, [did('a', '2026-12-01', '1'), did('a', HOY, '2')], HOY);
    expect(active.map((p) => p.id)).toEqual(['2', '3']);
    expect(rest.map((p) => p.id)).toEqual(['1', null]);
  });
  it('reconoce cuando todos los días piden lo mismo', () => {
    expect(isSameEveryDay([step('a', 'Caminar'), step('b', 'Caminar')])).toBe(true);
    expect(isSameEveryDay([step('a', 'Caminar'), { ...step('b', 'Caminar'), why: 'x' }])).toBe(false);
    expect(isSameEveryDay([step('a', 'Caminar')])).toBe(false);
  });
});

describe('sembrar una meta', () => {
  it('al volver después de faltar se le recibe; al día siguiente, terminado o sin empezar, no', () => {
    const at = (started_on: string | null, done: ReturnType<typeof did>[]) => { const p = path(['a', 'b'], started_on); return waited(p, pathView(p, done, HOY), HOY); };
    expect(at('2026-12-20', [])).toBe(true);
    expect(at('2026-12-20', [did('a', '2026-12-23')])).toBe(true);
    expect(at('2026-12-20', [did('a', '2026-12-24')])).toBe(false);
    expect(at(HOY, [])).toBe(false);
    expect(at(null, [])).toBe(false);
    expect(at('2026-12-01', [did('a', '2026-12-02'), did('b', '2026-12-03')])).toBe(false);
  });
  it('todo camino termina en flor, y uno más largo da una más grande', () => {
    const sizes = [2, 7, 14, 21, 30].map(flowerFor);
    expect(sizes.every((s, i) => s > (sizes[i - 1] ?? 0.5))).toBe(true);
    expect(flowerFor(60)).toBe(1.5);
  });
  it('junta los días seguidos que piden lo mismo', () => {
    const parts = stretches([step('a', 'Correr'), step('b', 'Correr'), step('c', 'Descansar'), step('d', 'Correr')]);
    expect(parts.map((p) => [p.from, p.steps.length])).toEqual([[1, 2], [3, 1], [4, 1]]);
  });
  it('el primer paso se repite cada día, entre 1 y 60 días', () => {
    expect(sow('  Correr 1 km ', 21)).toHaveLength(21);
    expect(sow('Correr 1 km', 21)[20]).toEqual({ title: 'Correr 1 km', action: '', why: '' });
    expect([sow('x', 0).length, sow('x', 900).length]).toEqual([1, 60]);
  });
  it('cambiar lo que sigue no toca lo hecho y vale para los días que vienen', () => {
    const steps = [step('a', 'Correr'), step('b', 'Correr'), step('c', 'Correr')];
    expect(reword(steps, 'b', ' Correr 2 km ', new Set(['a'])).map((s) => s.title)).toEqual(['Correr', 'Correr 2 km', 'Correr 2 km']);
    expect(reword(steps, 'b', '   ', new Set(['a']))).toEqual(steps);
    expect(reword(steps, 'b', 'X', new Set(['a', 'c'])).map((s) => s.title)).toEqual(['Correr', 'X', 'Correr']);
    expect(reword([step('a'), step('b'), step('c')], 'b', 'X', new Set()).map((s) => s.title)).toEqual(['a', 'X', 'c']);
  });
});

describe('repaso', () => {
  const play = (answers: CardAnswer[]) => {
    let m = { box: 0, due_on: HOY }, day = HOY;
    return answers.map((a) => { m = answer(m, a, day); const wait = (Date.parse(m.due_on) - Date.parse(day)) / 864e5; day = m.due_on; return wait; });
  };
  it('si la sabe, se aleja: 1, 3, 7, 16, 35 y 70 días', () => {
    expect(play(['good', 'good', 'good', 'good', 'good', 'good', 'good'])).toEqual([1, 3, 7, 16, 35, 70, 70]);
  });
  it('si le cuesta vuelve mañana sin perder lo que llevaba; si no la sabe, hoy mismo y desde el principio', () => {
    expect(play(['good', 'good', 'hard', 'good'])).toEqual([1, 3, 1, 7]);
    expect(play(['good', 'good', 'again', 'good', 'good'])).toEqual([1, 3, 0, 1, 3]);
  });
  it('las que acaba de no saber van al final, y las del futuro no salen', () => {
    const c = (id: string, due_on: string, updated_at = '1') => ({ id, due_on, created_at: id, updated_at });
    const cards = [c('a', HOY, '9'), c('b', HOY), c('c', addDays(HOY, 1)), c('d', '2026-12-01'), c('e', HOY, '8')];
    expect(dueCards(cards, new Set(['a', 'e']), HOY).map((x) => x.id)).toEqual(['d', 'b', 'e', 'a']);
  });
  it('lee una tarjeta por línea con los separadores de siempre', () => {
    expect(parseCards('I changed my mind. = Cambié de opinión.\n\n  dog\tperro \nCapital de Francia | París\nwell-known - muy conocido\nsin separador\n= vacía')).toEqual({
      cards: [
        { front: 'I changed my mind.', back: 'Cambié de opinión.' }, { front: 'dog', back: 'perro' },
        { front: 'Capital de Francia', back: 'París' }, { front: 'well-known', back: 'muy conocido' },
      ],
      skipped: 2,
    });
    expect(parseCards('a = b = c').cards).toEqual([{ front: 'a', back: 'b = c' }]);
  });
});

describe('misiones del día', () => {
  const facts: DayFacts = {
    done: 0, pending: 5, lowEnergy: false, rested: false, missionDone: false, focusMinutes: 0, breathed: false, routines: 0,
    pathSteps: 0, reviewed: 0, cardsToday: 8, closed: false,
  };
  const all = new Set<ModuleId>(MODULES.map((m) => m.id));
  const days = Array.from({ length: 120 }, (_, i) => addDays(HOY, i));
  const NEEDS: Record<string, ModuleId> = { mission: 'mission', focus: 'timer', breathe: 'breathe', routine: 'routines', path: 'paths', review: 'review', closing: 'closing' };

  it('son tres distintas, cambian de un día a otro y todas salen alguna vez', () => {
    const seen = new Set<string>();
    for (const d of days) {
      const ids = questsOf(d, all, facts).map((q) => q.id);
      expect(new Set(ids).size).toBe(3);
      ids.forEach((id) => seen.add(id));
    }
    expect(seen.size).toBe(8);
  });
  it('ninguna pide un módulo apagado', () => {
    for (const off of Object.values(NEEDS)) {
      const active = new Set([...all].filter((m) => m !== off));
      for (const d of days) for (const q of questsOf(d, active, facts)) expect(NEEDS[q.id]).not.toBe(off);
    }
    expect(questsOf(HOY, new Set(['postcards']), facts).map((q) => q.id)).toEqual(['actions']);
  });
  it('piden lo posible: menos en un día bajo, nada en descanso y sin tarjetas no hay repaso', () => {
    expect(questsOf(HOY, new Set(), facts)[0]).toMatchObject({ goal: 2, have: 0 });
    expect(questsOf(HOY, new Set(), { ...facts, lowEnergy: true })[0]).toMatchObject({ goal: 1 });
    expect(questsOf(HOY, new Set(), { ...facts, pending: 1 })[0]).toMatchObject({ goal: 1 });
    expect(questsOf(HOY, all, { ...facts, rested: true })).toEqual([]);
    const cards = new Set<ModuleId>(['review']);
    expect(questsOf(HOY, cards, { ...facts, cardsToday: 0 }).map((q) => q.id)).not.toContain('review');
    expect(questsOf(HOY, cards, { ...facts, cardsToday: 2, reviewed: 2 })[1]).toMatchObject({ id: 'review', goal: 2, done: true });
  });
  it('cumplirlas no las cambia', () => {
    const before = questsOf(HOY, all, facts).map((q) => q.id);
    const after = questsOf(HOY, all, { ...facts, done: 5, pending: 0, missionDone: true, focusMinutes: 40.7, breathed: true, routines: 1, pathSteps: 1, reviewed: 9, closed: true });
    expect(after.map((q) => q.id)).toEqual(before);
    expect(questsDone(after)).toBe(true);
    expect(questsDone([])).toBe(false);
  });
  it('llegan primero las postales que faltan, y con el álbum completo la menos visitada', () => {
    const owned = new Map<PostcardId, number>();
    for (let i = 0; i < POSTCARDS.length; i++) {
      const p = postcardFor(addDays(HOY, i), owned);
      expect(owned.has(p)).toBe(false);
      owned.set(p, 1);
    }
    const again = postcardFor(addDays(HOY, 12), owned);
    owned.set(again, 2);
    expect(postcardFor(addDays(HOY, 13), owned)).not.toBe(again);
  });
});

describe('el jardín', () => {
  const step = (id: string) => ({ id, title: 'x', action: '', why: '' });
  const done = (path_id: string, step_id: string, local_date: string) => ({ path_id, step_id, local_date }) as PathStepDone;
  const paths = [{ id: 'b', name: 'B', steps: [step('1'), step('2')] }, { id: 'a', name: 'A', steps: [step('3')] }, { id: 'c', name: 'C', steps: [step('4'), step('5')] }, { id: null, name: 'D', steps: [step('6')] }];
  it('una flor por camino terminado, en el orden en que florecieron y con el día del último paso', () => {
    const all = [done('b', '2', '2027-01-03'), done('b', '1', '2027-01-09'), done('a', '3', '2027-01-02'), done('c', '4', '2027-01-04')];
    expect(flowersOf(paths, all, '2027-02-01').map((f) => [f.path.id, f.on, f.days])).toEqual([['a', '2027-01-02', 1], ['b', '2027-01-09', 2]]);
  });
});
