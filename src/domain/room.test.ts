import { describe, expect, it } from 'vitest';
import { carryOn, giveUp, lift, linkTo, newsOf, isIn, isOver, isParty, isWithered, putDown, readLink, readRoom, readRun, roomCode, seatOf, settle, startRun, startTogether, stop, type Room, type SeatState } from './index.ts';

const MIN = 60_000;
const T = 1_700_000_000_000;
const armed = () => startRun({ id: 'a', kind: 'timer', title: 'x', local_date: '2026-01-01', steps: [{ title: '', seconds: 900, item_id: null }], box: 'armed', room: 'ABCDE' }, T);
const room = (states: SeatState[], started: number | null = T, quiet = 0): Room => ({
  code: 'ABCDE', minutes: 15, host: true, touches: 0, move: 0, started_at: started, now: T,
  members: states.map((state, i) => ({ seat: i + 1, name: `P${i + 1}`, state, me: i === 0, quiet: i === 0 ? 0 : quiet })),
});

describe('la sesión en una sala', () => {
  it('voltearlo no empieza: espera a la sala, y todos cuentan desde la misma hora', () => {
    const down = putDown(armed(), T + 5000);
    expect([down.box, down.flat, seatOf(down, 'ABCDE')]).toEqual(['armed', true, 'down']);
    expect(seatOf(lift(down, T + 6000), 'ABCDE')).toBe('ready');
    expect(carryOn(down, T + 6000)).toBe(down);
    const going = startTogether(down, T + 9000);
    expect(going).toMatchObject({ box: 'down', started_at: T + 9000, ends_at: T + 9000 + 15 * MIN, paused_at: null });
    expect(startTogether(armed(), T).box).toBe('held');
    expect(startTogether(going, T + MIN)).toBe(going);
  });
  it('levantarlo, rendirse, terminar con calma y completar se distinguen', () => {
    const going = startTogether(putDown(armed(), T), T);
    const up = lift(going, T + MIN);
    expect(seatOf(up, 'ABCDE')).toBe('up');
    expect(seatOf(giveUp(up, T + MIN), 'ABCDE')).toBe('out');
    expect(seatOf(stop(up, T + MIN), 'ABCDE')).toBe('part');
    expect(seatOf(settle(going, T + 15 * MIN), 'ABCDE')).toBe('done');
    expect(seatOf(going, 'OTRAS')).toBe('here');
    expect(seatOf(null, 'ABCDE')).toBe('here');
  });
  it('una sesión sola no cambia, y una guardada por la versión anterior se sigue leyendo', () => {
    const alone = startRun({ id: 'a', kind: 'timer', title: null, local_date: '2026-01-01', steps: [{ title: '', seconds: 900, item_id: null }], box: 'armed' }, T);
    expect(putDown(alone, T + 1)).toMatchObject({ box: 'down', started_at: T + 1 });
    const { room: _, flat: __, ...before } = alone;
    expect(readRun(before)).toMatchObject({ room: null, flat: false });
  });
});
describe('la sala', () => {
  it('solo se separa la planta de quien lo levantó', () => {
    const r = room(['down', 'up', 'held']);
    expect(r.members.map((m) => isIn(r, m))).toEqual([true, false, true]);
    expect(isWithered(r)).toBe(false);
  });
  it('rendirse marchita la planta de la sala, y no hay fiesta', () => {
    expect(isWithered(room(['done', 'out']))).toBe(true);
    expect(isParty(room(['done', 'out']))).toBe(false);
  });
  it('celebra cuando terminaron todos; quien se quedó sin señal no la detiene', () => {
    expect(isParty(room(['done', 'down']))).toBe(false);
    expect(isParty(room(['done', 'done']))).toBe(true);
    expect(isOver(room(['done', 'down'], T, 200))).toBe(true);
    expect(isParty(room(['done', 'down'], T, 200))).toBe(false);
  });
  it('avisa de los demás, una vez por cambio', () => {
    expect(newsOf(room(['down', 'down']), room(['down', 'up']))).toEqual({ kind: 'up', name: 'P2' });
    expect(newsOf(room(['down', 'up']), room(['down', 'up']))).toBeNull();
    expect(newsOf(room(['down', 'up']), room(['down', 'down']))).toEqual({ kind: 'back', name: 'P2' });
    expect(newsOf(room(['down', 'down']), room(['up', 'down']))).toBeNull();
    expect(newsOf(null, room(['down', 'up']))).toBeNull();
  });
  it('lee códigos escritos de cualquier forma, y rechaza lo que no es una sala', () => {
    expect(roomCode(' ab c-de9 ')).toBe('ABCDE');
    expect(readLink('?action=group&room=abcde')).toEqual({ action: 'group', code: 'ABCDE' });
    expect(readLink(new URL(linkTo.group('https://a.b/', 'ABCDE')).search)).toEqual({ action: 'group', code: 'ABCDE' });
    for (const raw of [null, 'x', {}, { code: 'ABCDE', minutes: 60, now: 1, members: [] }]) expect(readRoom(raw)).toBeNull();
  });
});
