import { expect, it } from 'vitest';
import { giftOpen, NOTHING_SEEN, nudgeFor, readSeen, towardGift, type NudgeFacts, type Seen } from './nudge.ts';
import { dailyIcs, googleReminder, icsFile } from './reminder.ts';

const facts: NudgeFacts = { today: '2026-12-25', activeDays: 1, doneToday: 1, settled: true, closed: false, locked: true };
const ask = (f: Partial<NudgeFacts>, seen: Partial<Seen> = {}) => nudgeFor({ ...facts, ...f }, { ...NOTHING_SEEN, ...seen });

it('sin haber hecho nada hoy no se muestra ninguna tarjeta', () => {
  for (const activeDays of [0, 2, 5, 40]) expect(ask({ activeDays, doneToday: 0 })).toBeNull();
});
it('los primeros días pregunta por mañana, aunque quede algo pendiente; una vez cerrada no vuelve', () => {
  expect(ask({ settled: false })).toBe('tomorrow');
  expect(ask({}, { tomorrow: true })).toBeNull();
  expect(ask({ activeDays: 3, locked: false }, { tomorrow: true })).toBe('week');
  expect(ask({ activeDays: 4, locked: false })).toBe('week');
});
it('al tercer día con algo hecho ofrece la semana de regalo, una sola vez', () => {
  expect(ask({ activeDays: 2 }, { tomorrow: true })).toBeNull(); // Hoy ya le dice «2 de 3»
  expect(ask({ activeDays: 3 })).toBe('gift');
  expect(ask({ activeDays: 9, settled: false })).toBe('gift');
  expect(ask({ activeDays: 4, locked: false }, { gift: '2026-12-25', tomorrow: true })).toBe('week');
});
it('antes del regalo se cuentan los días que lleva; con Plus o con la semana abierta, no', () => {
  expect([0, 1, 2, 3].map((n) => towardGift(n, true, NOTHING_SEEN))).toEqual([null, 1, 2, null]);
  expect(towardGift(1, false, NOTHING_SEEN)).toBeNull();
  expect(towardGift(1, true, { ...NOTHING_SEEN, gift: '2026-12-01' })).toBeNull();
});
it('dentro de la semana no se ofrece nada; al terminar, o al cerrar el día, se ofrece Plus', () => {
  expect(ask({ activeDays: 9, locked: false }, { gift: '2026-12-19' })).toBeNull();
  expect(ask({ activeDays: 9 }, { gift: '2026-12-18' })).toBe('year');
  expect(ask({ activeDays: 9, settled: false }, { gift: '2026-12-18' })).toBeNull();
  expect(ask({ activeDays: 9, closed: true }, { gift: '2026-12-25' })).toBe('year');
});
it('la semana de regalo dura siete días contando el primero', () => {
  expect(['2026-12-19', '2026-12-25'].map((gift) => giftOpen(gift, '2026-12-25'))).toEqual([true, true]);
  expect(['2026-12-18', '2026-12-26', null].map((gift) => giftOpen(gift, '2026-12-25'))).toEqual([false, false, false]);
});
it('«Después» calla lo de Plus un mes, y quien tiene Plus no ve ofertas', () => {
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
