import { describe, expect, it } from 'vitest';
import { readCapture, type Capture } from './capture.ts';

/** Viernes 25 de diciembre de 2026, 10:00. */
const NOW = { today: '2026-12-25', time: '10:00' };
const read = (text: string, now = NOW) => readCapture(text, now);
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const date = (title: string, on: string, at: string | null = null, yearly = false): Capture => ({ kind: 'date', title, on, at, yearly });

describe('los ejemplos que la app promete', () => {
  it('dentista viernes 3pm: al calendario, con hora', () => expect(read('dentista viernes 3pm')).toEqual(date('Dentista', '2026-12-25', '15:00')));
  it('leer 15 min: un hábito', () => expect(read('leer 15 min')).toEqual({ kind: 'habit', title: 'Leer', full: 'Leer 15 min', weekdays: EVERY, minutes: 15 }));
  it('revisar apuntes mañana: una tarea para mañana', () => expect(read('revisar apuntes mañana')).toEqual({ kind: 'task', title: 'Revisar apuntes', on: '2026-12-26' }));
  it.each(['estoy cansado', 'Sin ganas', 'sin ganas de nada', 'Estoy muy cansada', 'no tengo energía', 'hoy no tengo ganas', 'qué pereza', 'me siento agotada', 'no quiero hacer nada'])('%s: un día mínimo', (text) => {
    expect(read(text)).toEqual({ kind: 'low', calm: false });
  });
  it.each(['estoy estresado', 'Me siento muy ansiosa', 'tengo ansiedad', 'estoy abrumada!'])('%s: respirar', (text) => {
    expect(read(text)).toEqual({ kind: 'low', calm: true });
  });
});

describe('días', () => {
  it.each([
    ['reunión lunes', 'Reunión', '2026-12-28'],
    ['reunión el próximo lunes', 'Reunión', '2026-12-28'],
    ['reunión el lunes que viene', 'Reunión', '2026-12-28'],
    ['cita con Ana el sábado', 'Cita con Ana', '2026-12-26'],
    ['examen de cálculo el 5 de enero', 'Examen de cálculo', '2027-01-05'],
    ['examen 5/1', 'Examen', '2027-01-05'],
    ['examen 30/12/2026', 'Examen', '2026-12-30'],
    ['entrega final el 15', 'Entrega final', '2027-01-15'],
    ['control médico en 3 días', 'Control médico', '2026-12-28'],
    ['cita en dos semanas', 'Cita', '2027-01-08'],
    ['clase pasado mañana', 'Clase', '2026-12-27'],
    ['taller la próxima semana', 'Taller', '2026-12-28'],
    ['Navidad hoy', 'Navidad', '2026-12-25'],
    ['partido viernes', 'Partido', '2027-01-01'],
    ['viaje 1 de marzo de 2028', 'Viaje', '2028-03-01'],
  ])('%s', (text, title, on) => expect(read(text)).toEqual(date(title, on)));
  it('si hoy es ese día y la hora ya pasó, es el de la otra semana', () => {
    expect(read('dentista viernes 9am')).toEqual(date('Dentista', '2027-01-01', '09:00'));
    expect(read('dentista el próximo viernes 3pm')).toEqual(date('Dentista', '2027-01-01', '15:00'));
  });
  it('un cumpleaños vuelve cada año', () => {
    expect(read('cumpleaños de Laura 14 de mayo')).toEqual(date('Cumpleaños de Laura', '2027-05-14', null, true));
    expect(read('aniversario 29 de febrero')).toEqual(date('Aniversario', '2027-02-28', null, true));
  });
  it('una fecha que no existe no se inventa', () => {
    expect(read('cita 31 de febrero')).toBeNull();
    expect(read('cita 45/13')).toBeNull();
  });
});

