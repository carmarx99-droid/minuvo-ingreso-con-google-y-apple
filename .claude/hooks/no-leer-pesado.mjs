// Hook PreToolUse: evita gastar tokens leyendo dependencias, compilados, lockfiles y binarios.
// Permiso temporal (10 min), solo si la persona lo pide: touch .claude/permitir-lectura
// shortcut: analiza Bash por texto, así que un script propio puede leer igual; es ahorro, no seguridad.
import { readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const CARPETA = /(^|\/)(node_modules|dist|build|\.next)(\/|$)/;
const LOCK = /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/;
const BINARIO = /\.(zip|gz|tgz|tar|rar|7z|mp4|mov|webm|mp3|wav|ogg|woff2?|ttf|otf|exe|dll|so|wasm|sqlite|db)$/i;
const IMAGEN = /\.(png|jpe?g|webp|gif|avif|bmp|tiff?|pdf)$/i;
const IMAGEN_MAX = 500 * 1024;
const LECTORES = new Set(['cat', 'head', 'tail', 'less', 'more', 'bat', 'strings', 'xxd', 'base64', 'read']);
const BUSCADORES = new Set(['grep', 'rg', 'sed', 'awk', 'jq']);

/** @type {{ tool_name?: string, tool_input?: Record<string, string>, cwd?: string }} */
let entrada;
try {
  entrada = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const { tool_name: herramienta = '', tool_input: datos = {}, cwd = process.cwd() } = entrada;

const raiz = process.env.CLAUDE_PROJECT_DIR ?? cwd;
const info = (ruta) => statSync(ruta, { throwIfNoEntry: false });
const permiso = info(join(raiz, '.claude/permitir-lectura'));
if (permiso && Date.now() - permiso.mtimeMs < 600_000) process.exit(0);

const pesada = (ruta = '') => {
  const r = ruta.replaceAll('\\', '/');
  if (r.startsWith('!')) return false;
  return CARPETA.test(r) || LOCK.test(r) || BINARIO.test(r) || (IMAGEN.test(r) && (info(resolve(cwd, r))?.size ?? 0) > IMAGEN_MAX);
};

const enBash = (comando = '') => comando.split(/\|\|?|&&|;|\n/).map((parte) => {
  const palabras = (parte.match(/"[^"]*"|'[^']*'|[^\s"']+/g) ?? []).map((p) => p.replace(/^["']|["']$/g, ''));
  while (palabras.length && (/^\w+=/.test(palabras[0]) || ['rtk', 'sudo'].includes(palabras[0]))) palabras.shift();
  const programa = palabras.shift() ?? '';
  if (!LECTORES.has(programa) && !BUSCADORES.has(programa)) return undefined;
  const salida = palabras.findIndex((p) => /^\d?>/.test(p));
  const rutas = (salida < 0 ? palabras : palabras.slice(0, salida)).filter((p, i, a) => !p.startsWith('-') && !/^--exclude(-dir)?$/.test(a[i - 1] ?? ''));
  // En grep, sed, awk y jq lo primero es el patrón, no un archivo.
  return rutas.slice(BUSCADORES.has(programa) ? 1 : 0).find(pesada);
}).find(Boolean);

const candidatas = { Read: [datos.file_path], Grep: [datos.path, datos.glob], Glob: [datos.path, datos.pattern] };
const culpable = herramienta === 'Bash' ? enBash(datos.command) : candidatas[herramienta]?.find(pesada);
if (culpable) {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `Lectura pesada bloqueada para ahorrar tokens: ${culpable}. Busca en el código fuente o usa npm ls / npm view. Solo si la persona pidió este archivo de forma explícita: touch .claude/permitir-lectura (vale 10 minutos) y repite.`,
    },
  }));
}
