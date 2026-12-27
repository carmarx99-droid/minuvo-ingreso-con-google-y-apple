import { describe, expect, it } from 'vitest';
import {
  canReopen, carryOn, comeBack, elapsed, finish, giveUp, isArmed, leave, lift, partWell, putDown, readRun, remaining, reopen, sameWords, sessionOf, settle, startRun, stop, waitLeft, type RunInput,
} from './index.ts';

const T0 = Date.parse('2026-12-25T15:00:00Z');
const s = (n: number) => T0 + n * 1000;
const min = (n: number) => s(n * 60);
const start = (box: RunInput['box'], kind: RunInput['kind'] = 'timer') =>
  startRun({ id: 'a', kind, title: null, local_date: '2026-12-25', steps: [{ title: '', seconds: 25 * 60, item_id: null }], box: box ?? null }, T0);

/** Lo levantó a los cuatro minutos. */
const up = (wait?: number) => lift(putDown(startRun({ id: 'a', kind: 'timer', title: null, local_date: '2026-12-25', steps: [{ title: '', seconds: 25 * 60, item_id: null }], box: 'armed', ...(wait ? { wait } : {}) }, T0), T0), min(4));

describe('modo «Boca abajo»', () => {
  it('no cuenta hasta que queda boca abajo, y la sesión empieza ahí', () => {
    const waiting = start('armed');
    expect([isArmed(waiting), waiting.strict, remaining(waiting, min(3))]).toEqual([true, true, 25 * 60_000]);
    const run = putDown(waiting, min(3));
    expect(run).toMatchObject({ box: 'down', started_at: min(3), paused_at: null });
    expect(elapsed(run, min(5))).toBe(2 * 60_000);
  });
  it('salir mientras espera no seca nada: todavía no empieza', () => {
    expect(leave(start('armed'), s(5)).left_at).toBeNull();
  });
  it('levantarlo avisa, y el tiempo espera a que vuelva', () => {
    const run = up();
    expect(run).toMatchObject({ box: 'up', paused_at: min(4) });
    expect(remaining(run, min(9))).toBe(21 * 60_000);
    expect(remaining(putDown(run, min(9)), min(10))).toBe(20 * 60_000);
  });
  it('volver nunca cuesta: ni seca la planta ni hace esperar de nuevo a medias', () => {
    const back = [carryOn(up(), min(9)), putDown(up(), min(9)), carryOn(finish(up(), min(5)), min(8))];
    expect(back.map((r) => [r.box, r.dried, r.paused_at, r.waited, r.quit_at])).toEqual([['held', false, null, 0, null], ['down', false, null, 0, null], ['held', false, null, 0, null]]);
  });
  it('después de «Volver al enfoque» no vuelve a avisar hasta que lo volteen otra vez', () => {
    const held = carryOn(lift(putDown(start('armed'), T0), min(4)), min(4) + 5000);
    expect(lift(held, min(5))).toBe(held);
    expect(lift(putDown(held, min(6)), min(7)).box).toBe('up');
  });
  it('al terminar ya no avisa, aunque lo levanten', () => {
    const run = putDown(start('armed'), T0);
    expect(lift(run, min(25))).toBe(run);
    const over = settle(run, min(26));
    expect(over).toMatchObject({ over_at: min(25), dried: false });
    expect([lift(over, min(26)), putDown(over, min(26)), carryOn(over, min(26))]).toEqual([over, over, over]);
    expect(sessionOf(over)).toMatchObject({ strict: true, dried: false, done_seconds: 25 * 60 });
  });
  it('sin sensor también se detiene al salir de la app, y pregunta al volver', () => {
    const run = carryOn(start('armed'), s(2));
    expect(run).toMatchObject({ box: 'held', strict: true, started_at: s(2) });
    const out = leave(run, min(3));
    expect(out).toMatchObject({ box: 'up', paused_at: min(3), dried: false });
    expect(settle(comeBack(out, min(9)), min(9))).toBe(out);
  });
  it('si el teléfono apaga la pantalla estando boca abajo, sigue y no pasa nada', () => {
    const run = putDown(start('armed'), T0);
    expect(leave(run, min(3))).toBe(run);
    expect(settle(run, min(40))).toMatchObject({ over_at: min(25), dried: false, gave_up: false });
    expect(lift(run, min(9))).toMatchObject({ box: 'up', dried: false });
  });
  it('un modo estricto corriente vuelve sin preguntas', () => {
    const run = startRun({ id: 'a', kind: 'timer', title: null, local_date: '2026-12-25', steps: [{ title: '', seconds: 600, item_id: null }], strict: true }, T0);
    expect(leave(run, min(1))).toMatchObject({ left_at: min(1), paused_at: null });
    expect(comeBack(leave(run, min(1)), min(2))).toMatchObject({ box: null, dried: true });
  });
  it('seguir una sesión que se terminó antes no la deja en rojo', () => {
    const over = stop(lift(putDown(start('armed'), T0), min(4)), min(4) + 3000);
    expect(reopen(over, min(5))).toMatchObject({ box: 'held', over_at: null });
  });
  it('solo existe en el temporizador, y tolera una sesión guardada por otra versión', () => {
    expect(start('armed', 'breathe')).toMatchObject({ box: null, paused_at: null, strict: false });
    const { box: _, ...old } = start(null);
    expect(readRun(old)?.box).toBeNull();
    expect(readRun({ ...old, box: 'raro' })?.box).toBeNull();
    expect(readRun({ ...old, box: 'up', left_at: min(1) })?.box).toBe('held'); // la 1.0.0 dejaba correr el tiempo
    expect(readRun({ ...old, wait: 7, waited: 'x' })).toMatchObject({ wait: 5 * 60_000, waited: 0, quit_at: null, gave_up: false });
    expect(readRun(JSON.parse(JSON.stringify(finish(up(), min(5))))) ).toEqual(finish(up(), min(5)));
  });
});

