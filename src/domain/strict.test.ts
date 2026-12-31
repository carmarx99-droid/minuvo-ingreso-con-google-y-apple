import { describe, expect, it } from 'vitest';
import { closesIn, currentOf, dayNumber, dutiesOn, emergenciesOf, endOf, canWin, fullLogs, holdSchedule, isWon, keptShare, maySign, midnightAfter, nextEmergency, recordOf, releaseSchedule, roleOn, stageOf, strictDay, taskRule, trialUsed, verdictOf, wonTerms, type Commitment, type Habit, type Item, type ItemLog, type Task } from './index.ts';

const Z = 'America/Bogota';
const synced = { user_id: 'u', created_at: '2027-01-01T12:00:00.000Z', updated_at: '2027-01-01T12:00:00.000Z', deleted_at: null, rev: 0 };
const base = { ...synced, system_id: null, micro_action: 'x', micro_seconds: 120, energy_level: 'medium' as const, target_value: null, unit: null, position: 1, paused_at: null, identity: null };
const pact = (over: Partial<Commitment> = {}): Commitment => ({ ...synced, id: 'c', starts_on: '2027-01-04', days: 30, time_zone: Z, habits: [], quit_asked_at: null, closed_at: null, ...over }); // un lunes
const habit = (id: string, weekdays: number[] | null = [0, 1, 2, 3, 4, 5, 6], over: Partial<Habit> = {}): Habit => ({ ...base, id, title: id, kind: 'habit', weekdays, due_on: null, history: [{ from: '2026-12-01', weekdays, paused: false }], ...over });
const task = (id: string, due_on: string | null, over: Partial<Task> = {}): Task => ({ ...base, id, title: id, kind: 'task', weekdays: null, due_on, ...over });
const log = (item_id: string, local_date: string, level: 'full' | 'micro' = 'full'): ItemLog => ({ ...synced, id: `${item_id}${local_date}`, item_id, local_date, level, value: null });
const duties = (items: Item[], logs: ItemLog[], day: string) => dutiesOn(pact(), items, fullLogs(logs), day);
const at = (local: string) => new Date(`${local}-05:00`).toISOString();

describe('en qué va el reto', () => {
  it('empieza a las 12:00 a. m. del día siguiente y termina solo', () => {
    expect(stageOf(pact(), at('2027-01-03T23:59:00'), '2027-01-03')).toBe('waiting');
    expect(stageOf(pact(), at('2027-01-04T00:00:00'), '2027-01-04')).toBe('active');
    expect(stageOf(pact(), at('2027-02-02T23:59:00'), '2027-02-02')).toBe('active');
    expect(stageOf(pact(), at('2027-02-03T00:00:00'), '2027-02-03')).toBe('done');
    expect([dayNumber(pact(), '2027-01-04'), dayNumber(pact(), '2027-02-02')]).toEqual([1, 30]);
  });
  it('salir tarda 24 horas exactas, y si el reto acaba antes, cuenta como completo', () => {
    const c = pact({ quit_asked_at: at('2027-01-10T15:00:00') });
    expect(stageOf(c, at('2027-01-11T14:59:59'), '2027-01-11')).toBe('active');
    expect(stageOf(c, at('2027-01-11T15:00:00'), '2027-01-11')).toBe('quit');
    expect(stageOf(c, at('2027-05-01T00:00:00'), '2027-05-01')).toBe('quit');
    const last = pact({ quit_asked_at: at('2027-02-02T10:00:00') });
    expect(stageOf(last, at('2027-02-02T20:00:00'), '2027-02-02')).toBe('active');
    expect(stageOf(last, at('2027-02-03T11:00:00'), '2027-02-03')).toBe('done');
  });
  it('manda el que corre; uno ya visto o cancelado no cuenta', () => {
    const now = at('2027-01-05T10:00:00');
    expect(currentOf([pact()], now, '2027-01-05')?.stage).toBe('active');
    expect(currentOf([pact({ deleted_at: now })], now, '2027-01-05')).toBeNull();
    expect(currentOf([pact({ closed_at: now })], now, '2027-01-05')).toBeNull();
    expect(currentOf([pact({ id: 'viejo', starts_on: '2026-10-01' }), pact()], now, '2027-01-05')?.pact.id).toBe('c');
  });
});

