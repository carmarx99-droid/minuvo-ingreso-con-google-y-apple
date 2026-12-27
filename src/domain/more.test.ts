import { describe, expect, it } from 'vitest';
import {
  addDays, agendaOf, datesOn, goalSize, goalView, isReviewDay, lastPromise, monthGrid, nextOn, occursOn, readQuestions, readReviewDay, reviewWeek, sortGoals, upcoming, weekdayOf, weekOf, weekPlan,
  type DateMark, type DayState, type Goal, type Habit, type Item, type ItemLog, type Task,
} from './index.ts';

const T = '2026-12-25T18:00:00Z';
const base = { user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0 };
const item = {
  ...base, system_id: null, micro_action: 'Lo mínimo', micro_seconds: 120, energy_level: 'medium' as const, target_value: null, unit: null, position: 0, paused_at: null, identity: null,
};
const habit = (id: string, weekdays: number[] | null, over: Partial<Habit> = {}): Habit => ({
  ...item, id, title: id, kind: 'habit', weekdays, due_on: null, history: [{ from: '2026-01-01', weekdays, paused: false }], ...over,
});
const task = (id: string, due_on: string | null = null, over: Partial<Task> = {}): Task => ({ ...item, id, title: id, kind: 'task', weekdays: null, due_on, identity: null, ...over });
const log = (item_id: string, local_date: string): ItemLog => ({ ...base, id: item_id + local_date, item_id, local_date, level: 'micro', value: null });
const fecha = (title: string, on_date: string, over: Partial<DateMark> = {}): DateMark => ({ ...base, id: title, title, on_date, at_time: null, yearly: false, ...over });
const HOY = '2026-12-25'; // viernes

describe('el mes', () => {
  it('son semanas completas de lunes a domingo, con todos sus días', () => {
    for (const [mes, dias] of [['2026-12', 31], ['2027-02', 28], ['2028-02', 29], ['2026-11', 30]] as const) {
      const celdas = monthGrid(mes);
      expect(celdas.length % 7).toBe(0);
      const llenas = celdas.filter((c) => c !== null);
      expect(llenas).toHaveLength(dias);
      celdas.forEach((c, i) => { if (c) expect((weekdayOf(c) + 6) % 7).toBe(i % 7); });
      expect(celdas.slice(0, 7).some(Boolean) && celdas.slice(-7).some(Boolean)).toBe(true);
    }
    expect(monthGrid('2027-02')).toHaveLength(28); // empieza en lunes y termina en domingo
  });
});

describe('fechas importantes', () => {
  it('una sola vez, o cada año desde que se puso', () => {
    expect(occursOn(fecha('Viaje', '2027-03-10'), '2028-03-10')).toBe(false);
    const cumple = fecha('Cumpleaños', '1990-03-10', { yearly: true });
    expect(occursOn(cumple, '2027-03-10')).toBe(true);
    expect(occursOn(cumple, '1989-03-10')).toBe(false);
    expect(nextOn(cumple, HOY)).toBe('2027-03-10');
    expect(nextOn(cumple, '2027-03-10')).toBe('2027-03-10');
    expect(nextOn(cumple, '2027-03-11')).toBe('2028-03-10');
    expect(nextOn(fecha('Viaje', '2026-12-24'), HOY)).toBeNull();
  });
  it('un 29 de febrero cae el 28 cuando no hay 29', () => {
    const bisiesto = fecha('Aniversario', '2024-02-29', { yearly: true });
    expect(nextOn(bisiesto, HOY)).toBe('2027-02-28');
    expect(occursOn(bisiesto, '2027-02-28')).toBe(true);
    expect(occursOn(bisiesto, '2028-02-28')).toBe(false);
    expect(occursOn(bisiesto, '2028-02-29')).toBe(true);
  });
  it('lo que viene, por cercanía y por hora', () => {
    const marcas = [fecha('Lejos', '2027-06-01'), fecha('Tarde', HOY, { at_time: '18:00' }), fecha('Pasó', '2026-01-01'), fecha('Temprano', HOY, { at_time: '08:00' }), fecha('Todo el día', HOY), fecha('Año nuevo', '2020-01-01', { yearly: true })];
    expect(upcoming(marcas, HOY).map((u) => [u.mark.title, u.left])).toEqual([['Todo el día', 0], ['Temprano', 0], ['Tarde', 0], ['Año nuevo', 7], ['Lejos', 158]]);
    expect(datesOn(marcas, HOY).map((m) => m.title)).toEqual(['Todo el día', 'Temprano', 'Tarde']);
  });
});

