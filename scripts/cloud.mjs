// Una nube local para las pruebas: Postgres, el servicio de cuentas y PostgREST de Supabase, sin Docker.
// Uso: node scripts/cloud.mjs [puerto]. Aplica supabase/migrations en una base vacía y la borra al salir.
// Los correos no salen: el último de cada dirección se lee en /_mail?to=correo
// «Google» es una página de mentira: pide un correo y devuelve a la app por el camino real del servicio de cuentas.
// Google Calendar, Outlook y Notion son de mentira (supabase/tests/services.ts): lo que hay en ellos se lee en /_links, y /_links?quita=google retira el permiso.
// Los webhooks tampoco: lo enviado a cada dirección se lee en /_hooks?to=dirección. Una que termine en /falla responde 500.
import { execFileSync, spawn } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { chmodSync, chownSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { createServer as tcp } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createHandler as calendar } from '../supabase/functions/calendar/handler.ts';
import { createHandler as connect } from '../supabase/functions/connect/handler.ts';
import { createHandler as health } from '../supabase/functions/health/handler.ts';
import { createHandler as hotmart } from '../supabase/functions/hotmart/handler.ts';
import { createHandler as relay } from '../supabase/functions/relay/handler.ts';
import { createHandler as store } from '../supabase/functions/store/handler.ts';
import { FAKE_KEYS, fakeServices } from '../supabase/tests/services.ts';

const ROOT = join(import.meta.dirname, '..');
const PORT = Number(process.argv[2] ?? 54321);
const [PG, AUTH, REST, SMTP] = [PORT + 1, PORT + 2, PORT + 3, PORT + 4];
/** Pública, como la de verdad. */
export const KEY = 'sb_publishable_local';
/** Lo que en la nube de verdad es secreto. Aquí solo sirve contra esta base, que se borra al salir. */
const SECRET_KEY = 'sb_secret_local';
export const HOTTOK = 'hottok-local-de-prueba';
const SECRET = createHash('sha256').update('solo para pruebas locales').digest('hex');

const CACHE = join(ROOT, 'node_modules/.cache/cloud');
/** Versiones fijas, con su huella. Solo Linux x64; en otro sistema, `npx supabase start`. */
const PARTS = [
  { file: 'auth', from: 'https://github.com/supabase/auth/releases/download/v2.200.0/auth-v2.200.0-x86.tar.gz', sha: '84447339cac18d6932a2fb849e021056c9e0a8a74a65c433cde9af16851dafe1' },
  { file: 'postgrest', from: 'https://github.com/PostgREST/postgrest/releases/download/v16.8/postgrest-v16.8-linux-static-x86-64.tar.xz', sha: 'b71a3d14938c9539d04080d14ecfb21bf2ee010feb8f20261abd38eabcaf2fac' },
];
for (const { file, from, sha } of PARTS) {
  const dir = join(CACHE, sha.slice(0, 12));
  if (existsSync(join(dir, file))) continue;
  mkdirSync(dir, { recursive: true });
  const pack = join(dir, 'pack');
  execFileSync('curl', ['-fsSL', '-o', pack, from]);
  if (createHash('sha256').update(readFileSync(pack)).digest('hex') !== sha) {
    rmSync(dir, { recursive: true });
    throw new Error(`${file}: la descarga no coincide con su huella`);
  }
  execFileSync('tar', ['-xf', pack, '-C', dir]);
}
const [authDir, restDir] = PARTS.map((p) => join(CACHE, p.sha.slice(0, 12)));

const pgBin = process.env['PG_BIN'] ?? readdirSync('/usr/lib/postgresql').sort((a, b) => Number(b) - Number(a)).map((v) => `/usr/lib/postgresql/${v}/bin`)[0];
const data = mkdtempSync(join(tmpdir(), 'cloud-'));
/** Postgres no corre como root: en un contenedor usa su propia cuenta. */
const who = process.getuid?.() === 0 ? { uid: Number(execFileSync('id', ['-u', 'postgres'])), gid: Number(execFileSync('id', ['-g', 'postgres'])) } : {};
if ('uid' in who) chownSync(data, who.uid, who.gid);
chmodSync(data, 0o700);

