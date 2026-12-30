// Sirve `dist` con los encabezados de `_headers`, igual que el hosting. Uso: node scripts/serve.mjs [puerto] [carpeta]
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const ROOT = join(import.meta.dirname, '..', process.argv[3] ?? 'dist');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webmanifest': 'application/octet-stream', // el tipo correcto debe salir de `_headers`
};

/** @type {{ path: string, headers: [string, string][] }[]} */
const rules = [];
// La app de las tiendas no los trae: ahí los límites van en la página.
for (const line of (await readFile(join(ROOT, '_headers'), 'utf8').catch(() => '')).split('\n')) {
  if (!line.trim() || line.trim().startsWith('#')) continue;
  if (/^\s+! /.test(line)) continue; // quita uno que pone Cloudflare; aquí no lo pone nadie
  if (/^\s/.test(line)) {
    const [, name, value] = /^\s+([^:]+):\s*(.+)$/.exec(line) ?? [];
    if (!name || !value || !rules.length) throw new Error(`_headers: no se entiende «${line}»`);
    rules.at(-1)?.headers.push([name, value]);
  } else rules.push({ path: line.trim(), headers: [] });
}
/** @param {string} rule @param {string} path */
const applies = (rule, path) => (rule.endsWith('*') ? path.startsWith(rule.slice(0, -1)) : rule === path);

const port = Number(process.argv[2] ?? 4173);
createServer((req, res) => {
  void (async () => {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const file = join(ROOT, normalize(path === '/' ? '/index.html' : path));
    const found = file.startsWith(ROOT) && (await stat(file).catch(() => null))?.isFile();
    if (!found || path === '/_headers') return void res.writeHead(404).end();
    res.setHeader('Content-Type', TYPES[/** @type {keyof typeof TYPES} */ (extname(file))] ?? 'application/octet-stream');
    for (const { path: rule, headers } of rules) if (applies(rule, path)) for (const [k, v] of headers) res.setHeader(k, v);
    res.end(await readFile(file));
  })();
}).listen(port, 'localhost', () => process.stdout.write(`http://localhost:${port}/\n`));
