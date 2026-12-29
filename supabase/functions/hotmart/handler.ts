// Recibe los avisos de Hotmart (webhook 2.0.0). Comprueba que vengan de Hotmart, descarta los datos personales
// que no hacen falta y le pasa el resto a la base, que decide. Sin dependencias: corre igual en Deno y en las pruebas.

export interface Env {
  /** El Hottok de la cuenta de Hotmart. Vive solo en los secretos de Supabase. */
  hottok: string;
  url: string;
  /** Clave del servidor. Supabase la pone sola. */
  secret: string;
  log: (line: string) => void;
}

/** Los que cambian un acceso. Los demás (carrito, boleto, módulos vistos) se responden y no se guardan. */
const USED = new Set([
  'PURCHASE_APPROVED', 'PURCHASE_COMPLETE', 'PURCHASE_CANCELED', 'PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_PROTEST', 'PURCHASE_DELAYED',
  'SUBSCRIPTION_CANCELLATION', 'SWITCH_PLAN', 'UPDATE_SUBSCRIPTION_CHARGE_DATE',
]);
const MAX_BYTES = 200_000;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Shape = true | { [key: string]: Shape };
const isObject = (v: unknown): v is Record<string, Json> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Lo único que se guarda. El documento, la dirección, el teléfono y el nombre de quien compra no pasan de aquí. */
const PLAN: Shape = { id: true, name: true, current: true, offer: { code: true, key: true } };
const KEEP: Shape = {
  id: true, event: true, creation_date: true, version: true,
  data: {
    product: { id: true, name: true },
    buyer: { email: true },
    purchase: {
      transaction: true, status: true, approved_date: true, date_next_charge: true, recurrence_number: true,
      offer: { code: true }, price: { value: true, currency_value: true }, payment: { type: true },
    },
    subscription: { status: true, subscriber_code: true, date_next_charge: true, subscriber: { code: true }, user: { email: true }, product: { id: true, name: true }, plan: PLAN },
    subscriber: { code: true, email: true },
    plans: PLAN, plan: PLAN,
    date_next_charge: true, cancellation_date: true, switch_plan_date: true,
  },
};
function keep(value: Json, shape: Shape): Json | undefined {
  if (shape === true) return typeof value === 'object' ? undefined : value;
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => keep(v, shape) ?? null);
  if (!isObject(value)) return undefined;
  const out: Record<string, Json> = {};
  for (const [key, inner] of Object.entries(shape)) {
    const kept = Object.hasOwn(value, key) ? keep(value[key]!, inner) : undefined;
    if (kept !== undefined) out[key] = kept;
  }
  return out;
}

/** Compara sin que el tiempo de respuesta revele cuántas letras acertaron. */
export async function same(a: string, b: string): Promise<boolean> {
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]!), 0) === 0;
}

/** Lee hasta el límite, aunque el encabezado mienta sobre el tamaño. */
export async function read(req: Request): Promise<string | null> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES || !req.body) return null;
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of req.body) {
    size += part.byteLength;
    if (size > MAX_BYTES) return null;
    parts.push(part);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.byteLength;
  }
  return new TextDecoder().decode(all);
}

function parse(text: string): Record<string, Json> | null {
  try {
    const event = JSON.parse(text) as unknown;
    if (!isObject(event) || !isObject(event['data'])) return null;
    const { id, event: name, creation_date, version } = event;
    const ok = typeof id === 'string' && id.length > 0 && id.length <= 200 && typeof name === 'string' && version === '2.0.0'
      && (typeof creation_date === 'number' || typeof creation_date === 'string') && /^\d{11,}$|^\d{4}-\d\d-\d\dT/.test(String(creation_date));
    return ok ? event : null;
  } catch {
    return null;
  }
}

export function createHandler({ hottok, url, secret, log }: Env) {
  const reply = (status: number, result: string) => Response.json({ result }, { status });

  return async (req: Request): Promise<Response> => {
    if (req.method !== 'POST') return reply(405, 'method_not_allowed');
    // Sin Hottok configurado no se acepta nada: ni siquiera un aviso sin Hottok.
    if (hottok.length < 10) {
      log('hotmart: falta el secreto HOTMART_HOTTOK');
      return reply(503, 'not_configured');
    }
    if (!(await same(req.headers.get('x-hotmart-hottok') ?? '', hottok))) return reply(401, 'unauthorized');

    const text = await read(req);
    if (text === null) return reply(413, 'too_large');
    const event = parse(text);
    if (!event) return reply(400, 'invalid');
    const name = event['event'] as string;
    const id = event['id'] as string;
    if (!USED.has(name)) return reply(200, 'ignored');

    try {
      const answer = await fetch(`${url}/rest/v1/rpc/process_hotmart_event`, {
        method: 'POST', signal: AbortSignal.timeout(20_000), body: JSON.stringify({ p: keep(event, KEEP) }),
        // Las claves nuevas van solo en `apikey`; la antigua es un JWT y también va en `Authorization`.
        headers: { apikey: secret, 'Content-Type': 'application/json', ...(secret.startsWith('eyJ') ? { Authorization: `Bearer ${secret}` } : {}) },
      });
      if (!answer.ok) throw new Error(`base ${answer.status}`);
      const outcome = (await answer.json()) as string;
      // Sin correos ni nombres: el identificador basta para buscarlo en la tabla.
      if (outcome === 'review' || outcome === 'unknown_offer') log(`hotmart: ${name} ${id} ${outcome}`);
      return reply(200, outcome);
    } catch (error) {
      log(`hotmart: ${name} ${id} falló: ${error instanceof Error ? error.message : 'error'}`);
      return reply(500, 'try_again'); // Hotmart lo envía otra vez
    }
  };
}
