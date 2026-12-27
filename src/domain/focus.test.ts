import { describe, expect, it } from 'vitest';
import {
  addMonths, bloomOf, breathAt, canReopen, comeBack, elapsed, extend, FORGOTTEN, growth, leave, nextStep, pause, plants, plantSize,
  readRun, remaining, reopen, resume, sessionOf, settle, startRun, stop, type Run,
} from './index.ts';

const T0 = Date.parse('2026-12-25T15:00:00Z');
const s = (n: number) => T0 + n * 1000;
const min = (n: number) => s(n * 60);
const timer = (minutes = 25, more: { strict?: boolean } = {}) =>
  startRun({ id: 'a', kind: 'timer', title: 'Leer', local_date: '2026-12-25', steps: [{ title: 'Leer', seconds: minutes * 60, item_id: 'i' }], ...more }, T0);
const routine = () => startRun({
  id: 'r', kind: 'routine', title: 'Mañana', local_date: '2026-12-25',
  steps: [{ title: 'Agua', seconds: 60, item_id: null }, { title: 'Estirar', seconds: 180, item_id: 'e' }, { title: 'Leer', seconds: 600, item_id: null }],
}, T0);

describe('tiempo', () => {
  it('sale de la hora, no de un contador: da igual cuánto estuvo cerrada la app', () => {
    const run = timer();
    expect(remaining(run, T0)).toBe(25 * 60_000);
    expect(remaining(run, min(10))).toBe(15 * 60_000);
    expect(remaining(run, min(400))).toBe(0);
    expect(remaining(run, T0 - 5000)).toBe(25 * 60_000); // alguien atrasó el reloj
  });
  it('una pausa no cuenta, aunque sea larga', () => {
    let run = pause(timer(), min(5));
    expect(remaining(run, min(90))).toBe(20 * 60_000);
    run = resume(run, min(90));
    expect(remaining(run, min(100))).toBe(10 * 60_000);
    expect(elapsed(run, min(100))).toBe(15 * 60_000);
  });
  it('al cumplirse termina con la hora real, aunque se abra después', () => {
    const run = settle(timer(), min(200));
    expect(run.over_at).toBe(min(25));
    expect(sessionOf(run)).toMatchObject({ done_seconds: 1500, planned_seconds: 1500, item_id: 'i', ended_at: '2026-12-25T15:25:00.000Z', dried: false });
    expect(settle(run, min(900))).toBe(run); // cerrarla otra vez no cambia nada
  });
  it('terminar antes guarda lo hecho, y se puede seguir', () => {
    let run = stop(timer(), min(12));
    expect(sessionOf(run)).toMatchObject({ done_seconds: 720, planned_seconds: 1500 });
    expect(canReopen(run)).toBe(true);
    run = reopen(run, min(20));
    expect(remaining(run, min(20))).toBe(13 * 60_000);
    expect(canReopen(settle(run, min(40)))).toBe(false);
  });
  it('terminar en pausa no suma el tiempo de la pausa', () => {
    expect(sessionOf(stop(pause(timer(), min(4)), min(30)))).toMatchObject({ done_seconds: 240 });
  });
  it('menos de un minuto no se guarda', () => {
    expect(sessionOf(stop(timer(), s(59)))).toBeNull();
    expect(sessionOf(stop(timer(), s(60)))).not.toBeNull();
    expect(sessionOf(timer())).toBeNull(); // todavía corre
  });
  it('una pausa olvidada se cierra sola con lo que llevaba', () => {
    const run = pause(timer(), min(7));
    expect(settle(run, min(7) + FORGOTTEN).over_at).toBeNull();
    expect(sessionOf(settle(run, min(7) + FORGOTTEN + 1))).toMatchObject({ done_seconds: 420 });
  });
});