describe('terminar antes con «Boca abajo»', () => {
  it('«Terminar» no termina: abre la salida y empieza la espera', () => {
    const asked = finish(up(), min(5));
    expect(asked).toMatchObject({ over_at: null, box: 'up', quit_at: min(5) });
    expect(finish(asked, min(6))).toBe(asked); // tocar otra vez no la reinicia
    expect(waitLeft(asked, min(7))).toBe(3 * 60_000);
    const held = carryOn(up(), min(5));
    expect(finish(held, min(6))).toMatchObject({ box: 'up', paused_at: min(6), quit_at: min(6), over_at: null });
  });
  it('en los demás modos termina de una vez, y al cumplirse el tiempo también', () => {
    expect(finish(start(null), min(3)).over_at).toBe(min(3));
    expect(finish(putDown(start('armed'), T0), min(25)).over_at).toBe(min(25));
  });
  it.each([5, 10])('tras esperar %s minutos se puede terminar sin consecuencias', (wait) => {
    const asked = finish(up(wait), min(5));
    expect(partWell(asked, min(5 + wait) - 1000)).toBe(asked);
    const over = partWell(asked, min(5 + wait));
    expect(over).toMatchObject({ over_at: min(5 + wait), dried: false, gave_up: false });
    expect(sessionOf(over)).toMatchObject({ done_seconds: 240, strict: true, dried: false }); // esperar no suma minutos
  });
  it('la espera solo corre con la app a la vista, y no se pierde lo esperado', () => {
    const out = leave(finish(up(), min(5)), min(7));
    expect(out).toMatchObject({ quit_at: null, waited: 2 * 60_000 });
    expect(waitLeft(out, min(30))).toBe(3 * 60_000);
    expect(partWell(out, min(30))).toBe(out);
    const again = finish(out, min(30));
    expect(partWell(again, min(33)).over_at).toBe(min(33));
  });
  it('el desbloqueo consciente no exige esperar', () => {
    expect(partWell(finish(up(), min(5)), min(6), true)).toMatchObject({ over_at: min(6), dried: false, gave_up: false });
    expect(partWell(putDown(start('armed'), T0), min(6), true).over_at).toBeNull();
  });
  it('salir ya seca la planta y marchita; seguir la sesión lo deshace', () => {
    const over = giveUp(finish(up(), min(5)), min(6));
    expect(over).toMatchObject({ dried: true, gave_up: true, over_at: min(6) });
    expect(canReopen(over)).toBe(true);
    expect(reopen(over, min(7))).toMatchObject({ box: 'held', dried: false, gave_up: false, over_at: null, quit_at: null });
    expect(remaining(reopen(over, min(7)), min(7))).toBe(21 * 60_000);
  });
  it('quien lo levanta y no vuelve en tres horas también se rindió, en el momento en que lo levantó', () => {
    expect(settle(up(), min(4 + 179))).toEqual(up());
    expect(settle(up(), min(4 + 181))).toMatchObject({ gave_up: true, dried: true, over_at: min(4) });
  });
  it('un reloj que retrocede no alarga la espera', () => {
    expect(waitLeft(finish(up(), min(5)), min(1))).toBe(5 * 60_000);
  });
  it('la frase vale sin tildes ni puntos, pero completa', () => {
    expect(sameWords('  ELIJO terminar, con cálma. ', 'Elijo terminar con calma')).toBe(true);
    expect(sameWords('Elijo terminar', 'Elijo terminar con calma')).toBe(false);
    expect(sameWords('', 'Elijo terminar con calma')).toBe(false);
  });
});
