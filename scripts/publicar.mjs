// Publica en Cloudflare Pages lo que ya pasó todas las pruebas. Lo corre el robot Publicador, nunca una persona.
// Uso: node scripts/publicar.mjs app|venta <carpeta>. Necesita CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID y COMMIT.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SITES = {
  app: { project: 'minuvo-app', paths: ['src', 'public', 'index.html', 'vite.config.ts', 'package.json', 'package-lock.json'] },
  venta: { project: 'minuvo-venta', paths: ['web', 'functions', 'src', 'public/icons', 'scripts/web.ts', 'package-lock.json'] },
};
/** La herramienta oficial de Cloudflare, con la versión fija: es la que sube los archivos. */
const WRANGLER = 'npx --yes wrangler@4.177.0';

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, COMMIT: commit = '', API = 'https://api.cloudflare.com/client/v4', PAUSE = '5000' } = process.env;
const [name = '', folder = ''] = process.argv.slice(2);
const site = name === 'app' || name === 'venta' ? SITES[name] : undefined;
if (!site || !folder || !token || !account || !/^[0-9a-f]{40}$/.test(commit)) throw new Error('Falta el sitio, la carpeta, el permiso, la cuenta o el commit');

const say = (/** @type {string} */ text) => process.stdout.write(`${text}\n`);
const wait = () => new Promise((done) => setTimeout(done, Number(PAUSE)));
/** @param {string} path @param {RequestInit} [init] */
const call = (path, init) => fetch(`${API}/accounts/${account}/pages/projects${path}`, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } });
/** @param {Response} answer @returns {Promise<unknown>} */
const read = async (answer) => {
  if (answer.status === 401 || answer.status === 403) throw new Error('Cloudflare no aceptó CLOUDFLARE_API_TOKEN: está vencido, mal copiado o sin permiso de «Cloudflare Pages: Edit»');
  if (answer.status === 404) throw new Error('Cloudflare no encuentra la cuenta o el proyecto: revisa CLOUDFLARE_ACCOUNT_ID');
  if (!answer.ok) throw new Error(`Cloudflare respondió ${answer.status}`);
  /** @type {unknown} */
  const body = await answer.json();
  return /** @type {{ result: unknown }} */ (body).result;
};

/** La primera vez el proyecto no existe: se crea, con `main` como la rama que ve la gente. */
const load = async () => {
  const found = await call(`/${site.project}`);
  if (found.status !== 404) return read(found);
  say(`${name}: creando el proyecto ${site.project}`);
  return read(await call('', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: site.project, production_branch: 'main' }) }));
};
const project = /** @type {{ subdomain: string, canonical_deployment?: { id: string } | null }} */ (await load());
// Se revisa en la dirección propia del proyecto: sirve aunque el dominio todavía no apunte a Cloudflare.
const live = process.env['LIVE'] ?? `https://${project.subdomain}`;

/** El commit que la gente está usando. Vacío si todavía no hay nada o se subió a mano, sin marca. */
const current = async () => {
  try {
    const answer = await fetch(`${live}/version.json?t=${Date.now()}`, { cache: 'no-store' });
    return answer.ok ? (/"commit":"([0-9a-f]{40})"/.exec(await answer.text())?.[1] ?? '') : '';
  } catch {
    return '';
  }
};

const changed = (/** @type {string} */ from) => {
  try {
    return execFileSync('git', ['diff', '--name-only', from, commit, '--', ...site.paths], { encoding: 'utf8' }).split('\n').some((f) => f && !/\.test\.tsx?$/.test(f));
  } catch {
    return true;
  }
};

const run = async () => {
  const before = await current();
  if (before && !changed(before)) return say(`${name}: sin cambios para la gente, no se publica`);

  const previous = project.canonical_deployment?.id;
  writeFileSync(join(folder, 'version.json'), JSON.stringify({ commit }));
  const [command = '', ...first] = (process.env['WRANGLER'] ?? WRANGLER).split(' ');
  execFileSync(command, [...first, 'pages', 'deploy', resolve(folder), `--project-name=${site.project}`, '--branch=main', `--commit-hash=${commit}`, '--commit-dirty=true'], { stdio: 'inherit' });

  for (let i = 0; i < 60; i++) { // la primera vez, la dirección nueva tarda unos minutos en responder
    const page = await fetch(`${live}/?t=${Date.now()}`).then((r) => (r.ok ? r.text() : ''), () => '');
    if (page.includes('Minuvo') && (await current()) === commit) return say(`${name}: publicada y comprobada, ${commit.slice(0, 7)}`);
    await wait();
  }
  if (!previous) throw new Error(`${name}: no se ve la versión nueva y no hay una anterior para volver`);
  await read(await call(`/${site.project}/deployments/${previous}/rollback`, { method: 'POST' }));
  throw new Error(`${name}: la versión nueva no se vio bien. Se volvió a la anterior`);
};
await run();
