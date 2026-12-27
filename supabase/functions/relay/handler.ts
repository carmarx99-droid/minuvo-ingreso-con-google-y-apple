// Envía un aviso al webhook de la persona. La app no lo hace directo: tendría que poder hablar con cualquier sitio,
// y muchos servicios no aceptan llamadas de un navegador. La sesión de la persona dice a qué dirección; la app no la elige.
import { APP_NAME } from '../../../src/config/brand.ts';
import { hookUrl } from '../../../src/domain/hook.ts';

export interface Env {
  url: string;
  log: (line: string) => void;
  /** Con qué se llama al servicio de afuera. Las pruebas ponen el suyo. */
  send?: typeof fetch;
}
/** sent: respondió bien. failed: no respondió o respondió con error. off, plan y limit: no se envió. */
export type RelayResult = 'sent' | 'failed' | 'off' | 'plan' | 'limit';

const MAX_BYTES = 4000;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' };
const text = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

interface Notice {
  app: string;
  id: string | null;
  event: string;
  date: string;
  name?: string;
  minutes?: number;
  /** Lo mismo en una frase, para mostrarlo tal cual. */
  text: string;
}
/** Solo pasan estos campos. Lo demás que venga se descarta. */
function read(raw: string): Notice | null {
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (typeof body !== 'object' || body === null) return null;
  const date = typeof body['date'] === 'string' && /^\d{4}-\d\d-\d\d$/.test(body['date']) ? body['date'] : null;
  if (!date) return null;
  const base = { app: APP_NAME, id: text(body['id'], 100), date };
  const name = text(body['name'], 200);
  const minutes = Number.isInteger(body['minutes']) ? Math.min(Math.max(body['minutes'] as number, 0), 1440) : 0;
  switch (body['event']) {
    case 'action_done':
      return name ? { ...base, event: 'action_done', name, text: `Hecho: ${name}` } : null;
    case 'focus_done':
      return { ...base, event: 'focus_done', ...(name ? { name } : {}), minutes, text: `Enfoque: ${minutes} min${name ? `, ${name}` : ''}` };
    case 'closing_saved':
      return { ...base, event: 'closing_saved', text: 'Cierre del día guardado' };
    case 'test':
      return { ...base, event: 'test', text: `Prueba de ${APP_NAME}. Si lees esto, el webhook funciona.` };
    default:
      return null;
  }
}

/** Discord pide su propio formato. Sin menciones: un título con @everyone no debe avisarle a nadie. */
const isDiscord = (to: URL) => /^(\w+\.)?discord(app)?\.com$/.test(to.hostname) && to.pathname.startsWith('/api/');
const wrap = (to: URL, notice: Notice) => (isDiscord(to) ? { content: notice.text, allowed_mentions: { parse: [] } } : notice);

export function createHandler({ url, log, send = fetch }: Env) {
  const reply = (status: number, body: { result: string; status?: number }) => Response.json(body, { status, headers: CORS });

  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return reply(405, { result: 'method_not_allowed' });
    const [session, key] = [req.headers.get('authorization') ?? '', req.headers.get('apikey') ?? ''];
    if (!/^Bearer \S+$/i.test(session) || !key) return reply(401, { result: 'session' });
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return reply(413, { result: 'too_large' });
    const raw = await req.text();
    const notice = raw.length <= MAX_BYTES ? read(raw) : null;
    if (!notice) return reply(400, { result: 'invalid' });

    let to: string | null;
    try {
      // Con la sesión de la persona, no con la clave del servidor: solo puede leer lo suyo.
      const answer = await fetch(`${url}/rest/v1/rpc/use_hook`, {
        method: 'POST', signal: AbortSignal.timeout(10_000), body: JSON.stringify({ test: notice.event === 'test' }), headers: { apikey: key, Authorization: session, 'Content-Type': 'application/json' },
      });
      if (answer.status === 401 || answer.status === 403) return reply(401, { result: 'session' });
      if (!answer.ok) throw new Error(`base ${answer.status}`);
      const hook = (await answer.json()) as { url?: string; stop?: string };
      if (hook.stop) return reply(200, { result: hook.stop });
      to = hookUrl(hook.url ?? '');
    } catch (error) {
      log(`relay: falló: ${error instanceof Error ? error.message : 'error'}`);
      return reply(503, { result: 'try_again' });
    }
    if (!to) return reply(200, { result: 'failed', status: 0 });

    const target = new URL(to);
    try {
      const answer = await send(target, {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), body: JSON.stringify(wrap(target, notice)), headers: { 'Content-Type': 'application/json' },
      });
      await answer.body?.cancel(); // lo que responda no se lee ni se devuelve
      return reply(200, { result: answer.ok ? 'sent' : 'failed', status: answer.status });
    } catch {
      return reply(200, { result: 'failed', status: 0 });
    }
  };
}
