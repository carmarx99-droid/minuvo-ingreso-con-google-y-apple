import type { Instant } from './model.ts';
import { activeModules, type ModuleId, type ModulePrefs } from './modules.ts';

/** Lo que nunca se cobra: Hoy entero, el temporizador, Respira, un camino a la vez (`mayStart`) y el resumen para compartir. Tareas, hábitos, copia y cuenta no son módulos: también son gratis. */
export const FREE: ReadonlySet<ModuleId> = new Set(['coach', 'mission', 'closing', 'inbox', 'timer', 'breathe', 'paths', 'recap']);

/** Lo que el servidor dice de una compra. Se guarda en el teléfono para que sirva sin internet. */
export interface Plan {
  source: 'hotmart' | 'app_store' | 'google_play' | 'manual';
  kind: 'one_time' | 'subscription';
  state: 'active' | 'past_due' | 'canceled' | 'revoked';
  /** null: para siempre. */
  valid_until: Instant | null;
  /** Próximo cobro; solo si la suscripción está al día. */
  renews_at: Instant | null;
}
const isOneOf = <T extends string>(options: readonly T[], v: unknown): v is T => (options as readonly unknown[]).includes(v);
const moment = (v: unknown): Instant | null => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

/** Tolera un dato de otra versión: si algo no cuadra, no hay plan. */
export function readPlan(raw: unknown): Plan | null {
  const r = raw as Partial<Record<keyof Plan, unknown>> | null;
  if (typeof r !== 'object' || r === null) return null;
  if (!isOneOf(['hotmart', 'app_store', 'google_play', 'manual'], r.source) || !isOneOf(['one_time', 'subscription'], r.kind) || !isOneOf(['active', 'past_due', 'canceled', 'revoked'], r.state)) return null;
  const valid_until = moment(r.valid_until);
  if (r.valid_until != null && !valid_until) return null;
  return { source: r.source, kind: r.kind, state: r.state, valid_until, renews_at: moment(r.renews_at) };
}
/** Cancelada o con un cobro pendiente sigue abierta hasta la fecha pagada. */
export const isOpen = (plan: Plan | null, now: Instant): boolean =>
  plan !== null && plan.state !== 'revoked' && (plan.valid_until === null || plan.valid_until > now);

/** Entre lo que dice la cuenta y lo que dice la tienda de este teléfono, vale lo que dure más. */
export function bestPlan(a: Plan | null, b: Plan | null, now: Instant): Plan | null {
  if (!a || !b) return a ?? b;
  if (isOpen(a, now) !== isOpen(b, now)) return isOpen(a, now) ? a : b;
  if (a.valid_until === null || b.valid_until === null) return a.valid_until === null ? a : b;
  return b.valid_until > a.valid_until ? b : a;
}

/** Lo que el servidor solo da con una compra: la semana de regalo no lo abre. Crear salas tampoco, y lo decide `plus`. */
export const NOT_IN_GIFT: ReadonlySet<ModuleId> = new Set(['connectors']);

/** Los módulos que se ven. Sin Plus, los demás se esconden y su contenido se conserva, como al apagarlos. */
export function openModules(prefs: ModulePrefs, locked: boolean, gifted = false): ReadonlySet<ModuleId> {
  const on = activeModules(prefs);
  if (locked) return new Set([...on].filter((id) => FREE.has(id)));
  return gifted ? new Set([...on].filter((id) => !NOT_IN_GIFT.has(id))) : on;
}

/** Gratis hay un camino en marcha a la vez; terminarlo o dejarlo para después abre lugar para otro. Con Plus, los que quiera. */
export const mayStart = (active: readonly { id: string | null }[], id: string | null, locked: boolean): boolean =>
  !locked || active.every((p) => p.id !== null && p.id === id);
