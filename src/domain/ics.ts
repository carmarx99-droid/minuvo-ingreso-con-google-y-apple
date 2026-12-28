// Calendarios en formato iCalendar (RFC 5545). Este archivo no importa nada: lo usan la app y la función `calendar` del servidor.

/** Algo con día y, si se sabe, hora. */
export interface CalendarEvent {
  /** Siempre el mismo para lo mismo: así el calendario lo actualiza en vez de duplicarlo. */
  uid: string;
  title: string;
  /** `YYYY-MM-DD` */
  day: string;
  /** `HH:MM` en la zona de la persona; null: todo el día. */
  time: string | null;
  yearly: boolean;
  /** Cuándo cambió por última vez, en ISO 8601. */
  updated: string;
}
export interface CalendarInfo {
  /** Nombre de la app que lo escribe. */
  app: string;
  timeZone: string;
  /** Solo en la suscripción: cómo se llama el calendario y cada cuántas horas conviene revisarlo. */
  feed?: { name: string; hours: number };
}

const DAY = 86_400_000;
const MINUTE = 60_000;
/** Cuánto dura algo con hora. La app no lo pregunta. */
const LASTS = 60;
/** Años de cambios de hora que se escriben: del primero con hora hasta diez después del último, sin salir de estos dos. */
const [OLDEST, NEWEST] = [1970, 2100];
const AHEAD = 10;

const two = (n: number) => String(n).padStart(2, '0');
const compact = (iso: string) => iso.replace(/[-:]/g, '');
/** «20261225T200000Z» */
const stamp = (iso: string) => `${compact(new Date(iso).toISOString()).slice(0, 15)}Z`;
/** Una hora de reloj como si fuera UTC, para poder sumarle minutos. */
const wall = (day: string, time: string) => Date.parse(`${day}T${time}:00Z`);
const wallText = (ms: number) => compact(new Date(ms).toISOString()).slice(0, 15);

/** Coma, punto y coma, barra y salto de línea tienen un significado en el formato. */
const escape = (text: string) =>
  // eslint-disable-next-line no-control-regex -- justo los que hay que quitar
  text.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');

/** Ninguna línea pasa de 75 bytes; la siguiente empieza con un espacio. No parte una letra ni un emoji. */
function fold(line: string): string {
  const out: string[] = [];
  let part = '';
  let size = 0;
  for (const letter of line) {
    const code = letter.codePointAt(0)!;
    const bytes = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (size + bytes > 75) {
      out.push(part);
      part = ' ';
      size = 1;
    }
    part += letter;
    size += bytes;
  }
  return [...out, part].join('\r\n');
}

/** Minutos de diferencia con UTC en ese instante. */
function offsets(timeZone: string): (at: number) => number {
  const clock = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  return (at) => {
    const p = Object.fromEntries(clock.formatToParts(at).map((x) => [x.type, Number(x.value)]));
    const minute = Math.floor(at / MINUTE) * MINUTE;
    return (Date.UTC(p['year']!, p['month']! - 1, p['day'], p['hour'], p['minute']) - minute) / MINUTE;
  };
}
/** El instante de una hora de reloj en esa zona, en milisegundos. */
export function instantOf(day: string, time: string, timeZone: string): number {
  const at = offsets(timeZone);
  const local = wall(day, time);
  const first = local - at(local) * MINUTE;
  return local - at(first) * MINUTE; // cerca de un cambio de hora, la primera cuenta puede quedar del otro lado
}
const offsetText = (n: number) => `${n < 0 ? '-' : '+'}${two(Math.floor(Math.abs(n) / 60))}${two(Math.abs(n) % 60)}`;

/** La zona con sus cambios de hora, uno por uno. La mayoría de Latinoamérica no tiene ninguno. */
function zone(timeZone: string, years: number[]): string[] {
  const at = offsets(timeZone);
  const start = Date.UTC(Math.max(OLDEST, Math.min(...years)), 0, 1);
  const end = Date.UTC(Math.min(NEWEST, Math.max(OLDEST, ...years) + AHEAD), 11, 31);
  const standard = Math.min(at(start), at(start + 182 * DAY));
  const block = (begins: string, before: number, after: number) => {
    const kind = after > standard ? 'DAYLIGHT' : 'STANDARD';
    return [`BEGIN:${kind}`, `DTSTART:${begins}`, `TZOFFSETFROM:${offsetText(before)}`, `TZOFFSETTO:${offsetText(after)}`, `END:${kind}`];
  };
  const lines = block('19700101T000000', at(start), at(start));
  for (let low = start; low < end; low += 14 * DAY) {
    const [before, after] = [at(low), at(low + 14 * DAY)];
    if (before === after) continue;
    let [a, b] = [low, low + 14 * DAY]; // el cambio está entre los dos
    while (b - a > MINUTE) {
      const middle = a + Math.floor((b - a) / 2 / MINUTE) * MINUTE;
      if (at(middle) === before) a = middle; else b = middle;
    }
    lines.push(...block(wallText(b + before * MINUTE), before, after));
  }
  return ['BEGIN:VTIMEZONE', `TZID:${timeZone}`, ...lines, 'END:VTIMEZONE'];
}

/** Un 29 de febrero se celebra el último día del mes, como en la app. */
const everyYear = (day: string) => `RRULE:FREQ=YEARLY${day.endsWith('-02-29') ? ';BYMONTH=2;BYMONTHDAY=-1' : ''}`;

function event(e: CalendarEvent, timeZone: string): string[] {
  const when = e.time === null
    ? [`DTSTART;VALUE=DATE:${compact(e.day)}`, `DTEND;VALUE=DATE:${wallText(wall(e.day, '00:00') + DAY).slice(0, 8)}`, 'TRANSP:TRANSPARENT'] // no lo muestra ocupado
    : [`DTSTART;TZID=${timeZone}:${wallText(wall(e.day, e.time))}`, `DTEND;TZID=${timeZone}:${wallText(wall(e.day, e.time) + LASTS * MINUTE)}`];
  return ['BEGIN:VEVENT', `UID:${escape(e.uid)}`, `DTSTAMP:${stamp(e.updated)}`, `LAST-MODIFIED:${stamp(e.updated)}`, `SUMMARY:${escape(e.title)}`, ...when, ...(e.yearly ? [everyYear(e.day)] : []), 'END:VEVENT'];
}

export function toIcs(events: readonly CalendarEvent[], { app, timeZone, feed }: CalendarInfo): string {
  // También cuenta el año en que se guardó: algo de 1990 que se repite sigue pasando hoy.
  const years = events.filter((e) => e.time !== null).flatMap((e) => [e.day, e.updated]).map((d) => Number(d.slice(0, 4)));
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${escape(app)}//ES`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    ...(feed ? [`X-WR-CALNAME:${escape(feed.name)}`, `X-WR-TIMEZONE:${timeZone}`, `REFRESH-INTERVAL;VALUE=DURATION:PT${feed.hours}H`, `X-PUBLISHED-TTL:PT${feed.hours}H`] : []),
    ...(years.length ? zone(timeZone, years) : []),
    ...events.flatMap((e) => event(e, timeZone)),
    'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}
