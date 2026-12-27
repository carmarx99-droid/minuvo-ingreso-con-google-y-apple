// Este archivo no importa nada: lo usan la app y la función `relay` del servidor.

/** Lo que puede salir hacia el webhook de la persona. Nunca ánimo, energía, notas ni respuestas. */
export type HookEvent =
  | { event: 'action_done'; name: string; date: string }
  | { event: 'focus_done'; name: string | null; minutes: number; date: string }
  | { event: 'closing_saved'; date: string };

export const HOOK_MAX = 500;
/** Más viejo que esto ya no se envía: una automatización de hace una semana sorprende más de lo que ayuda. */
export const HOOK_DAYS = 3;
/** Espera antes de enviar. Es lo que dura el aviso con Deshacer. */
export const HOOK_WAIT = 8000;

/** Una dirección pública con https, sin clave adentro ni puerto raro. El servidor lo comprueba otra vez. */
export function hookUrl(text: string): string | null {
  const raw = text.trim();
  if (raw.length > HOOK_MAX || !/^https:\/\//i.test(raw) || !URL.canParse(raw)) return null;
  const { hostname, port, username, password } = new URL(raw);
  const named = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/i.test(hostname);
  return named && !/\.(local|localhost|internal|lan|home|arpa|test|invalid)$/i.test(hostname) && !port && !username && !password ? raw.replace(/^https/i, 'https') : null;
}

/** Los que ya se pueden enviar y los que se dejan caer. El resto espera. */
export function sortHooks<T extends { ready_at: string }>(waiting: readonly T[], now: string): { ready: T[]; old: T[] } {
  const limit = new Date(Date.parse(now) - HOOK_DAYS * 86_400_000).toISOString();
  return { ready: waiting.filter((w) => w.ready_at <= now && w.ready_at >= limit).sort((a, b) => (a.ready_at < b.ready_at ? -1 : 1)), old: waiting.filter((w) => w.ready_at < limit) };
}