describe('horas', () => {
  it.each([
    ['dentista mañana 3pm', '15:00'], ['dentista mañana 3 p. m.', '15:00'], ['dentista mañana 3:30pm', '15:30'], ['dentista mañana a las 3', '15:00'],
    ['dentista mañana a las 3 y media', '15:30'], ['dentista mañana a las tres de la tarde', '15:00'], ['dentista mañana a las 8 de la noche', '20:00'],
    ['dentista mañana a las 9', '09:00'], ['dentista mañana 15:45', '15:45'], ['dentista mañana a las 12', '12:00'], ['dentista mañana al mediodía', '12:00'],
    ['dentista mañana 12 am', '00:00'], ['dentista mañana 7 de la mañana', '07:00'], ['dentista mañana 15h', '15:00'], ['dentista mañana a las 08:00', '08:00'],
    ['dentista mañana a las 5 de la mañana', '05:00'],
  ])('%s', (text, at) => expect(read(text)).toEqual(date('Dentista', '2026-12-26', at)));
  it('sin día, es hoy si todavía no llega; si no, mañana', () => {
    expect(read('llamar a mamá a las 6')).toEqual(date('Llamar a mamá', '2026-12-25', '18:00'));
    expect(read('gimnasio 7am')).toEqual(date('Gimnasio', '2026-12-26', '07:00'));
  });
  it('«por la mañana» no es el día de mañana', () => {
    expect(read('caminar por la mañana')).toBeNull();
    expect(read('reunión el lunes a las 8 de la mañana')).toEqual(date('Reunión', '2026-12-28', '08:00'));
  });
});

describe('hábitos y tareas', () => {
  it.each([
    ['meditar todos los días', 'Meditar', EVERY, null],
    ['meditar 10 minutos cada noche', 'Meditar', EVERY, 10],
    ['correr los martes y jueves', 'Correr', [2, 4], null],
    ['correr los lunes, miércoles y viernes 30 min', 'Correr', [1, 3, 5], 30],
    ['estudiar inglés entre semana', 'Estudiar inglés', [1, 2, 3, 4, 5], null],
    ['llamar a la abuela cada domingo', 'Llamar a la abuela', [0], null],
    ['dibujar media hora', 'Dibujar', EVERY, 30],
    ['escribir 1 hora', 'Escribir', EVERY, 60],
    ['guitarra 1 hora y media', 'Guitarra', EVERY, 90],
    ['yoga por 20 minutos', 'Yoga', EVERY, 20],
  ])('%s', (text, title, weekdays, minutes) => expect(read(text)).toMatchObject({ kind: 'habit', title, weekdays, minutes }));
  it('el hábito se llama como se escribió, sin los días', () => {
    expect(['correr los martes 30 minutos', 'yoga todos los días 7am', 'Leer 15 minutos'].map((x) => read(x))).toMatchObject([{ full: 'Correr 30 minutos' }, { full: 'Yoga 7am' }, { full: 'Leer 15 minutos' }]);
  });
  it.each(['Comprar un cuaderno', 'Pagar el arriendo', 'llamar al banco'])('%s: una tarea sin fecha', (text) => {
    expect(read(text)).toEqual({ kind: 'task', title: text[0]!.toUpperCase() + text.slice(1), on: null });
  });
  it('pagar el arriendo el 1 de enero: tarea con fecha', () => {
    expect(read('pagar el arriendo el 1 de enero')).toEqual({ kind: 'task', title: 'Pagar el arriendo', on: '2027-01-01' });
  });
});

it('sin una pista segura no propone nada', () => {
  for (const text of ['', '   ', 'Leer', 'Leer un capítulo', 'Una idea para el regalo de Ana', 'Página 15', 'Leer 20 páginas', '3 vasos de agua', 'mañana', '15 min', 'Tarde de juegos', 'Marzo en fotos', 'Diario de gratitud y calma'])
    expect(read(text), text).toBeNull();
});
it('aguanta cualquier cosa que se escriba', () => {
  for (const text of ['🎸 guitarra mañana', '((((', 'a las', 'el el el', '99:99', 'día día', 'İstanbul mañana', 'a'.repeat(300), 'cada', '1/1/1/1 3pm pm'])
    expect(() => read(text), text).not.toThrow();
  expect(read('🎸 guitarra mañana')).toEqual(date('🎸 guitarra', '2026-12-26'));
});