describe('día de emergencia', () => {
  const short = (day: string) => log('a', day, 'micro');
  it('sin usarlo está siempre a mano; usado, vuelve a los 14 días', () => {
    expect(nextEmergency(pact(), [], '2027-01-04')).toBe('2027-01-04');
    expect(nextEmergency(pact(), [short('2027-01-05')], '2027-01-05')).toBe('2027-01-05'); // todavía es ese día
    expect(nextEmergency(pact(), [short('2027-01-05')], '2027-01-18')).toBe('2027-01-19');
    expect(nextEmergency(pact(), [short('2027-01-05')], '2027-01-19')).toBe('2027-01-19');
  });
  it('la versión corta cuenta ese día y ningún otro', () => {
    const logs = [short('2027-01-05'), short('2027-01-06'), log('a', '2027-01-04')];
    expect(emergenciesOf(pact(), logs)).toEqual(['2027-01-05']);
    const { days } = recordOf(pact(), 'active', [habit('a')], logs, '2027-01-07');
    expect(days.map((d) => [d.verdict, d.emergency])).toEqual([['kept', false], ['kept', true], ['failed', false]]);
  });
  it('una marca corta de antes del reto no lo gasta', () => {
    expect(nextEmergency(pact(), [short('2027-01-03')], '2027-01-04')).toBe('2027-01-04');
  });
});

describe('quién puede firmar', () => {
  /** El de la prueba es un uuid v5; el de un reto con Plus, un v4. */
  const TRIAL = '11111111-1111-5111-8111-111111111111', PLUS = '11111111-1111-4111-8111-111111111111';
  it('con Plus, los cuatro plazos; sin Plus, solo la prueba de 7', () => {
    expect([7, 30, 60, 90].map((d) => maySign(d, true, []))).toEqual([true, true, true, true]);
    expect([7, 30, 60, 90].map((d) => maySign(d, false, []))).toEqual([true, false, false, false]);
    expect(maySign(45, true, [])).toBe(false);
  });
  it('con Plus, 7 días las veces que quiera, y eso no gasta la prueba', () => {
    const week = pact({ id: PLUS, days: 7, closed_at: at('2027-01-12T10:00:00') });
    expect(maySign(7, true, [week, pact({ id: TRIAL, days: 7 })])).toBe(true);
    expect([trialUsed([week]), maySign(7, false, [week])]).toEqual([false, true]);
  });
  it('la prueba se gasta al empezar, también si la abandonó; cancelarla antes no la gasta', () => {
    const used = pact({ id: TRIAL, days: 7, quit_asked_at: at('2027-01-05T10:00:00'), closed_at: at('2027-01-07T10:00:00') });
    expect([trialUsed([used]), maySign(7, false, [used])]).toEqual([true, false]);
    const cancelled = pact({ id: TRIAL, days: 7, deleted_at: at('2027-01-03T20:00:00') });
    expect(maySign(7, false, [cancelled])).toBe(true);
  });
});

describe('premios', () => {
  const until = (n: number, day = '2027-01-04') => Array.from({ length: n }, (_, i) => log('a', new Date(Date.parse(day) + i * 864e5).toISOString().slice(0, 10)));
  const now = at('2027-05-01T10:00:00'), today = '2027-05-01';
  const won = (c: Commitment, kept: number) => wonTerms([c], [habit('a')], until(kept), now, today);
  it('se gana al llegar al final con el 85 % de los días o más', () => {
    // El mínimo exacto de cada reto y uno menos.
    for (const [days, min] of [[7, 6], [30, 26], [60, 51], [90, 77]] as const) {
      expect(won(pact({ days }), min), `${min} de ${days}`).toEqual([days]);
      expect(won(pact({ days }), min - 1), `${min - 1} de ${days}`).toEqual([]);
    }
    expect([isWon('done', { kept: 17, failed: 3 }), isWon('done', { kept: 84, failed: 16 })]).toEqual([true, false]);
    expect(isWon('done', { kept: 0, failed: 0 })).toBe(false);
  });
  it('lo que se muestra no redondea a favor, y los días libres no cuentan', () => {
    expect([keptShare({ kept: 25, failed: 5 }), keptShare({ kept: 849, failed: 151 }), keptShare({ kept: 0, failed: 0 })]).toEqual([83, 84, 0]);
    const mondays = wonTerms([pact()], [habit('a', [1])], [0, 7, 14, 21, 28].map((n) => log('a', new Date(Date.parse('2027-01-04') + n * 864e5).toISOString().slice(0, 10))), now, today);
    expect(mondays).toEqual([30]);
  });
  it('en pleno reto avisa solo cuando ya no alcanza', () => {
    const tally = (kept: number, failed: number) => ({ days: Array.from({ length: kept + failed }, () => null as never), kept, failed });
    expect([canWin(pact(), tally(0, 4)), canWin(pact(), tally(0, 5)), canWin(pact(), tally(20, 4)), canWin(pact(), tally(0, 0))]).toEqual([true, false, true, true]);
  });
  it('en curso, abandonado o cancelado no da nada; ya visto, sigue dando', () => {
    expect(wonTerms([pact()], [habit('a')], until(20), at('2027-01-25T10:00:00'), '2027-01-25')).toEqual([]);
    expect(won(pact({ quit_asked_at: at('2027-01-31T10:00:00') }), 27)).toEqual([]);
    expect(won(pact({ deleted_at: at('2027-01-03T10:00:00') }), 30)).toEqual([]);
    expect(won(pact({ closed_at: at('2027-02-04T10:00:00') }), 30)).toEqual([30]);
  });
});