describe('la agenda de un día', () => {
  const dia = (local_date: string, mission_id: string | null): DayState => ({
    ...base, id: local_date, local_date, energy: null, mood: null, rested: false, mission_id, closing_energy: null, good_things: [], closed_at: null,
  });
  const p = {
    allItems: [habit('leer', [1, 2, 3, 4, 5]), habit('libre', null), habit('viejo', [5], { deleted_at: T }), task('misión'), task('pagar', HOY), task('suelta'), task('hecha', '2026-12-20')],
    logs: [log('leer', HOY), log('viejo', '2026-12-18'), log('hecha', '2026-12-21')],
    days: [dia(HOY, 'misión')], dates: [fecha('Examen', HOY)],
  };
  const titulos = (day: string) => {
    const a = agendaOf(p, day, HOY);
    return { fechas: a.dates.map((d) => d.title), mision: a.mission?.item.id ?? null, tareas: a.tasks.map((t) => `${t.item.id}${t.done ? ' ✓' : ''}`), habitos: a.habits.map((h) => `${h.item.id}${h.done ? ' ✓' : ''}`) };
  };
  it('reúne fechas, misión, tareas con esa fecha y hábitos, sin repetir la misión', () => {
    expect(titulos(HOY)).toEqual({ fechas: ['Examen'], mision: 'misión', tareas: ['pagar'], habitos: ['leer ✓', 'libre'] });
  });
  it('una tarea terminada queda en el día en que se hizo; un hábito quitado, en los suyos', () => {
    expect(titulos('2026-12-21').tareas).toEqual(['hecha ✓']);
    expect(titulos('2026-12-20').tareas).toEqual([]);
    expect(titulos('2026-12-18').habitos).toEqual(['leer', 'libre', 'viejo ✓']);
  });
  it('hacia adelante solo muestra lo que toca', () => {
    expect(titulos('2026-12-28')).toEqual({ fechas: [], mision: null, tareas: [], habitos: ['leer'] });
    expect(titulos('2026-12-27').habitos).toEqual([]); // domingo
  });
});

describe('la semana', () => {
  const p = {
    allItems: [habit('leer', [0, 1, 2, 3, 4, 5, 6]), task('quedó', '2026-12-22'), task('hoy', HOY), task('domingo', '2026-12-27'), task('sin día'), task('hecha', '2026-12-23'), task('otra semana', '2026-12-30'), task('quitada', HOY, { deleted_at: T })],
    logs: [log('leer', '2026-12-21'), log('leer', HOY), log('hecha', '2026-12-24')], days: [], dates: [fecha('Examen', '2026-12-26', { at_time: '09:00' })],
  };
  const ids = (list: Item[]) => list.map((i) => i.id);
  it('va de lunes a domingo, también cuando se pide un domingo', () => {
    expect([weekOf(HOY)[0], weekOf('2026-12-27')[0], weekOf('2026-12-28')[0], weekOf(HOY)[6]]).toEqual(['2026-12-21', '2026-12-21', '2026-12-28', '2026-12-27']);
  });
  it('lo que quedó de antes aparece hoy una sola vez, y lo hecho en su día', () => {
    const { days, loose, done, left } = weekPlan(p, HOY, HOY);
    expect(days.map((d) => ids(d.tasks))).toEqual([[], [], [], [], ['quedó', 'hoy'], [], ['domingo']]);
    expect(days.map((d) => ids(d.done))).toEqual([[], [], [], ['hecha'], [], [], []]);
    expect(days[5]!.dates.map((d) => d.title)).toEqual(['Examen']);
    expect(days[4]!.habits).toEqual({ done: 1, all: 1 });
    expect([ids(loose), done, left]).toEqual([['sin día'], 3, 3]);
  });
  it('otra semana trae solo lo suyo', () => {
    const { days, left } = weekPlan(p, '2027-01-01', HOY);
    expect([days.flatMap((d) => ids(d.tasks)), left]).toEqual([['otra semana'], 1]);
  });
});

