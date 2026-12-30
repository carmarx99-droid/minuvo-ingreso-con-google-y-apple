/* Genera el sitio de venta y las páginas legales en web/dist.
   Borrador: npm run web · Para publicar, sin huecos: npm run web -- --publicar */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import type * as Marca from '../src/config/brand.ts';
import type * as Aviso from '../src/domain/reminder.ts';
import type * as Textos from '../src/i18n/es.ts';
import type * as Datos from '../web/datos.ts';
import type * as Sitio from '../web/sitio.tsx';
import type * as Pagina from '../src/legal/page.tsx';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const salida = `${raiz}web/dist/`;
const servidor = await createServer({ root: raiz, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true, include: [] }, define: { __CLOUD__: '{}', __BUILD__: '""' } });
try {
  const { DATOS, faltan, HUECOS } = (await servidor.ssrLoadModule('/web/datos.ts')) as typeof Datos;
  const huecos = faltan(DATOS);
  if (process.argv.includes('--publicar') && huecos.length) throw new Error(`Falta en src/config/launch.ts: ${huecos.map((k) => HUECOS[k]).join(', ')}`);
  const { documento, PAGINAS } = (await servidor.ssrLoadModule('/web/sitio.tsx')) as typeof Sitio;

  rmSync(salida, { recursive: true, force: true });
  mkdirSync(salida, { recursive: true });
  for (const pagina of PAGINAS) writeFileSync(salida + pagina.archivo, documento(pagina));
  const { notFoundPage } = (await servidor.ssrLoadModule('/src/legal/page.tsx')) as typeof Pagina;
  writeFileSync(`${salida}404.html`, notFoundPage('/sitio.css'));
  const lee = (f: string) => readFileSync(raiz + f, 'utf8');
  // Brote y el control deslizante son los de la app: se toma su parte de los estilos.
  const parte = (nombre: string) => new RegExp(`/\\* -+ ${nombre} -+ \\*/[\\s\\S]*?(?=\\n/\\* -+ |$)`).exec(lee('src/ui/components.css'))![0];
  writeFileSync(`${salida}sitio.css`, [lee('src/ui/tokens.css'), lee('web/tokens.css'), parte('Batería'), parte('Brote'), parte('Plantas entrelazadas'), lee('web/sitio.css')].join('\n'));
  const { CLOUD_KEY: key, CLOUD_URL: url } = (await servidor.ssrLoadModule('/src/config/cloud.ts')) as { CLOUD_KEY: string; CLOUD_URL: string };
  writeFileSync(`${salida}legal.js`, lee('src/legal/fill.js').replace("'%CLOUD%'", JSON.stringify({ url, key })));
  writeFileSync(`${salida}_headers`, lee('web/_headers').replace('%CLOUD%', url));
  for (const f of ['demo.js', 'vida.js', 'jardin.js', 'pila.js', 'gabarito.woff2', 'img']) cpSync(`${raiz}web/${f}`, salida + f, { recursive: true });
  cpSync(`${raiz}public/icons/icon-192.png`, `${salida}icono.png`);
  // Los avisos diarios para el iPhone: un archivo de calendario por hora.
  const { ANCHORS, dailyIcs, icsFile } = (await servidor.ssrLoadModule('/src/domain/reminder.ts')) as typeof Aviso;
  const { APP_NAME, APP_DOMAIN } = (await servidor.ssrLoadModule('/src/config/brand.ts')) as typeof Marca;
  const { es } = (await servidor.ssrLoadModule('/src/i18n/es.ts')) as typeof Textos;
  const hoy = new Date().toISOString().slice(0, 10);
  for (const hora of Object.keys(ANCHORS) as Aviso.AnchorId[])
    writeFileSync(salida + icsFile(hora), dailyIcs(hora, hoy, es.nudge.event(APP_NAME), `${es.nudge.eventNote} https://app.${DATOS.site || APP_DOMAIN}/`, APP_DOMAIN));
  process.stdout.write(huecos.length ? `Sitio listo. Sin mostrar todavía, ${huecos.length} datos que se llenan en Administración: ${huecos.map((k) => HUECOS[k]).join(', ')}\n` : 'Sitio listo para publicar\n');
} finally {
  await servidor.close();
}
