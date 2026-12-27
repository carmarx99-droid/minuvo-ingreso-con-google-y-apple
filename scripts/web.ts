/* Genera el sitio de venta y las páginas legales en web/dist.
   Borrador: npm run web · Para publicar, sin huecos: npm run web -- --publicar */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, createServer } from 'vite';
import type * as Datos from '../web/datos.ts';
import type * as Sitio from '../web/sitio.tsx';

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
  const lee = (f: string) => readFileSync(raiz + f, 'utf8');
  // Brote y el control deslizante son los de la app: se toma su parte de los estilos.
  const parte = (nombre: string) => new RegExp(`/\\* -+ ${nombre} -+ \\*/[\\s\\S]*?(?=\\n/\\* -+ |$)`).exec(lee('src/ui/components.css'))![0];
  writeFileSync(`${salida}sitio.css`, [lee('src/ui/tokens.css'), lee('web/tokens.css'), parte('Brote'), parte('Plantas entrelazadas'), parte('Slider'), lee('src/ui/simulator.css'), lee('web/sitio.css')].join('\n'));
  await build({ root: raiz, configFile: false, logLevel: 'error', publicDir: false, build: { outDir: salida, emptyOutDir: false, lib: { entry: `${raiz}web/anio.ts`, formats: ['iife'], name: 'anio', fileName: () => 'anio.js' } } });
    const { CLOUD_KEY: key, CLOUD_URL: url } = (await servidor.ssrLoadModule('/src/config/cloud.ts')) as { CLOUD_KEY: string; CLOUD_URL: string };
  writeFileSync(`${salida}legal.js`, lee('src/legal/fill.js').replace("'%CLOUD%'", JSON.stringify({ url, key })));
  writeFileSync(`${salida}_headers`, lee('web/_headers').replace('%CLOUD%', url));
  for (const f of ['demo.js', 'vida.js', 'jardin.js', 'gabarito.woff2', 'img']) cpSync(`${raiz}web/${f}`, salida + f, { recursive: true });
  cpSync(`${raiz}public/icons/icon-192.png`, `${salida}icono.png`);
  process.stdout.write(huecos.length ? `Sitio listo. Sin mostrar todavía, ${huecos.length} datos que se llenan en Administración: ${huecos.map((k) => HUECOS[k]).join(', ')}\n` : 'Sitio listo para publicar\n');
} finally {
  await servidor.close();
}
