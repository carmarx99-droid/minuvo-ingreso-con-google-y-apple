import { describe, expect, it } from 'vitest';
import {
  BACK_MAX, FRONT_MAX, hookUrl, IMPORT_MAX, linkTo, NOTE_MAX, readAnki, readLink, sortHooks, toAnki, toIcs, toMarkdown,
  type CalendarEvent,
} from './index.ts';

const event = (change: Partial<CalendarEvent> = {}): CalendarEvent =>
  ({ uid: 'u1', title: 'Examen', day: '2026-12-29', time: null, yearly: false, updated: '2026-12-25T15:00:00.123Z', ...change });
const BOGOTA = { app: 'App', timeZone: 'America/Bogota' };
/** Une las líneas partidas, como hace un calendario al leer. */
const lines = (text: string) => text.replaceAll('\r\n ', '').split('\r\n');

describe('calendario .ics', () => {
  it('algo de todo el día usa fechas, termina el día siguiente y no ocupa la agenda', () => {
    expect(toIcs([event()], BOGOTA)).toBe([
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//App//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:u1', 'DTSTAMP:20261225T150000Z', 'LAST-MODIFIED:20261225T150000Z', 'SUMMARY:Examen',
      'DTSTART;VALUE=DATE:20261229', 'DTEND;VALUE=DATE:20261230', 'TRANSP:TRANSPARENT', 'END:VEVENT', 'END:VCALENDAR', '',
    ].join('\r\n'));
    expect(toIcs([event({ day: '2026-12-31' })], BOGOTA)).toContain('DTEND;VALUE=DATE:20270101');
  });
  it('con hora lleva la zona de la persona, y la zona viene explicada', () => {
    const text = lines(toIcs([event({ time: '15:00' })], BOGOTA));
    expect(text).toContain('DTSTART;TZID=America/Bogota:20261229T150000');
    expect(text).toContain('DTEND;TZID=America/Bogota:20261229T160000');
    const zone = text.slice(text.indexOf('BEGIN:VTIMEZONE'), text.indexOf('END:VTIMEZONE') + 1);
    expect(zone).toEqual(['BEGIN:VTIMEZONE', 'TZID:America/Bogota', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0500', 'END:STANDARD', 'END:VTIMEZONE']);
    expect(toIcs([event({ time: '23:30' })], BOGOTA)).toContain('DTEND;TZID=America/Bogota:20261230T003000');
  });
  it('donde cambia la hora, el cambio cae en el minuto exacto', () => {
    const zone = toIcs([event({ time: '09:00', day: '2026-05-01', yearly: true })], { app: 'App', timeZone: 'America/New_York' });
    expect(zone).toContain(['BEGIN:DAYLIGHT', 'DTSTART:20260308T020000', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'END:DAYLIGHT'].join('\r\n'));
    expect(zone).toContain(['BEGIN:STANDARD', 'DTSTART:20261101T020000', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'END:STANDARD'].join('\r\n'));
    expect(zone).toContain('DTSTART:20360309T020000'); // también en los años que vienen
    // En el sur el verano parte el año: enero es horario de verano.
    const chile = toIcs([event({ time: '09:00', day: '2026-05-01' })], { app: 'App', timeZone: 'America/Santiago' });
    expect(chile).toContain(['BEGIN:DAYLIGHT', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'END:DAYLIGHT'].join('\r\n'));
    expect(chile).toContain(['BEGIN:STANDARD', 'DTSTART:20260405T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0400', 'END:STANDARD'].join('\r\n'));
    expect(toIcs([event({ time: '09:00' })], { app: 'App', timeZone: 'Asia/Kolkata' })).toContain('TZOFFSETTO:+0530');
    // Algo guardado con un año viejo sigue pasando hoy, y uno absurdo no pone a calcular dos mil años.
    const old = toIcs([event({ time: '09:00', day: '1985-05-01', yearly: true }), event({ time: '09:00', day: '0001-05-01' }), event({ time: '09:00', day: '9999-05-01' })], { app: 'App', timeZone: 'America/New_York' });
    expect(old).toContain('DTSTART:20260308T020000');
    expect(old).not.toContain('DTSTART:1969');
  });
  it('se repite cada año, y un 29 de febrero cae en el último día del mes', () => {
    expect(lines(toIcs([event({ yearly: true })], BOGOTA))).toContain('RRULE:FREQ=YEARLY');
    expect(lines(toIcs([event({ yearly: true, day: '2028-02-29' })], BOGOTA))).toContain('RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=-1');
    expect(toIcs([event({ day: '2028-02-29' })], BOGOTA)).not.toContain('RRULE');
  });
  it('un título no puede colar otra línea ni romper el formato', () => {
    const text = lines(toIcs([event({ title: 'Uno, dos; tres\\ cuatro\r\nEND:VEVENT\u0000' })], BOGOTA));
    expect(text).toContain('SUMMARY:Uno\\, dos\\; tres\\\\ cuatro\\nEND:VEVENT');
    expect(text.filter((l) => l === 'END:VEVENT')).toHaveLength(1);
  });
  it('ninguna línea pasa de 75 bytes, y al unirlas el título vuelve entero', () => {
    const title = `Cumpleaños ñandú 🌱 ${'áé🎉x'.repeat(30)}`;
    const text = toIcs([event({ title })], BOGOTA);
    for (const line of text.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
    expect(lines(text)).toContain(`SUMMARY:${title}`);
    expect(text).not.toContain('\ufffd');
  });
  it('la suscripción dice su nombre y cada cuánto revisarla; vacía también es válida', () => {
    const text = lines(toIcs([], { ...BOGOTA, feed: { name: 'Lo mío', hours: 6 } }));
    expect(text).toEqual(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//App//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:Lo mío', 'X-WR-TIMEZONE:America/Bogota', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H', 'END:VCALENDAR', '']);
  });
});

describe('anki', () => {
  const cards = (text: string) => readAnki(text).cards.map((c) => [c.front, c.back]);
  it('lee tabulador, igual, punto y coma, coma y barra', () => {
    for (const s of ['\t', ' = ', '=', ';', ',', '|']) expect(cards(`hola${s}hello\nadiós${s}bye\n`), JSON.stringify(s)).toEqual([['hola', 'hello'], ['adiós', 'bye']]);
    expect(cards('a = b = c')).toEqual([['a', 'b = c']]);
    expect(cards('perro = dog, hound\ngato = cat, kitty')).toEqual([['perro', 'dog, hound'], ['gato', 'cat, kitty']]);
    expect(cards('hola\thello, hi\nx = y\tigual')).toEqual([['hola', 'hello, hi'], ['x = y', 'igual']]);
  });
  it('entiende las comillas de un CSV, con comas, saltos y comillas adentro', () => {
    expect(cards('\ufefffrente,reverso\r\n"a, b","dijo ""sí"""\r\n"dos\nlíneas",c\r\n')).toEqual([['frente', 'reverso'], ['a, b', 'dijo "sí"'], ['dos\nlíneas', 'c']]);
    expect(cards('5" de largo\ttreze cm')).toEqual([['5" de largo', 'treze cm']]);
  });
  it('sigue las cabeceras de Anki: separador, HTML, etiquetas y columnas que no son contenido', () => {
    const text = ['#separator:tab', '#html:true', '#guid column:1', '#notetype column:2', '#deck column:3', '#tags column:6',
      'Ab1\tBásico\tIdiomas::Inglés\t<b>caf&eacute;</b> &amp; t&#233;<br>x\t"<div>coffee</div><img src=""a.png"">[sound:a.mp3]"\tcomida::bebidas_calientes otra',
      'Ab2\tBásico\tIdiomas::Inglés\tuno\tone\t'].join('\n');
    expect(readAnki(text)).toEqual({ skipped: 0, cards: [
      { front: 'café & té\nx', back: 'coffee', topic: 'bebidas calientes' }, { front: 'uno', back: 'one', topic: 'Inglés' },
    ] });
    expect(readAnki('#separator:Semicolon\n#html:false\na<b>;b & c').cards).toEqual([{ front: 'a<b>', back: 'b & c', topic: null }]);
  });
  it('lo que no tiene dos caras se salta y se cuenta', () => {
    expect(readAnki('hola\thello\n\nsolo esto\n\tsin frente\n[sound:x.mp3]\t \n')).toEqual({ skipped: 3, cards: [{ front: 'hola', back: 'hello', topic: null }] });
    for (const nada of ['', '\n\n', '#separator:tab\n', 'texto suelto sin nada']) expect(readAnki(nada).cards, nada).toEqual([]);
  });
  it('recorta a los topes de la app', () => {
    const [c] = readAnki(`${'a'.repeat(400)}\t${'b'.repeat(900)}`).cards;
    expect([c!.front.length, c!.back.length]).toEqual([FRONT_MAX, BACK_MAX]);
    const many = readAnki(Array.from({ length: IMPORT_MAX + 7 }, (_, i) => `f${i}\tb`).join('\n'));
    expect([many.cards.length, many.skipped]).toEqual([IMPORT_MAX, 7]);
  });
  it('lo que exporta vuelve igual, también con comillas, saltos, numerales y temas de dos palabras', () => {
    const mine = [
      { front: 'to get over (something)', back: 'superar algo', topic: 'Inglés básico' }, { front: '#1', back: 'dijo "sí" y\nluego', topic: null }, { front: 'a = b', back: '<b>', topic: 'x' },
    ];
    expect(toAnki(mine).split('\n').slice(0, 4)).toEqual(['#separator:tab', '#html:false', '#tags column:3', 'to get over (something)\tsuperar algo\tInglés_básico']);
    expect(readAnki(toAnki(mine))).toEqual({ skipped: 0, cards: mine });
  });
});

describe('markdown', () => {
  it('título, datos, listas y respuestas, sin partes vacías', () => {
    expect(toMarkdown('Revisión del 21 al 27', [
      { heading: 'Números', facts: [['Ánimo', 'Bien'], ['Energía', '3,5 de 5']] }, { heading: 'Lo bueno', list: ['Salí a caminar', ' '] },
      { heading: 'Vacía', list: [], text: ' ' }, { heading: '¿Qué salió bien?', text: 'Leí tres días.\nY dormí mejor.\n\n\nEso.' },
    ])).toBe('# Revisión del 21 al 27\n\n## Números\n\n- **Ánimo:** Bien\n- **Energía:** 3,5 de 5\n\n## Lo bueno\n\n- Salí a caminar\n\n## ¿Qué salió bien?\n\nLeí tres días.  \nY dormí mejor.\n\nEso.\n');
  });
  it('lo que escribió la persona no se convierte en otra cosa', () => {
    const body = (text: string) => toMarkdown('T', [{ heading: 'H', text }]).split('## H\n\n')[1]!.trimEnd();
    expect(body('# no es título')).toBe('\\# no es título');
    expect(body('#etiqueta y [[Nota]]')).toBe('#etiqueta y [[Nota]]');
    expect(body('2 * 3 * 4 <b> `x`')).toBe('2 \\* 3 \\* 4 \\<b> \\`x\\`');
    expect(body('_hola_ y mi_archivo_final')).toBe('\\_hola\\_ y mi_archivo_final');
    expect(body('algo\n---\notro')).toBe('algo  \n\\---  \notro');
    expect(body('- uno\n- dos')).toBe('- uno  \n- dos');
    expect(body('* uno')).toBe('- uno');
    expect(toMarkdown('a\nb', [{ heading: 'H', list: ['x\n# y'] }])).toBe('# a b\n\n## H\n\n- x # y\n');
  });
});

describe('enlaces', () => {
  it('lee los tres, y lo desconocido no hace nada', () => {
    expect(readLink('?action=add&text=Comprar%20pan')).toEqual({ action: 'add', text: 'Comprar pan' });
    expect(readLink('?action=add&text=Comprar+pan')).toEqual({ action: 'add', text: 'Comprar pan' });
    expect(readLink('?action=focus&minutes=25')).toEqual({ action: 'focus', minutes: 25 });
    expect(readLink('?action=quick2')).toEqual({ action: 'quick2' });
    for (const s of ['', '?', '?action=', '?action=delete', '?accion=add&text=x', '?text=x', '?action=ADD']) expect(readLink(s), s).toBeNull();
  });
  it('el texto llega limpio y corto', () => {
    expect(readLink('?action=add')).toEqual({ action: 'add', text: '' });
    expect(readLink('?action=add&text=%20a%0A%00b%E2%80%AEc%20')).toEqual({ action: 'add', text: 'a b c' });
    expect(readLink('?action=add&text=%E0%A4%A')).toMatchObject({ action: 'add' }); // mal codificado: no se cae
    const long = readLink(`?action=add&text=${encodeURIComponent('x'.repeat(NOTE_MAX - 1) + '🌱🌱')}`) as { text: string };
    expect(long.text).toBe('x'.repeat(NOTE_MAX - 1));
  });
  it('los minutos caen en una de las opciones de Enfoque', () => {
    const minutes = (n: string) => (readLink(`?action=focus&minutes=${n}`) as { minutes: number }).minutes;
    expect(['25', '24', '60', '1', '9999', '-5', 'abc', '', 'Infinity', '0'].map(minutes)).toEqual([25, 25, 50, 2, 90, 25, 25, 25, 25, 25]);
  });
  it('los que se copian se leen igual', () => {
    const base = 'https://app.ejemplo.com/';
    expect(readLink(new URL(linkTo.add(base, 'Idea & más = #1')).search)).toEqual({ action: 'add', text: 'Idea & más = #1' });
    expect(linkTo.add(base)).toBe('https://app.ejemplo.com/?action=add&text=');
    expect(readLink(new URL(linkTo.focus(base)).search)).toEqual({ action: 'focus', minutes: 25 });
    expect(readLink(new URL(linkTo.quick2(base)).search)).toEqual({ action: 'quick2' });
  });
});

describe('webhook', () => {
  it('solo acepta direcciones públicas con https', () => {
    for (const ok of ['https://hook.us1.make.com/abc123', ' https://hooks.zapier.com/hooks/catch/1/2/ ', 'https://discord.com/api/webhooks/1/x-_Y', 'https://ejemplo.com.co/a?b=c'])
      expect(hookUrl(ok), ok).toBe(ok.trim());
    expect(hookUrl('HTTPS://Ejemplo.com/A')).toBe('https://Ejemplo.com/A'); // el teclado del teléfono pone mayúscula al empezar
    for (const no of ['', 'hola', 'http://ejemplo.com/a', 'https://', 'https://localhost/a', 'https://servidor/a', 'https://127.0.0.1/a', 'https://10.0.0.8/', 'https://[::1]/a', 'https://2130706433/', 'https://0x7f.1/',
      'https://169.254.169.254/latest', 'https://algo.internal/a', 'https://mi.local/a', 'https://ejemplo.com:8443/a', 'https://yo:clave@ejemplo.com/a', 'javascript:alert(1)', `https://ejemplo.com/${'a'.repeat(500)}`])
      expect(hookUrl(no), no).toBeNull();
  });
  it('espera lo reciente, envía en orden lo que toca y suelta lo viejo', () => {
    const w = (id: string, ready_at: string) => ({ id, ready_at });
    const { ready, old } = sortHooks([w('b', '2026-12-25T15:00:00.000Z'), w('a', '2026-12-25T14:00:00.000Z'), w('luego', '2026-12-25T15:00:08.000Z'), w('viejo', '2026-12-20T15:00:00.000Z')], '2026-12-25T15:00:05.000Z');
    expect([ready.map((x) => x.id), old.map((x) => x.id)]).toEqual([['a', 'b'], ['viejo']]);
  });
});