describe('modo estricto', () => {
  const away = (from: number, to: number, run = timer(25, { strict: true })) => comeBack(leave(run, s(from)), s(to));
  it('14 o 15 segundos fuera no la secan; 16 sí', () => {
    expect(away(100, 114).dried).toBe(false);
    expect(away(100, 115).dried).toBe(false);
    expect(away(100, 116).dried).toBe(true);
  });
  it('se seca la planta y el tiempo sigue: los minutos cuentan igual', () => {
    const run = away(60, 660);
    expect(remaining(run, s(660))).toBe(14 * 60_000);
    expect(sessionOf(settle(run, min(25)))).toMatchObject({ dried: true, done_seconds: 1500 });
  });
  it('dos salidas cortas no se suman', () => {
    expect(away(200, 210, away(100, 110)).dried).toBe(false);
  });
  it('salir justo antes del final no la seca, aunque se vuelva mucho después', () => {
    expect(away(1490, 9000).dried).toBe(false);
    expect(away(1480, 9000).dried).toBe(true);
  });
  it('si el tiempo se cumple mientras está afuera, la salida cuenta igual', () => {
    expect(settle(leave(timer(25, { strict: true }), min(10)), min(25))).toMatchObject({ dried: true, left_at: null, over_at: min(25) });
    expect(settle(leave(timer(25, { strict: true }), s(1490)), min(25)).dried).toBe(false);
  });
  it('sin modo estricto se puede salir, y con él no hay pausa', () => {
    expect(comeBack(leave(timer(), s(10)), s(900)).dried).toBe(false);
    expect(pause(timer(25, { strict: true }), s(10)).paused_at).toBeNull();
  });
  it('avisar dos veces la salida no reinicia el margen', () => {
    expect(comeBack(leave(leave(timer(25, { strict: true }), s(10)), s(24)), s(30)).dried).toBe(true);
  });
});

describe('rutina', () => {
  it('el paso espera a la persona y lo que se pasa del tiempo no cuenta', () => {
    let run = settle(routine(), min(9));
    expect(run.over_at).toBeNull();
    expect(remaining(run, min(9))).toBe(0);
    run = nextStep(run, min(9));
    expect([run.index, remaining(run, min(9)), elapsed(run, min(9))]).toEqual([1, 180_000, 60_000]);
  });
  it('un minuto más, antes o después de que se acabe', () => {
    expect(remaining(extend(routine(), s(20)), s(20))).toBe(100_000);
    const late = extend(routine(), min(9));
    expect(remaining(late, min(9))).toBe(60_000);
    expect(elapsed(late, min(10))).toBe(120_000);
    expect(remaining(extend(pause(routine(), s(20)), s(50)), s(99))).toBe(100_000);
  });
  it('después del último paso termina y guarda la suma', () => {
    let run = nextStep(routine(), s(30)); // el primero duró la mitad
    run = nextStep(run, s(30 + 180));
    run = nextStep(run, s(30 + 180 + 300));
    expect(run.over_at).toBe(s(510));
    expect(sessionOf(run)).toMatchObject({ kind: 'routine', title: 'Mañana', item_id: null, done_seconds: 510 });
  });
  it('olvidada, se cierra con lo que llevaba', () => {
    expect(sessionOf(settle(routine(), min(1) + FORGOTTEN + 1))).toMatchObject({ done_seconds: 60 });
  });
  it('la planta crece con toda la rutina, no con cada paso', () => {
    const run = nextStep(routine(), s(60));
    expect(growth(run, s(60))).toBeCloseTo(60 / 840);
    expect(growth(run, s(240))).toBeCloseTo(240 / 840);
  });
});

it('lo guardado en el teléfono se lee solo si está completo', () => {
  const run: Run = timer();
  expect(readRun(JSON.parse(JSON.stringify(run)))).toEqual(run);
  for (const bad of [null, 'x', {}, { ...run, steps: [] }, { ...run, ends_at: null }, { ...run, kind: 'otro' }, { ...run, index: 4 }]) expect(readRun(bad)).toBeNull();
});
it('respira seis veces por minuto y termina soltando el aire', () => {
  expect(breathAt(0)).toEqual({ phase: 'in', left: 4 });
  expect(breathAt(3999)).toEqual({ phase: 'in', left: 1 });
  expect(breathAt(4000)).toEqual({ phase: 'out', left: 6 });
  expect(breathAt(59_999)).toEqual({ phase: 'out', left: 1 });
  expect(breathAt(60_000)).toEqual({ phase: 'in', left: 4 });
});
it('la planta depende de los minutos hechos y su flor no cambia', () => {
  expect([60, 599, 600, 900, 1499, 1500, 3000, 5400].map(plantSize)).toEqual([0, 0, 1, 2, 2, 3, 4, 5]);
  expect(bloomOf('c0a6f7a2')).toBe(bloomOf('c0a6f7a2'));
  expect(new Set(Array.from({ length: 60 }, (_, i) => bloomOf(`id-${i}`))).size).toBe(5);
  const at = (started_at: string, kind: 'timer' | 'breathe' | 'routine') => ({ started_at, kind });
  expect(plants([at('2', 'timer'), at('1', 'breathe'), at('0', 'routine')]).map((p) => p.started_at)).toEqual(['0', '2']);
});
it('los meses pasan de año', () => {
  expect([addMonths('2026-12', 1), addMonths('2026-01', -1), addMonths('2026-06', -18)]).toEqual(['2027-01', '2025-12', '2024-12']);
});
