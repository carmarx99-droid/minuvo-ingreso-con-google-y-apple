import { addDays } from './dates.ts';
import type { LocalDate } from './model.ts';

/** Sin notificaciones: la persona ata sus 2 minutos a algo que ya hace, y su calendario le avisa. */
export const ANCHORS = { breakfast: '07:00', lunch: '13:00', home: '18:30', dinner: '20:30' } as const;
export type AnchorId = keyof typeof ANCHORS;
export const isAnchor = (v: unknown): v is AnchorId => typeof v === 'string' && Object.hasOwn(ANCHORS, v);

/** Los avisos que la persona encendió en la app de las tiendas. */
export interface Alerts {
  /** Después de qué, cada día. */
  daily: AnchorId | null;
  /** Al terminar una sesión con la app cerrada. */
  timer: boolean;
}
export function readAlerts(raw: unknown): Alerts {
  const a = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Alerts, unknown>>;
  return { daily: isAnchor(a.daily) ? a.daily : null, timer: a.timer === true };
}

const stamp = (day: LocalDate, time: string) => `${day.replaceAll('-', '')}T${time.replace(':', '')}00`;

/** Google Calendar abre el evento ya armado, repetido cada día desde mañana. La hora es la del teléfono. */
export function googleReminder(anchor: AnchorId, today: LocalDate, title: string, details: string): string {
  const start = stamp(addDays(today, 1), ANCHORS[anchor]);
  const query = new URLSearchParams({ action: 'TEMPLATE', text: title, details, dates: `${start}/${start}`, recur: 'RRULE:FREQ=DAILY' });
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

/** El iPhone no entiende el enlace de Google: para él, el sitio publica un archivo de calendario por cada hora. */
export const icsFile = (anchor: AnchorId): string => `aviso-${ANCHORS[anchor].replace(':', '')}.ics`;

const clean = (text: string) => text.replace(/[\\;,]/g, '\\$&').replaceAll('\n', '\\n');
export function dailyIcs(anchor: AnchorId, from: LocalDate, title: string, details: string, domain: string): string {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${domain}//ES`,
    'BEGIN:VEVENT', `UID:${icsFile(anchor)}@${domain}`, `DTSTAMP:${stamp(from, '00:00')}Z`, `DTSTART:${stamp(from, ANCHORS[anchor])}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
    `SUMMARY:${clean(title)}`, `DESCRIPTION:${clean(details)}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
