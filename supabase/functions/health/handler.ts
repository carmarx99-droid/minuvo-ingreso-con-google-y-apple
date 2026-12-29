// Dice si lo que se configura en el panel ya está listo. No guarda ni cambia nada.
// `?app=dirección`: ¿Supabase devuelve ahí a quien entra con Google, Apple o el enlace del correo? Si no, lo llevaría a otra parte.
// Con la sesión de quien administra, además dice cómo está el aviso de compras de Hotmart.
import { APP_ID } from '../../../src/config/brand.ts';

export interface Env {
  url: string;
  log: (line: string) => void;
}
export interface Health {
  /** null: no se pudo saber. */
  returns: boolean | null;
  /** Solo para quien administra. `no_token`: falta el Hottok. */
  hotmart?: 'ready' | 'no_token' | 'down';
  /** También solo para quien administra: a dónde va quien no trae una dirección permitida (Site URL). null: no se pudo saber. */
  site?: string | null;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey', 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' };
const LIFE = 5 * 60_000;
const wait = () => AbortSignal.timeout(8000);

/** La app de las tiendas vuelve a sí misma con esta dirección, no con una página. */
const DEEP = `${APP_ID}:`;
/** Dónde termina una dirección, sin lo que le agregan. `origin` no sirve para la de la app: ahí es «null». */
const bare = ({ protocol, host, pathname }: URL) => `${protocol}//${host}${pathname}`;

/** Una página web, o la app de las tiendas, sin claves en la dirección ni nada después de la carpeta. */
function page(text: string | null): string | null {
  if (!text || text.length > 300 || !URL.canParse(text)) return null;
  const { protocol, username, password, search, hash, href } = new URL(text);
  return (/^https?:$/.test(protocol) || protocol === DEEP) && !username && !password && !search && !hash ? href : null;
}

export function createHandler({ url, log }: Env) {
  /** Lo que ya se confirmó. Un «no» no se guarda: se corrige en el panel y debe verse al momento. */
  const known = new Map<string, number>();

  /** Usa un código inventado: Supabase lo rechaza y, al hacerlo, muestra a dónde mandaría a la persona. */
  async function lands(app?: string): Promise<string | null> {
    try {
      const answer = await fetch(`${url}/auth/v1/verify?${new URLSearchParams({ token: 'x', type: 'signup', ...(app ? { redirect_to: app } : {}) })}`, { redirect: 'manual', signal: wait() });
      await answer.body?.cancel();
      const to = answer.headers.get('location');
      if (!to || !URL.canParse(to)) return null;
      return bare(new URL(to));
    } catch {
      return null;
    }
  }
  async function returns(app: string): Promise<boolean | null> {
    if ((known.get(app) ?? 0) > Date.now()) return true;
    const there = await lands(app);
    if (there === null) return null;
    if (there !== app) return false;
    if (known.size > 100) known.clear();
    known.set(app, Date.now() + LIFE);
    return true;
  }
  async function admin(session: string, key: string): Promise<boolean> {
    if (!/^Bearer \S+$/i.test(session) || !key) return false;
    const answer = await fetch(`${url}/rest/v1/rpc/i_am_admin`, { method: 'POST', body: '{}', headers: { apikey: key, Authorization: session, 'Content-Type': 'application/json' }, signal: wait() });
    return answer.ok && (await answer.json()) === true;
  }
  /** Un aviso sin la clave: con todo listo lo rechaza (401); sin Hottok responde que falta (503). */
  async function hotmart(): Promise<NonNullable<Health['hotmart']>> {
    try {
      const { status, body } = await fetch(`${url}/functions/v1/hotmart`, { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' }, signal: wait() });
      await body?.cancel();
      return status === 401 ? 'ready' : status === 503 ? 'no_token' : 'down';
    } catch {
      return 'down';
    }
  }

  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET') return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: CORS });
    const app = page(new URL(req.url).searchParams.get('app'));
    if (!app) return Response.json({ error: 'invalid' }, { status: 400, headers: CORS });
    const [back, staff] = await Promise.all([
      returns(app),
      admin(req.headers.get('authorization') ?? '', req.headers.get('apikey') ?? '').catch(() => { log('health: no se pudo preguntar si administra'); return false; }),
    ]);
    const body: Health = { returns: back };
    if (staff) [body.hotmart, body.site] = await Promise.all([hotmart(), lands()]);
    return Response.json(body, { headers: { ...CORS, 'Cache-Control': 'no-store' } });
  };
}
