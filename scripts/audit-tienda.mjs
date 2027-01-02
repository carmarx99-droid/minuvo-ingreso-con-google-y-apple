// Revisa la app de las tiendas antes de llevarla al teléfono: nada de Hotmart, precios de la web ni instrucciones de navegador.
// Apple y Google rechazan una app que lleva a pagar por fuera. Corre al final de `npm run build:tienda`.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(import.meta.dirname, '../dist-tienda');
/** @type {[string, RegExp][]} */
const BANNED = [
  ['Hotmart', /Hotmart|pay\.hotmart|consumer\.hotmart/],
  ['Pase Fundador', /pase fundador/i],
  ['garantía o precio de la web', /días de garantía|US\$ ?\d|54\.99|44\.99|7\.99/],
  ['texto de navegador', /en Safari|Seguir en Safari|Agregar a Inicio|pantalla de inicio|otra ventana y|Instalar en el teléfono/],
  ['panel de administración', /admin_(counts|events|overview|plus|ratings)/],
  ['página de ventas', /https:\/\/minuvo\.app\/(?!borrar|soporte|privacidad|terminos)/],
  ['clave secreta', /sb_secret_|service_role|\bsk_[A-Za-z0-9]{16,}|BEGIN (EC |RSA )?PRIVATE KEY/],
  ['dirección local', /localhost:(3000|4173|4174|54321)/],
  ['texto provisional', /(?<!\.)\bbeta\b|próximamente|en pruebas|lorem ipsum/i],
];
const files = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
const found = files.filter((f) => /\.(js|css|html|json)$/.test(f)).flatMap((f) => {
  const text = readFileSync(f, 'utf8');
  return BANNED.filter(([, rule]) => rule.test(text)).map(([name, rule]) => `${relative(DIST, f)}: ${name} (${rule.exec(text)?.[0]})`);
});
for (const no of ['sw.js', 'manifest.webmanifest', '_headers', 'terminos.html']) if (files.includes(join(DIST, no))) found.push(`sobra ${no}`);
if (found.length) {
  process.stderr.write(`No se puede llevar a las tiendas:\n${found.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`App de tiendas limpia: ${files.length} archivos.\n`);
