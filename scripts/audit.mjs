// Revisa lo que se va a subir: ni claves secretas, ni direcciones de prueba, ni textos provisionales. Corre al final de `npm run check`.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const DIST = join(import.meta.dirname, '../dist');
/** @type {[string, RegExp][]} */
const BANNED = [
  ['clave secreta de Supabase', /sb_secret_|service_role/],
  ['token firmado', /\beyJ[\w-]{10,}\.[\w-]{10,}\./],
  ['clave de Resend, Google o Apple', /\bre_[A-Za-z0-9]{16,}|GOCSPX-|BEGIN (EC |RSA )?PRIVATE KEY/],
  ['Hottok', /HOTMART_HOTTOK|hottok-local/],
  ['dirección local', /localhost:(3000|4173|4174|54321)/],
  ['dato de prueba', /@(plus|admin|correo)\.test\b|ejemplo\.test|sb_publishable_local/],
  // La política sí nombra a RevenueCat; lo que no puede llegar a la web es su código, que siempre trae a Capacitor.
  ['algo de la app de las tiendas', /capacitor|@revenuecat/i],
  ['texto provisional', /(?<!\.)\bbeta\b|próximamente|en pruebas|lorem ipsum/i],
];
const files = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
const found = files.filter((f) => /\.(js|css|html|webmanifest|txt|json)$|_headers$/.test(f)).flatMap((f) => {
  const text = readFileSync(f, 'utf8');
  return BANNED.filter(([, rule]) => rule.test(text)).map(([name, rule]) => `${relative(DIST, f)}: ${name} (${rule.exec(text)?.[0]})`);
});
for (const must of ['index.html', 'sw.js', '_headers', 'privacidad.html', 'terminos.html', '404.html', 'manifest.webmanifest']) if (!files.includes(join(DIST, must))) found.push(`falta ${must}`);
if (found.length) {
  process.stderr.write(`No se puede subir:\n${found.join('\n')}\n`);
  process.exit(1);
}
const first = files.filter((f) => /assets\/index-.*\.(js|css)$/.test(f)).reduce((n, f) => n + brotliCompressSync(readFileSync(f)).length, 0);
process.stdout.write(`Paquete limpio: ${files.length} archivos, ${Math.round(first / 1024)} KB para abrir.\n`);