/** @type {import('node:child_process').ChildProcess[]} */
const children = [];
let closing = false;
const close = (code = 0) => {
  if (closing) return;
  closing = true;
  for (const c of children.toReversed()) c.kill(c.spawnfile.endsWith('/postgres') ? 'SIGQUIT' : 'SIGTERM');
  setTimeout(() => { rmSync(data, { recursive: true, force: true }); process.exit(code); }, 400);
};
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => close());
/** @param {string} file @param {string[]} args @param {import('node:child_process').SpawnOptions} [options] */
const run = (file, args, options) => {
  const child = spawn(file, args, { stdio: process.env['CLOUD_LOG'] ? 'inherit' : 'ignore', cwd: data, ...options });
  child.on('exit', (code) => { if (!closing) { process.stderr.write(`${file} se cerró (${code})\n`); close(1); } });
  children.push(child);
};
/** @param {() => unknown} check @param {string} name */
const until = async (check, name) => {
  for (let i = 0; i < 150; i++) {
    try { if (await check()) return; } catch { /* todavía no */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`${name} no arrancó`);
};
/** @param {string} text */
const sql = (text) => execFileSync(join(pgBin ?? '', 'psql'), ['-h', 'localhost', '-p', `${PG}`, '-U', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt'], { input: text, stdio: ['pipe', 'pipe', 'pipe'] }).toString();

execFileSync(join(pgBin ?? '', 'initdb'), ['-D', join(data, 'pg'), '-U', 'postgres', '-A', 'trust', '--locale=C.UTF-8', '-E', 'UTF8'], { ...who, stdio: 'ignore', cwd: data });
run(join(pgBin ?? '', 'postgres'), ['-D', join(data, 'pg'), '-p', `${PG}`, '-k', data, '-c', 'listen_addresses=localhost', '-c', 'fsync=off'], who);
await until(() => sql('select 1').trim() === '1', 'Postgres');
// Los mismos papeles y permisos por defecto que trae un proyecto de Supabase.
sql(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create role authenticator login noinherit; grant anon, authenticated, service_role to authenticator;
  create role supabase_auth_admin login createrole; alter role supabase_auth_admin set search_path = auth;
  create schema auth authorization supabase_auth_admin; grant create on database postgres to supabase_auth_admin;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  alter role authenticated set statement_timeout = '8s';`);

/** @type {Map<string, string>} */
const mail = new Map();
tcp((socket) => {
  let text = '';
  let to = '';
  let body = false;
  socket.on('error', () => undefined);
  const say = (/** @type {string} */ line) => socket.write(`${line}\r\n`);
  say('220 local');
  socket.on('data', (chunk) => {
    text += chunk.toString();
    for (;;) {
      const end = text.indexOf(body ? '\r\n.\r\n' : '\r\n');
      if (end < 0) return;
      const line = text.slice(0, end);
      text = text.slice(end + (body ? 5 : 2));
      if (body) {
        mail.set(to, Buffer.from(line.replaceAll('=\r\n', '').replace(/=([0-9A-F]{2})/g, (_, /** @type {string} */ hex) => String.fromCharCode(parseInt(hex, 16))), 'latin1').toString());
        body = false;
        say('250 ok');
      } else if (/^data/i.test(line)) {
        body = true;
        say('354 sigue');
      } else {
        to = /^rcpt to:<(.+?)>/i.exec(line)?.[1]?.toLowerCase() ?? to;
        say(/^quit/i.test(line) ? '221 adiós' : '250 ok');
      }
    }
  });
}).listen(SMTP, 'localhost');

const here = `http://localhost:${PORT}`;
/** Como hace Supabase: la clave secreta entra a la base con el papel del servidor. */
const b64 = (/** @type {object} */ o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const claims = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: 'service_role', exp: 4102444800 })}`;
const serviceToken = `${claims}.${createHmac('sha256', SECRET).update(claims).digest('base64url')}`;
const log = (/** @type {string} */ line) => { process.stderr.write(`${line}\n`); };
/** @type {Map<string, unknown[]>} */
const hooks = new Map();
const outside = fakeServices();
/** @type {Record<string, (req: Request) => Promise<Response>>} */
const functions = {
  hotmart: hotmart({ hottok: HOTTOK, url: here, secret: SECRET_KEY, log }),
  calendar: calendar({ url: here, secret: SECRET_KEY, log }),
  connect: connect({ url: here, secret: SECRET_KEY, done: 'http://localhost:4173/', keys: FAKE_KEYS, log, send: outside.send }),
  health: health({ url: here, log }),
  store: store({ url: here, secret: SECRET_KEY, revenuecat: '', hook: '', log }), // aquí no hay tiendas: solo lo que pasa sin ellas
  relay: relay({
    url: here, log,
    send: (to, init) => {
      const url = to instanceof Request ? to.url : String(to);
      hooks.set(url, [...(hooks.get(url) ?? []), JSON.parse(/** @type {string} */ (init?.body))]);
      return Promise.resolve(new Response(null, { status: url.endsWith('/falla') ? 500 : 200 }));
    },
  }),
};
const authEnv = {
  API_EXTERNAL_URL: `${here}/auth/v1`, GOTRUE_API_HOST: 'localhost', GOTRUE_API_PORT: `${AUTH}`, PORT: `${AUTH}`,
  GOTRUE_DB_DRIVER: 'postgres', DATABASE_URL: `postgres://supabase_auth_admin@localhost:${PG}/postgres?sslmode=disable`,
  GOTRUE_DB_MIGRATIONS_PATH: join(authDir ?? '', 'migrations'), GOTRUE_SITE_URL: 'http://localhost:4173', GOTRUE_DISABLE_SIGNUP: 'false',
  GOTRUE_JWT_SECRET: SECRET, GOTRUE_JWT_EXP: '3600', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated', GOTRUE_JWT_ADMIN_ROLES: 'service_role',
  GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'false', GOTRUE_MAILER_OTP_EXP: '3600', GOTRUE_MAILER_OTP_LENGTH: '6',
  GOTRUE_SMTP_HOST: 'localhost', GOTRUE_SMTP_PORT: `${SMTP}`, GOTRUE_SMTP_ADMIN_EMAIL: 'codigos@ejemplo.test', GOTRUE_SMTP_SENDER_NAME: 'App', GOTRUE_SMTP_MAX_FREQUENCY: '1s',
  GOTRUE_RATE_LIMIT_EMAIL_SENT: '1000', GOTRUE_RATE_LIMIT_VERIFY: '1000', GOTRUE_RATE_LIMIT_OTP: '1000', GOTRUE_RATE_LIMIT_TOKEN_REFRESH: '1000',
  GOTRUE_MAILER_TEMPLATES_CONFIRMATION: `${here}/_template`, GOTRUE_MAILER_TEMPLATES_MAGIC_LINK: `${here}/_template`,
  GOTRUE_MAILER_URLPATHS_CONFIRMATION: '/auth/v1/verify', GOTRUE_MAILER_URLPATHS_RECOVERY: '/auth/v1/verify',
  GOTRUE_MAILER_SUBJECTS_CONFIRMATION: 'Tu código para entrar', GOTRUE_MAILER_SUBJECTS_MAGIC_LINK: 'Tu código para entrar',
  // El servicio de cuentas solo acepta direcciones propias en algunos proveedores: aquí Google es Keycloak con otro nombre.
  GOTRUE_EXTERNAL_KEYCLOAK_ENABLED: 'true', GOTRUE_EXTERNAL_KEYCLOAK_CLIENT_ID: 'local', GOTRUE_EXTERNAL_KEYCLOAK_SECRET: 'local',
  GOTRUE_EXTERNAL_KEYCLOAK_URL: `${here}/_google`, GOTRUE_EXTERNAL_KEYCLOAK_REDIRECT_URI: `${here}/auth/v1/callback`,
  GOTRUE_URI_ALLOW_LIST: 'http://localhost:4173/**,http://localhost:4174/**,app.minuvo://entrar',
  NO_PROXY: 'localhost', no_proxy: 'localhost', GOTRUE_LOG_LEVEL: 'warn',
};
/** La página donde la persona elige su cuenta, y lo que el servicio de cuentas pregunta después. */
const google = async (/** @type {import('node:http').IncomingMessage} */ req, /** @type {import('node:http').ServerResponse} */ res, /** @type {string} */ path, /** @type {URLSearchParams} */ query) => {
  const [state, back] = [query.get('state') ?? '', query.get('redirect_uri') ?? ''];
  if (path === 'auth')
    return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(`<h1>Elige una cuenta</h1><form action="ok"><input type="hidden" name="state" value="${state}"><input type="hidden" name="redirect_uri" value="${back}">
      <label>Correo <input name="email"></label><button>Continuar</button></form><a href="${back}?error=access_denied&state=${state}">Cancelar</a>`);
  if (path === 'ok') return res.writeHead(302, { Location: `${back}?code=${encodeURIComponent(query.get('email') ?? '')}&state=${state}` }).end();
  let body = '';
  for await (const part of req) body += part;
  const email = path === 'token' ? new URLSearchParams(body).get('code') : req.headers.authorization?.slice(7);
  return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(path === 'token'
    ? { access_token: email, token_type: 'bearer', expires_in: 3600 }
    : { sub: createHash('sha256').update(email ?? '').digest('hex').slice(0, 21), name: 'Persona de Prueba', email, email_verified: true }));
};
let ready = false;
createServer((req, res) => {
  const { pathname, searchParams, search } = new URL((req.url ?? '/').replace('provider=google', 'provider=keycloak'), here);
  const fn = functions[/^\/functions\/v1\/(\w+)/.exec(pathname)?.[1] ?? ''];
  if (fn) {
    const init = { method: req.method ?? 'GET', headers: /** @type {Record<string, string>} */ (req.headers) };
    const body = req.method === 'POST' ? { body: /** @type {ReadableStream} */ (Readable.toWeb(req)), duplex: /** @type {const} */ ('half') } : {};
    // En Supabase la función recibe la dirección sin «/functions/v1».
    return void fn(new Request(here + pathname.slice(13) + search, { ...init, ...body })).then(async (r) => res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text()));
  }
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] ?? '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
    return void res.writeHead(204).end();
  }
  if (pathname === '/_ready') return void res.writeHead(ready ? 200 : 503).end();
  if (pathname === '/_template') return void res.end(`${readFileSync(join(ROOT, 'supabase/templates/code.html'), 'utf8')}<a href="{{ .ConfirmationURL }}">enlace</a>`); // el enlace, como en el correo que Supabase trae de fábrica
  if (pathname === '/_mail') return void res.end(mail.get(searchParams.get('to')?.toLowerCase() ?? '') ?? '');
  if (pathname === '/_hooks') return void res.end(JSON.stringify(hooks.get(searchParams.get('to') ?? '') ?? []));
  if (pathname === '/_links') {
    const gone = /** @type {import('../supabase/functions/connect/services.ts').Kind | null} */ (searchParams.get('quita'));
    if (gone) outside.state.revoked.add(gone);
    return void res.end(JSON.stringify({ google: outside.events('google'), outlook: outside.events('outlook'), notion: [...outside.pages.values()], ended: outside.state.ended }));
  }
  if (pathname.startsWith('/_google/')) return void google(req, res, pathname.split('/').at(-1) ?? '', searchParams);
  // Google está activo y Apple no, para probar los dos casos.
  if (pathname === '/auth/v1/settings') return void res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"external":{"google":true,"apple":false,"email":true}}');
  const port = pathname.startsWith('/auth/v1/') ? AUTH : pathname.startsWith('/rest/v1/') ? REST : null;
  if (!port) return void res.writeHead(404).end();
  const server = req.headers['apikey'] === SECRET_KEY;
  // A estas llega el navegador, no la app: van sin clave, como en Supabase.
  const visit = pathname === '/auth/v1/authorize' || pathname === '/auth/v1/callback' || (pathname === '/auth/v1/verify' && req.method === 'GET');
  if (!server && !visit && req.headers['apikey'] !== KEY) return void res.writeHead(401).end('{"message":"Falta la clave"}');
  const { apikey: _, host: _h, ...headers } = req.headers;
  const to = request({ host: 'localhost', port, method: req.method, path: pathname.slice(8) + search, headers: server ? { ...headers, authorization: `Bearer ${serviceToken}` } : headers }, (reply) => {
    const { 'access-control-allow-origin': _o, ...rest } = reply.headers;
    res.writeHead(reply.statusCode ?? 502, rest);
    reply.pipe(res);
  });
  to.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(to);
}).listen(PORT, 'localhost');

