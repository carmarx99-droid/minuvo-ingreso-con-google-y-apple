// Publica en Netlify lo que ya pasó todas las pruebas. Lo corre el robot Publicador, nunca una persona.
// Uso: node scripts/publicar.mjs app|venta <carpeta>. Necesita NETLIFY_AUTH_TOKEN y COMMIT.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SITES = {
  app: { id: '7aeb0883-c7bd-4410-84f3-ddec39386f91', url: 'https://app.minuvo.app', paths: ['src', 'public', 'index.html', 'vite.config.ts', 'package.json', 'package-lock.json'] },
  venta: { id: '980c77c4-68dd-49d1-8b8a-bf973e8e2bdc', url: 'https://minuvo.app', paths: ['web', 'src', 'public/icons', 'scripts/web.ts', 'package-lock.json'] },
};
/** Netlify gratis da 300 créditos al mes y cada publicación gasta 15. Se deja un margen: si se acaban, las páginas se pausan. */
const MAX_30_DAYS = 19;

const { NETLIFY_AUTH_TOKEN: token, COMMIT: commit = '', API = 'https://api.netlify.com/api/v1', PAUSE = '5000' } = process.env;
const [name = '', folder = ''] = process.argv.slice(2);
const site = name === 'app' || name === 'venta' ? SITES[name] : undefined;
if (!site || !folder || !token || !/^[0-9a-f]{40}$/.test(commit)) throw new Error('Falta el sitio, la carpeta, el permiso o el commit');
const live = process.env['LIVE'] ?? site.url;

const say = (/** @type {string} */ text) => process.stdout.write(`${text}\n`);
const wait = () => new Promise((done) => setTimeout(done, Number(PAUSE)));
/** @typedef {{ id: string, state: string, published_at?: string | null }} Deploy */
/** @param {string} path @param {RequestInit} [init] @returns {Promise<unknown>} */
const api = async (path, init) => {
  const answer = await fetch(API + path, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } });
  // Netlify responde 404, y no 403, cuando el permiso es bueno pero el sitio es de otra cuenta. No se alcanzó a subir nada.
  if (answer.status === 404 && path.startsWith('/sites/')) throw new Error('Netlify no muestra este sitio con el permiso guardado: NETLIFY_AUTH_TOKEN parece de otra cuenta. Crea uno en la cuenta donde está el sitio y reemplázalo');
  if (answer.status === 401) throw new Error('Netlify no aceptó NETLIFY_AUTH_TOKEN: está vencido, borrado o mal copiado');
  if (!answer.ok) throw new Error(`Netlify respondió ${answer.status} en ${path.split('?')[0]}`);
  /** @type {unknown} */
  const body = await answer.json();
  return body;
};
/** El commit que la gente está usando. Vacío si la versión se subió a mano, sin marca. */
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
  if (before && !changed(before)) return say(`${name}: sin cambios para la gente, no se gasta una publicación`);

  const since = Date.now() - 30 * 864e5;
  let used = 0;
  for (const { id } of Object.values(SITES)) {
    const deploys = /** @type {Deploy[]} */ (await api(`/sites/${id}/deploys?per_page=100`));
    used += deploys.filter((d) => d.published_at && Date.parse(d.published_at) > since).length;
  }
  say(`${name}: van ${used} publicaciones en 30 días antes de esta (tope ${MAX_30_DAYS})`);
  if (used >= MAX_30_DAYS) return say(`::warning::${name}: ya van ${used} publicaciones en 30 días. Se espera para no agotar el cupo gratis`);

  const previous = /** @type {{ published_deploy?: Deploy }} */ (await api(`/sites/${site.id}`)).published_deploy?.id;
  writeFileSync(join(folder, 'version.json'), JSON.stringify({ commit }));
  const zip = join(mkdtempSync(join(tmpdir(), 'minuvo-')), 'sitio.zip');
  execFileSync('zip', ['-qr', zip, '.'], { cwd: resolve(folder) });
  const { id } = /** @type {Deploy} */ (await api(`/sites/${site.id}/deploys`, { method: 'POST', headers: { 'Content-Type': 'application/zip' }, body: readFileSync(zip) }));

  let state = '';
  for (let i = 0; i < 60 && state !== 'ready' && state !== 'error'; i++) {
    await wait();
    ({ state } = /** @type {Deploy} */ (await api(`/deploys/${id}`)));
  }
  if (state !== 'ready') throw new Error(`${name}: Netlify no terminó de publicar (${state}). Sigue la versión anterior`);
  for (let i = 0; i < 12; i++) {
    const page = await fetch(`${live}/?t=${Date.now()}`).then((r) => (r.ok ? r.text() : ''), () => '');
    if (page.includes('Minuvo') && (await current()) === commit) return say(`${name}: publicada y comprobada, ${commit.slice(0, 7)}`);
    await wait();
  }
  if (!previous) throw new Error(`${name}: no se ve la versión nueva y no hay una anterior para volver`);
  await api(`/sites/${site.id}/deploys/${previous}/restore`, { method: 'POST' });
  throw new Error(`${name}: la versión nueva no se vio bien. Se volvió a la anterior`);
};
await run();
