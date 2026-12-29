import { AuthError, GoTrueClient, isAuthRetryableFetchError } from '@supabase/auth-js';
import { SESSION_KEY } from './session.ts';
import type { HookRow } from './db.ts';
import type { Account, Page, Refused, Remote } from './sync.ts';

export type Problem =
  /** No hubo red. */
  | 'offline'
  /** La sesión terminó: hay que entrar otra vez. */
  | 'session'
  /** El código no sirve o venció. */
  | 'code'
  | 'email'
  /** El servicio de correo todavía no puede escribirle a esa dirección. */
  | 'invited'
  /** Pidió varios códigos seguidos. */
  | 'wait'
  /** El servicio de correo llegó a su tope de la hora, para todos. */
  | 'limit'
  | 'server';
export class CloudError extends Error {
  constructor(readonly problem: Problem) {
    super(problem);
  }
}

const BY_CODE: Record<string, Problem> = {
  otp_expired: 'code', invalid_credentials: 'code', validation_failed: 'email', email_address_invalid: 'email',
  email_address_not_authorized: 'invited', over_email_send_rate_limit: 'wait', over_request_rate_limit: 'wait',
};
function fail(error: unknown): never {
  if (error instanceof CloudError) throw error;
  if (isAuthRetryableFetchError(error) || error instanceof TypeError || error instanceof DOMException) throw new CloudError('offline');
  // El mismo código sirve para los dos topes; solo el de la persona dice cuántos segundos faltan.
  if (error instanceof AuthError && error.code === 'over_email_send_rate_limit' && !/\d+ seconds?/.test(error.message)) throw new CloudError('limit');
  if (error instanceof AuthError) throw new CloudError(BY_CODE[error.code ?? ''] ?? (error.status === 429 ? 'wait' : 'server'));
  throw new CloudError('server');
}

/** Cómo terminó un envío al webhook. `status` es lo que respondió el servicio; 0: no respondió. */
export interface Relayed {
  result: 'sent' | 'failed' | 'off' | 'plan' | 'limit';
  status?: number;
}
/** Los servicios que se conectan dando permiso en su propia página. */
export type LinkKind = 'google' | 'outlook' | 'notion';
/** ok: al día. more: falta otra parte. busy: lo hace otro teléfono. retry: el servicio no pudo ahora. lost: hay que conectar de nuevo. */
export type Linked = 'ok' | 'more' | 'busy' | 'retry' | 'lost' | 'off' | 'plan';
export interface LinkReply {
  result: Linked;
  /** A dónde ir a dar el permiso. Solo los servicios disponibles; cada dirección sirve una vez y media hora. */
  doors?: Partial<Record<LinkKind, string>>;
  calendars?: Partial<Record<LinkKind, Linked>>;
}
type LinkOrder = { do: 'doors' } | { do: 'sync' } | { do: 'stop'; kind: LinkKind } | { do: 'note'; id: string; title: string; text: string };
/** Lo que el servidor sabe de la cuenta: qué autorizó, con qué texto, y si administra. */
export interface Standing {
  data: boolean;
  version: string | null;
  sensitive: boolean | null;
  admin: boolean;
}

export interface Tokens {
  access_token: string;
  refresh_token: string;
}