describe('cómo se juzga un día', () => {
  it('todo es cumplido, algo menos es fallado, nada programado es sin compromiso', () => {
    const items = [habit('a'), habit('b'), task('t', '2027-01-05')];
    expect(verdictOf(duties(items, [log('a', '2027-01-05'), log('b', '2027-01-05'), log('t', '2027-01-05')], '2027-01-05'))).toBe('kept');
    expect(verdictOf(duties(items, [log('a', '2027-01-05'), log('b', '2027-01-05')], '2027-01-05'))).toBe('failed');
    expect(verdictOf(duties([habit('a', [1])], [], '2027-01-05'))).toBe('free');
  });
  it('la versión de dos minutos no cuenta, y lo «cuando quieras» o sin fecha tampoco', () => {
    expect(duties([habit('a')], [log('a', '2027-01-05', 'micro')], '2027-01-05')).toMatchObject([{ done: false }]);
    expect(duties([habit('a', null), task('t', null)], [], '2027-01-05')).toEqual([]);
  });
  it('hecha antes cuenta; hecha tarde queda anotada y el día sigue fallado', () => {
    expect(duties([task('t', '2027-01-08')], [log('t', '2027-01-06')], '2027-01-08')).toMatchObject([{ done: true, late: null }]);
    const late = duties([task('t', '2027-01-08')], [log('t', '2027-01-09')], '2027-01-08');
    expect([late[0]!.late, verdictOf(late)]).toEqual(['2027-01-09', 'failed']);
  });
  it('borrar algo de hoy no lo saca del día; borrarlo antes o al instante, sí', () => {
    const gone = (deleted_at: string, created_at = synced.created_at) => duties([task('t', '2027-01-08', { deleted_at, created_at })], [], '2027-01-08').length;
    expect(gone(at('2027-01-08T09:00:00'))).toBe(1);
    expect(gone(at('2027-01-07T23:59:00'))).toBe(0);
    expect(gone(at('2027-01-08T09:00:10'), at('2027-01-08T09:00:00'))).toBe(0);
  });
  it('el registro cuenta solo días cerrados, y 100 % es solo si fue todo', () => {
    const c = pact({ days: 7 });
    const logs = [log('a', '2027-01-04'), log('b', '2027-01-04'), log('a', '2027-01-05')];
    const r = recordOf(c, 'active', [habit('a', [1, 2]), habit('b', [1, 2])], logs, '2027-01-07');
    expect(r.days.map((d) => d.verdict)).toEqual(['kept', 'failed', 'free']);
    expect(r).toMatchObject({ kept: 1, failed: 1, free: 1, share: 75 });
    expect(recordOf(c, 'done', [habit('a', [1])], [], '2027-03-01').days).toHaveLength(7);
    const many = Array.from({ length: 300 }, (_, i) => habit(`h${i}`, [1]));
    expect(recordOf(c, 'done', many, many.slice(1).map((h) => log(h.id, '2027-01-04')), '2027-03-01').share).toBe(99);
    const quit = pact({ quit_asked_at: at('2027-01-14T15:00:00') });
    expect(recordOf(quit, 'quit', [habit('a')], [], '2027-03-01').days.at(-1)!.day).toBe('2027-01-14');
  });
});