describe('metas', () => {
  const meta = (over: Partial<Goal> = {}): Goal => ({
    ...base, id: 'm', name: 'Meta', why: '', target: null, unit: '', amount: 0, habit_id: null, counts_from: null, steps: [], due_on: null, achieved_on: null, position: 1, ...over,
  });
  const paso = (id: string, done_on: string | null = null) => ({ id, title: id, done_on });
  const veces = [log('leer', '2026-12-01'), log('leer', '2026-12-10'), log('leer', HOY), log('otro', HOY)];

  it('suma lo escrito a mano y las veces que hizo el hábito, desde el día elegido', () => {
    expect(goalView(meta({ target: 10, amount: 2, habit_id: 'leer' }), veces, HOY)).toMatchObject({ value: 5, ratio: 0.5, left: 5 });
    expect(goalView(meta({ target: 10, amount: 2, habit_id: 'leer', counts_from: '2026-12-10' }), veces, HOY).value).toBe(4);
    expect(goalView(meta({ target: 10, amount: -5 }), veces, HOY).value).toBe(0);
    expect(goalView(meta({ target: 1, amount: 0.1 + 0.2 }), [], HOY).value).toBe(0.3);
  });
  it('sin número avanza por pasos; con número, los pasos acompañan', () => {
    const steps = [paso('a', HOY), paso('b'), paso('c')];
    expect(goalView(meta({ steps }), [], HOY)).toMatchObject({ value: null, ratio: 1 / 3, stepsDone: 1, next: { id: 'b' } });
    expect(goalView(meta({ steps, target: 4, amount: 1 }), [], HOY).ratio).toBe(0.25);
    expect(goalView(meta(), [], HOY).ratio).toBeNull();
  });
  it('llegar no la marca sola: avisa y espera a la persona', () => {
    expect(goalView(meta({ target: 3, amount: 4 }), [], HOY)).toMatchObject({ ratio: 1, ready: true, left: 0 });
    expect(goalView(meta({ target: 3, amount: 1, achieved_on: HOY }), [], HOY)).toMatchObject({ ratio: 1, ready: false });
  });
  it('dice cuánto por semana solo si hay fecha con margen y algo por hacer', () => {
    const en = (dias: number, over: Partial<Goal> = {}) => goalView(meta({ target: 12, amount: 2, due_on: addDays(HOY, dias), ...over }), [], HOY);
    expect(en(70)).toMatchObject({ daysLeft: 70, perWeek: 1 });
    expect(en(21).perWeek).toBe(4); // 10 en tres semanas
    expect(en(3).perWeek).toBeNull();
    expect(en(-5)).toMatchObject({ daysLeft: -5, perWeek: null });
    expect(en(70, { amount: 12 }).perWeek).toBeNull();
  });
  it('la planta florece solo al llegar', () => {
    expect([null, 0, 0.1, 0.2, 0.5, 0.79, 0.99, 1].map(goalSize)).toEqual([0, 0, 0, 1, 2, 3, 4, 5]);
  });
  it('las logradas van al final, desde la más reciente', () => {
    const { open, achieved } = sortGoals([meta({ id: 'a', position: 2 }), meta({ id: 'b', achieved_on: '2026-01-01' }), meta({ id: 'c', achieved_on: HOY }), meta({ id: 'd', position: 1 })]);
    expect([open.map((g) => g.id), achieved.map((g) => g.id)]).toEqual([['d', 'a'], ['c', 'b']]);
  });
});

describe('revisión semanal', () => {
  it('toca la última semana en que ya llegó el día elegido', () => {
    expect(reviewWeek('2026-12-27', 0)).toBe('2026-12-21'); // domingo
    expect(reviewWeek('2026-12-28', 0)).toBe('2026-12-21'); // lunes: todavía se puede hacer
    expect(reviewWeek('2026-12-26', 0)).toBe('2026-12-14'); // sábado: la de esta semana es mañana
    expect(reviewWeek(HOY, 5)).toBe('2026-12-21'); // quien la hace los viernes
    expect(reviewWeek('2026-12-28', 1)).toBe('2026-12-28'); // los lunes
    expect([isReviewDay('2026-12-27', 0), isReviewDay(HOY, 0), isReviewDay(HOY, 5)]).toEqual([true, false, true]);
  });
  it('trae lo que se propuso la vez anterior, si escribió algo', () => {
    const r = (week: string, text: string) => ({ week, answers: [{ id: 'good', question: 'a', text: 'x' }, { id: 'next', question: '¿Qué cambias?', text }] });
    expect(lastPromise([r('2026-12-07', 'Dormir antes'), r('2026-12-14', 'Caminar')], '2026-12-21')).toEqual({ week: '2026-12-14', question: '¿Qué cambias?', text: 'Caminar' });
    expect(lastPromise([r('2026-12-07', 'Dormir antes'), r('2026-12-14', ' ')], '2026-12-21')).toBeNull();
    expect(lastPromise([r('2026-12-21', 'Esta')], '2026-12-21')).toBeNull();
  });
  it('unas preguntas dañadas vuelven a las de siempre', () => {
    expect(readQuestions(undefined)).toBeNull();
    expect(readQuestions([{ id: 'a' }, 3, { id: 'b', text: ' ' }])).toBeNull();
    expect(readQuestions([{ id: 'a', text: '¿Qué?', extra: 1 }, null])).toEqual([{ id: 'a', text: '¿Qué?' }]);
    expect([readReviewDay(9), readReviewDay('1'), readReviewDay(3)]).toEqual([0, 0, 3]);
  });
});
