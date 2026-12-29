// Lo comprado dentro de la app. RevenueCat avisa que algo cambió, o la app pide mirar; en los dos casos se le pregunta a RevenueCat
// cómo está hoy esa cuenta y la base lo anota. Nunca se cree lo que diga el aviso ni el teléfono. RevenueCat solo conoce un número de cuenta, sin correo.
import { read, same } from '../hotmart/handler.ts';

export interface Env {
  url: string;
  /** Clave del servidor. Supabase la pone sola. */
  secret: string;
  /** Clave secreta de RevenueCat, para preguntarle. */
  revenuecat: string;
  /** Lo que RevenueCat manda en `Authorization` con cada aviso. */
  hook: string;
  /** Para cortar el ingreso con Apple al borrar la cuenta. Sin ella, eso se hace a mano en los ajustes del iPhone. */
  apple?: AppleKey;
  log: (line: string) => void;
}
export interface AppleKey {
  /** El identificador de la app. */
  app: string;
  team: string;
  key: string;
  /** El archivo .p8 completo. */
  p8: string;
}
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' };
const ENTITLEMENT = 'plus';
const UID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const wait = () => AbortSignal.timeout(10_000);
type Fields = Record<string, unknown>;
const fields = (v: unknown): Fields => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : {});
const when = (v: unknown) => (typeof v === 'string' ? Date.parse(v) || 0 : 0);

export interface Bought {
  source: 'app_store' | 'google_play';
  state: 'active' | 'past_due' | 'canceled';
  until: string;
}
/** Lo que tiene abierto hoy según la respuesta de RevenueCat. null: nada, o algo que no salió de una tienda. */
export function bought(reply: unknown, now: number): Bought | null {
  const person = fields(fields(reply)['subscriber']);
  const it = fields(fields(person['entitlements'])[ENTITLEMENT]);
  const product = typeof it['product_identifier'] === 'string' ? it['product_identifier'] : '';
  const plans = fields(person['subscriptions']);
  const plan = fields(plans[product] ?? plans[Object.keys(plans).find((k) => k.startsWith(`${product}:`)) ?? '']);
  const source = plan['store'] === 'play_store' ? 'google_play' : plan['store'] === 'app_store' ? 'app_store' : null;
  const until = Math.max(when(it['expires_date']), when(it['grace_period_expires_date']));
  if (!product || !source || until <= now) return null;
  return { source, until: new Date(until).toISOString(), state: plan['billing_issues_detected_at'] ? 'past_due' : plan['unsubscribe_detected_at'] ? 'canceled' : 'active' };
}

