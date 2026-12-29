import type { Instant, LocalDate } from './model.ts';

export type Grant = '30d' | '1y';
/** Desde hoy o, si ya tiene acceso, desde donde termina: extender nunca acorta. */
export function grantUntil(now: Instant, until: Instant | null, grant: Grant): Instant {
  const from = new Date(until && until > now ? until : now);
  if (grant === '30d') from.setUTCDate(from.getUTCDate() + 30);
  else from.setUTCFullYear(from.getUTCFullYear() + 1);
  return from.toISOString();
}
/** Una fecha elegida vale hasta que termina ese día en el lugar de quien la elige. null: no es una fecha. */
export function endOfDay(day: LocalDate): Instant | null {
  const at = new Date(`${day}T23:59:59`);
  return Number.isNaN(at.getTime()) ? null : at.toISOString();
}

export interface Access {
  source: 'hotmart' | 'app_store' | 'google_play' | 'manual';
  kind: 'one_time' | 'subscription';
  state: 'active' | 'past_due' | 'canceled' | 'revoked';
  valid_until: Instant | null;
  ref: string;
  /** null: compró dentro de la app; las tiendas no dicen el correo. */
  buyer: string | null;
}
export type AccessState = Access['state'] | 'ended';
/** Cómo está de verdad: con la fecha pasada, ya terminó aunque nadie lo haya cerrado. */
export const accessState = ({ state, valid_until }: Pick<Access, 'state' | 'valid_until'>, now: Instant): AccessState =>
  state !== 'revoked' && valid_until !== null && Date.parse(valid_until) <= Date.parse(now) ? 'ended' : state;
