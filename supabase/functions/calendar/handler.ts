// Entrega el calendario de una persona a la app de calendario que tenga su enlace. Un calendario no puede iniciar
// sesión: la llave que va en la dirección es el único permiso, así que aquí solo salen títulos, fechas y horas.
import { APP_NAME } from '../../../src/config/brand.ts';
import { toIcs, type CalendarEvent } from '../../../src/domain/ics.ts';

export interface Env {
  url: string;
  /** Clave del servidor. Supabase la pone sola. */
  secret: string;
  log: (line: string) => void;
}
interface Feed {
  zone: string | null;
  events: (CalendarEvent & { kind: 'date' | 'task' | 'goal' })[];
}
/** Cada cuánto se le pide al calendario que vuelva a mirar. Google decide por su cuenta. */
const HOURS = 6;

/** La zona de la persona, si este servidor la conoce. */
const known = (zone: string | null): string => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone ?? 'UTC' });
    return zone ?? 'UTC';
  } catch {
    return 'UTC';
  }
};
/** Un año de cinco cifras no debe dejar a la persona sin calendario. */
const usual = (e: CalendarEvent) => /^\d{4}-\d\d-\d\d$/.test(e.day);

export function createHandler({ url, secret, log }: Env) {
  const reply = (status: number, text: string, headers: Record<string, string> = {}) =>
    new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers } });

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return reply(405, 'Solo se puede leer.', { Allow: 'GET, HEAD' });
    const token = /\/([0-9a-f]{64})(?:\.ics)?$/.exec(new URL(req.url).pathname)?.[1];
    if (!token) return reply(404, 'Este calendario no existe.');
    try {
      const answer = await fetch(`${url}/rest/v1/rpc/calendar_feed`, {
        method: 'POST', signal: AbortSignal.timeout(20_000), body: JSON.stringify({ token }),
        headers: { apikey: secret, 'Content-Type': 'application/json', ...(secret.startsWith('eyJ') ? { Authorization: `Bearer ${secret}` } : {}) },
      });
      if (!answer.ok) throw new Error(`base ${answer.status}`);
      const feed = (await answer.json()) as Feed | null;
      if (!feed) return reply(404, 'Este calendario ya no existe. Copia el enlace nuevo desde la app.');
      const events = feed.events.filter(usual).map((e) => (e.kind === 'goal' ? { ...e, title: `Meta: ${e.title}` } : e));
      const text = toIcs(events, { app: APP_NAME, timeZone: known(feed.zone), feed: { name: APP_NAME, hours: HOURS } });
      return reply(200, req.method === 'HEAD' ? '' : text, {
        'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `inline; filename="${APP_NAME.toLowerCase()}.ics"`, 'Cache-Control': 'private, max-age=900',
      });
    } catch (error) {
      // Nunca la llave ni un título. Con un error temporal, el calendario conserva lo que ya tenía.
      log(`calendar: falló: ${error instanceof Error ? error.message : 'error'}`);
      return reply(503, 'Intenta más tarde.', { 'Retry-After': '600' });
    }
  };
}