const RELAY = 'functions/v1/relay';
/** Habla con Supabase. Se carga solo cuando hace falta una cuenta. */
export function openCloud({ url, key }: { url: string; key: string }) {
  const service = { url: `${url}/auth/v1`, headers: { apikey: key }, detectSessionInUrl: false, flowType: 'implicit' } as const;
  const auth = new GoTrueClient({ ...service, storageKey: SESSION_KEY, storage: localStorage, persistSession: true, autoRefreshToken: true });
  const person = (user: { id: string; email?: string | undefined } | null | undefined): Account | null => (user ? { id: user.id, email: user.email ?? '' } : null);

  /** Sin señal, renovar la sesión puede quedarse esperando: aquí se corta. */
  const session = () => {
    if (!navigator.onLine) throw new CloudError('offline');
    return Promise.race([auth.getSession(), new Promise<never>((_, stop) => { setTimeout(() => stop(new CloudError('offline')), 35_000); })]);
  };
  /** Con la sesión de este teléfono o, si se da, con otra. */
  const call = <T>(name: string, body: object, other?: string) => ask<T>(`rest/v1/rpc/${name}`, body, other);
  async function ask<T>(path: string, body: object, other?: string, patience = 30_000): Promise<T> {
    try {
      const { data, error } = other ? { data: { session: { access_token: other } }, error: null } : await session();
      if (error) throw error;
      if (!data.session) throw new CloudError('session');
      const reply = await fetch(`${url}/${path}`, {
        method: 'POST', signal: AbortSignal.timeout(patience), body: JSON.stringify(body), keepalive: path === RELAY, // termina aunque se cierre la app
        headers: { apikey: key, Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
      });
      if (reply.status === 401) throw new CloudError('session');
      if (!reply.ok) throw new CloudError('server');
      return (reply.status === 204 ? undefined : await reply.json()) as T;
    } catch (error) {
      return fail(error);
    }
  }
  const remote: Remote = {
    push: (changes) => call<Refused[]>('push_changes', { changes }),
    pull: (since) => call<Page>('pull_changes', { since }),
  };

  async function open(tokens: Tokens): Promise<Account> {
    const { data, error } = await auth.setSession(tokens);
    if (error) throw error;
    return person(data.user) ?? fail(null);
  }

  /** El código, o el enlace pegado si el correo solo trae uno. */
  const proof = (email: string, text: string) => {
    const hash = /[?&]token(?:_hash)?=([^&\s]+)/.exec(text)?.[1];
    return hash ? { token_hash: decodeURIComponent(hash), type: 'email' as const } : { email, token: text.replace(/\D/g, ''), type: 'email' as const };
  };

  return {
    ...remote,
    /** Cualquier función del servidor con la sesión de este teléfono. El servidor decide si puede. */
    call: <T>(name: string, body: object = {}) => call<T>(name, body),
    standing: () => call<Standing>('my_account', {}),
    giveConsent: (version: string) => call<void>('give_consent', { version_: version }),
    /** Retirarlo borra de la nube el ánimo, la energía, las notas y las revisiones. */
    setSensitive: (on: boolean, version: string) => call<void>('set_sensitive', { on_: on, version_: version }),
    /** La sesión vigente, para las funciones que no pasan por la base. */
    token: async (): Promise<string | null> => (await session()).data.session?.access_token ?? null,
    /** null si nunca compró. */
    plan: () => call<unknown>('my_plan', {}),
    /** null si nunca encendió ninguno. */
    connectors: () => call<unknown>('my_connectors', {}),
    /** Encender da una llave nueva y corta la anterior. Devuelve la llave, o null al apagar. */
    setFeed: (on: boolean) => call<string | null>('set_feed', { on_: on }),
    setHook: (hook: string | null, on: boolean) => call<void>('set_hook', { url: hook, on_: on }),
    relay: ({ ready_at: _, attempts: __, ...event }: HookRow | (Omit<HookRow, 'event'> & { event: 'test' })) => ask<Relayed>(RELAY, event),
    /** Google, Outlook y Notion, por la función `connect`. Las llaves de esos servicios nunca llegan aquí. */
    link: (order: LinkOrder) => ask<LinkReply>('functions/v1/connect', order, undefined, 90_000),
    onLost: (tell: () => void) => { auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') tell(); }); },
    /** `back`: a dónde lleva el enlace que puede traer el correo. Sin él, Supabase usaría la dirección general del proyecto. */
    sendCode: async (email: string, back: string): Promise<void> => {
      const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back } });
      if (error) fail(error);
    },
    enter: async (email: string, text: string): Promise<Account> => {
      const { data, error } = await auth.verifyOtp(proof(email, text));
      if (error) fail(error);
      return person(data.user) ?? fail(null);
    },
    /** Cambia por una sesión el código de un solo uso que devolvió Google o Apple. Sin el secreto de quien salió, no sirve. */
    exchange: async (code: string, verifier: string): Promise<Account> => {
      try {
        const reply = await fetch(`${service.url}/token?grant_type=pkce`, {
          method: 'POST', signal: AbortSignal.timeout(30_000), body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
          headers: { apikey: key, 'Content-Type': 'application/json' },
        });
        if (!reply.ok) throw new CloudError('server');
        return await open((await reply.json()) as Tokens);
      } catch (error) {
        return fail(error);
      }
    },
    /** Entra con lo que firmó Apple en su propia hoja del iPhone. */
    vouch: async (provider: 'apple', token: string, nonce: string): Promise<Account> => {
      const { data, error } = await auth.signInWithIdToken({ provider, token, nonce });
      if (error) fail(error);
      return person(data.user) ?? fail(null);
    },
    withApple: async (): Promise<boolean> => (await auth.getUser()).data.user?.identities?.some((i) => i.provider === 'apple') === true,
    /** La función `store` mira en la tienda lo que compró esta cuenta y lo anota. Con `apple` o al borrar, además corta lo que quede allá. */
    store: (order: { do: 'check' } | { do: 'forget'; apple?: string }) => ask<{ apple?: boolean }>('functions/v1/store', order),
    /** Entra con lo que trajo el enlace del correo. */
    resume: (tokens: Tokens): Promise<Account> => open(tokens).catch(fail),
    /**
     * Trae a esta cuenta una compra hecha con otro correo. El código prueba que ese correo también es suyo:
     * entra con él un momento, aparte y sin guardarlo, y pide el permiso. Falso si ese correo no tiene compras.
     */
    takePurchase: async (email: string, text: string): Promise<boolean> => {
      const guest = new GoTrueClient({ ...service, storageKey: `${SESSION_KEY}.guest`, persistSession: false, autoRefreshToken: false });
      const { data, error } = await guest.verifyOtp(proof(email, text));
      if (error) fail(error);
      const permit = await call<string | null>('offer_purchase', {}, data.session?.access_token ?? fail(null));
      return permit !== null && call<boolean>('take_purchase', { token: permit });
    },
    /** Solo en este teléfono; los demás siguen dentro. */
    leave: async (): Promise<void> => { await auth.signOut({ scope: 'local' }); },
    deleteAccount: async (): Promise<void> => {
      await call('delete_account', {});
      await auth.signOut({ scope: 'local' });
    },
  };
}
export type Cloud = ReturnType<typeof openCloud>;