const auth = join(authDir ?? '', 'auth');
execFileSync(auth, ['migrate'], { env: { ...process.env, ...authEnv }, cwd: data, stdio: process.env['CLOUD_LOG'] ? 'inherit' : 'ignore' });
run(auth, ['serve'], { env: { ...process.env, ...authEnv } });
for (const file of readdirSync(join(ROOT, 'supabase/migrations')).sort()) sql(readFileSync(join(ROOT, 'supabase/migrations', file), 'utf8'));
sql('insert into hotmart_offers (product_id) values (1000001)'); // el de supabase/tests/hotmart.ts
// Las cuentas de plus.test nacen con Plus, y las de admin.test, además, administran.
sql(`create function public.local_person() returns trigger language plpgsql security definer set search_path = '' as $$ begin
    if new.email_confirmed_at is not null and new.email ~ '@(plus|admin)\\.test$' and not exists (select 1 from public.entitlements where source = 'manual' and ref = new.email) then perform public.gift_plus(new.email); end if;
    if new.email_confirmed_at is not null and new.email like '%@admin.test' then insert into public.staff values (new.id, true) on conflict do nothing; end if;
    return new; end $$;
  create trigger local_person after insert or update on auth.users for each row execute function public.local_person();
  grant execute on function public.local_person() to supabase_auth_admin;`);
run(join(restDir ?? '', 'postgrest'), [], {
  env: { PGRST_DB_URI: `postgres://authenticator@localhost:${PG}/postgres`, PGRST_DB_SCHEMAS: 'public', PGRST_DB_ANON_ROLE: 'anon', PGRST_JWT_SECRET: SECRET, PGRST_SERVER_PORT: `${REST}`, PGRST_SERVER_HOST: 'localhost' },
});
await until(async () => (await fetch(`http://localhost:${AUTH}/health`)).ok, 'El servicio de cuentas');
await until(async () => (await fetch(`http://localhost:${REST}/`)).status < 500, 'PostgREST');
ready = true;
process.stdout.write(`${here}\n`);