const b64 = (data: string | ArrayBuffer) => btoa(typeof data === 'string' ? data : String.fromCharCode(...new Uint8Array(data))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
/** La firma con la que Apple reconoce a este servidor. Dura cinco minutos. */
async function signed({ app, team, key, p8 }: AppleKey, now: number): Promise<string> {
  const raw = Uint8Array.from(atob(p8.replace(/-----[^-]+-----|\\n|\s/g, '')), (c) => c.charCodeAt(0));
  const secret = await crypto.subtle.importKey('pkcs8', raw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const at = Math.floor(now / 1000);
  const text = `${b64(JSON.stringify({ alg: 'ES256', kid: key }))}.${b64(JSON.stringify({ iss: team, iat: at, exp: at + 300, aud: 'https://appleid.apple.com', sub: app }))}`;
  return `${text}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, secret, new TextEncoder().encode(text)))}`;
}

export function createHandler({ url, secret, revenuecat, hook, apple, log }: Env) {
  const reply = (status: number, body: object) => Response.json(body, { status, headers: CORS });
  const oops = (what: string, error: unknown) => { log(`store: ${what}: ${error instanceof Error ? error.message : 'error'}`); };
  const ask = (uid: string, method = 'GET') => fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`, { method, headers: { Authorization: `Bearer ${revenuecat}` }, signal: wait() });

  /** Pregunta cómo está y lo anota. */
  async function look(uid: string): Promise<void> {
    const asked = Date.now();
    const answer = await ask(uid);
    if (!answer.ok) throw new Error(`RevenueCat ${answer.status}`);
    const it = bought(await answer.json(), asked);
    const saved = await fetch(`${url}/rest/v1/rpc/store_access`, {
      method: 'POST', signal: wait(),
      body: JSON.stringify({ uid, source_: it?.source ?? null, state_: it?.state ?? null, until_: it?.until ?? null, asked: new Date(asked).toISOString() }),
      headers: { apikey: secret, 'Content-Type': 'application/json', ...(secret.startsWith('eyJ') ? { Authorization: `Bearer ${secret}` } : {}) },
    });
    if (!saved.ok) throw new Error(`base ${saved.status}`);
    await saved.body?.cancel();
  }
  async function who(req: Request): Promise<string | null> {
    const [session, key] = [req.headers.get('authorization') ?? '', req.headers.get('apikey') ?? ''];
    if (!/^Bearer \S+$/i.test(session) || !key) return null;
    const answer = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: session }, signal: wait() });
    if (!answer.ok) return null;
    const { id } = (await answer.json()) as { id?: unknown };
    return typeof id === 'string' && UID.test(id) ? id : null;
  }
  /** Le dice a Apple que esta persona ya no usa la app: deja de aparecer en «Iniciar sesión con Apple» de sus ajustes. */
  async function revoke(code: string): Promise<boolean> {
    if (!apple) return false;
    const client = { client_id: apple.app, client_secret: await signed(apple, Date.now()) };
    const send = (path: string, more: Record<string, string>) => fetch(`https://appleid.apple.com/auth/${path}`, { method: 'POST', body: new URLSearchParams({ ...client, ...more }), signal: wait() });
    const given = await send('token', { grant_type: 'authorization_code', code });
    if (!given.ok) throw new Error(`Apple ${given.status}`);
    const { refresh_token } = (await given.json()) as { refresh_token?: unknown };
    if (typeof refresh_token !== 'string') throw new Error('Apple no dio con qué cortar');
    const cut = await send('revoke', { token: refresh_token, token_type_hint: 'refresh_token' });
    await cut.body?.cancel();
    return cut.ok;
  }

  /** Un aviso puede hablar de varias cuentas: al restaurar en otra, una la pierde y la otra la gana. */
  async function warned(body: Fields): Promise<Response> {
    const event = fields(body['event']);
    const ids = [event['app_user_id'], event['original_app_user_id'], event['aliases'], event['transferred_from'], event['transferred_to']].flat();
    const people = [...new Set(ids.filter((id): id is string => typeof id === 'string' && UID.test(id)).map((id) => id.toLowerCase()))].slice(0, 10);
    try {
      await Promise.all(people.map(look));
      return reply(200, { result: people.length ? 'applied' : 'ignored' });
    } catch (error) {
      oops('aviso', error);
      return reply(500, { result: 'try_again' }); // RevenueCat lo envía otra vez
    }
  }
  async function forget(uid: string, code: unknown): Promise<Response> {
    const [cut, gone] = await Promise.allSettled([
      typeof code === 'string' && code.length > 0 && code.length < 2000 ? revoke(code) : Promise.resolve(false),
      revenuecat ? ask(uid, 'DELETE').then(async (r) => { await r.body?.cancel(); if (!r.ok && r.status !== 404) throw new Error(`RevenueCat ${r.status}`); }) : Promise.resolve(),
    ]);
    if (cut.status === 'rejected') oops('Apple', cut.reason);
    if (gone.status === 'rejected') oops('borrar', gone.reason);
    return reply(200, { apple: cut.status === 'fulfilled' && cut.value });
  }

  return async (req: Request): Promise<Response> => {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });
    const given = req.headers.get('authorization') ?? '';
    const fromStore = hook.length >= 20 && (await same(given.replace(/^Bearer /i, ''), hook));
    const uid = fromStore ? null : await who(req).catch(() => null);
    if (!fromStore && !uid) return reply(401, { error: 'unauthorized' });
    const text = await read(req);
    if (text === null) return reply(413, { error: 'too_large' });
    let body: Fields;
    try { body = fields(JSON.parse(text)); } catch { return reply(400, { error: 'invalid' }); }
    if (uid && body['do'] === 'forget') return forget(uid, body['apple']); // lo que falte configurar no impide borrar la cuenta
    if (!fromStore && body['do'] !== 'check') return reply(400, { error: 'invalid' });
    if (!revenuecat) {
      log('store: falta el secreto REVENUECAT_SECRET');
      return reply(503, { error: 'not_configured' });
    }
    if (!uid) return warned(body);
    try {
      await look(uid);
      return reply(200, {});
    } catch (error) {
      oops('mirar', error);
      return reply(502, { error: 'try_again' });
    }
  };
}
