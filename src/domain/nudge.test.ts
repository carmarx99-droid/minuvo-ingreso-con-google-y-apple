import { expect, it } from 'vitest';
import { NOTHING_SEEN, nudgeFor, readSeen, type NudgeFacts, type Seen } from './nudge.ts';
import { dailyIcs, googleReminder, icsFile } from './reminder.ts';

const facts: NudgeFacts = { today: '2026-12-25', activeDays: 1, doneToday: 1, settled: true, closed: false, locked: true };
const ask = (f: Partial<NudgeFacts>, seen: Partial<Seen> = {}) => nudgeFor({ ...facts, ...f }, { ...NOTHING_SEEN, ...seen });

it('sin haber hecho nada hoy no se muestra ninguna tarjeta', () => {
  for (const activeDays of [0, 2, 5, 40]) expect(ask({ activeDays, doneToday: 0 })).toBeNull();
});
it('los primeros días pregunta por mañana, aunque quede algo pendiente; una vez cerrada no vuelve', () => {
  expect(ask({ settled: false })).toBe('tomorrow');
  expect(ask({}, { tomorrow: true })).toBeNull();
  expect(ask({ activeDays: 3 }, { tomorrow: true })).toBe('week');
  expect(ask({ activeDays: 4 })).toBe('week');
});
it('al quinto día regala una semana; ofrecer Plus espera al cierre de otro día', () => {
  expect(ask({ activeDays: 5 })).toBe('gift');
  expect(ask({ activeDays: 5, settled: false })).toBeNull();
  expect(ask({ activeDays: 6 }, { gift: '2026-12-25' })).toBe('week');
  expect(ask({ activeDays: 9, closed: true }, { gift: '2026-12-25' })).toBeNull();
  expect(ask({ activeDays: 9, closed: true }, { gift: '2026-12-24' })).toBe('year');
  expect(ask({ activeDays: 9 }, { gift: '2026-12-24' })).toBeNull();
});
it('«Ahora no» calla lo de Plus un mes, y quien tiene Plus no ve ofertas', () => {
  expect(ask({ activeDays: 9 }, { no: '2026-11-26' })).toBeNull();
  expect(ask({ activeDays: 9 }, { no: '2026-11-25' })).toBe('gift');
  expect(ask({ activeDays: 9, closed: true, locked: false }, { gift: '2026-12-01' })).toBeNull();
});
it('lo guardado dañado se lee como nuevo', () => {
  for (const raw of [null, 'x', { anchor: 'siesta', gift: 'ayer' }]) expect(readSeen(raw)).toEqual(NOTHING_SEEN);
});
it('el aviso se repite cada día desde mañana, a la hora de lo que ya hace', () => {
  const url = new URL(googleReminder('breakfast', '2026-12-31', '2 minutos', 'Basta'));
  expect(url.host).toBe('calendar.google.com');
  expect(url.searchParams.get('dates')).toBe('20270101T070000/20270101T070000');
  expect(url.searchParams.get('recur')).toBe('RRULE:FREQ=DAILY');
  const ics = dailyIcs('dinner', '2026-12-25', 'Hoy, 2 minutos', 'a; b', 'ejemplo.test');
  expect(icsFile('dinner')).toBe('aviso-2030.ics');
  expect(ics).toContain('DTSTART:20261225T203000\r\n');
  expect(ics).toContain('SUMMARY:Hoy\\, 2 minutos\r\n');
  expect(ics).toContain('DESCRIPTION:a\\; b\r\n');
});