describe('el reloj', () => {
  it('sin viaje, el día es el del calendario', () => {
    expect(strictDay(null, at('2027-01-05T00:00:00'), Z)).toBe('2027-01-05');
    expect(strictDay({ day: '2027-01-04', zone: Z }, at('2027-01-04T23:59:59'), Z)).toBe('2027-01-04');
    expect(strictDay({ day: '2027-01-04', zone: Z }, at('2027-01-05T00:00:00'), Z)).toBe('2027-01-05');
  });
  it('al viajar cierra en la última medianoche', () => {
    const held = { day: '2027-01-04', zone: Z };
    // Hacia el este: en Madrid ya es martes, pero en Bogotá sigue siendo lunes.
    expect(strictDay(held, '2027-01-05T00:30:00.000Z', 'Europe/Madrid')).toBe('2027-01-04');
    expect(strictDay(held, '2027-01-05T05:00:00.000Z', 'Europe/Madrid')).toBe('2027-01-05');
    // Hacia el oeste: en Los Ángeles el lunes dura tres horas más.
    expect(strictDay(held, '2027-01-05T06:00:00.000Z', 'America/Los_Angeles')).toBe('2027-01-04');
    expect(strictDay(held, '2027-01-05T08:00:00.000Z', 'America/Los_Angeles')).toBe('2027-01-05');
  });
  it('atrasar el reloj o volver al oeste no reabre un día; una fecha absurda se ignora', () => {
    expect(strictDay({ day: '2027-01-05', zone: Z }, at('2027-01-04T20:00:00'), Z)).toBe('2027-01-05');
    expect(strictDay({ day: '2028-01-05', zone: Z }, at('2027-01-04T20:00:00'), Z)).toBe('2027-01-04');
  });
  it('la medianoche es la de cada zona, también con cambio de hora', () => {
    expect(midnightAfter('2027-01-04', Z)).toBe('2027-01-05T05:00:00.000Z');
    expect(midnightAfter('2027-03-13', 'America/New_York')).toBe('2027-03-14T05:00:00.000Z');
    expect(midnightAfter('2027-03-14', 'America/New_York')).toBe('2027-03-15T04:00:00.000Z');
    expect(closesIn('2027-01-04', [Z, 'America/Los_Angeles'], at('2027-01-04T20:20:00'))).toBe((6 * 60 + 40) * 60_000);
  });
});

describe('el horario durante el reto', () => {
  const c = pact();
  it('los descansos de la firma rigen durante el reto y después vuelve el de siempre', () => {
    const h = holdSchedule(habit('a'), [3, 1], c.starts_on, endOf(c));
    expect(['2027-01-03', '2027-01-04', '2027-01-05', '2027-02-02', '2027-02-03'].map((d) => roleOn(h, d))).toEqual(['planned', 'planned', 'off', 'off', 'planned']);
  });
  it('lo que no entra descansa y vuelve solo; lo que no cambia no se toca', () => {
    const out = holdSchedule(habit('a', null), null, c.starts_on, endOf(c));
    expect(['2027-01-03', '2027-01-10', '2027-02-03'].map((d) => roleOn(out, d))).toEqual(['free', 'off', 'free']);
    const same = habit('b');
    expect(holdSchedule(same, [0, 1, 2, 3, 4, 5, 6], c.starts_on, endOf(c))).toBe(same);
  });
  it('cancelar lo deja como estaba, y salir antes adelanta el regreso', () => {
    const first = habit('a');
    const held = holdSchedule(first, [1], c.starts_on, endOf(c));
    expect(releaseSchedule(held, endOf(c), c.starts_on)).toEqual(first);
    const early = releaseSchedule(held, endOf(c), '2027-01-13');
    expect(['2027-01-12', '2027-01-13'].map((d) => roleOn(early, d))).toEqual(['off', 'planned']);
  });
});

it('una tarea se mueve hasta el día anterior; cuando llega su día, ya no', () => {
  const c = pact();
  const rule = (t: Task, change: Parameters<typeof taskRule>[1]) => taskRule(t, change, c, '2027-01-08');
  expect(rule(task('t', '2027-01-09'), { due_on: '2027-01-12' })).toBeNull();
  expect(rule(task('t', '2027-01-08'), { due_on: '2027-01-09' })).toBe('arrived');
  expect(rule(task('t', '2027-01-08'), { title: 'otra' })).toBe('arrived');
  expect(rule(task('t', '2027-01-08'), { title: 't', due_on: '2027-01-08' })).toBeNull();
  expect(rule(task('t', null), { due_on: '2027-01-07' })).toBe('past');
  expect(rule(task('t', '2026-12-20'), { due_on: '2027-01-08' })).toBeNull(); // anterior al reto
});
