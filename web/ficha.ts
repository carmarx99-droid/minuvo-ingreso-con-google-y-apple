import { mkdirSync, readFileSync } from 'node:fs';
import { chromium, type Page } from '@playwright/test';
import { boton, energia, irA, irACrecer, irAEnfoque, irAHoy, irAProgreso, primeraAccion } from '../e2e/ayuda.ts';
import { bolsillo, cliente, type Sistema } from '../e2e/bolsillo.ts';
import { historial, llenar } from '../e2e/progreso-datos.ts';

/**
 * Las imágenes que piden Google Play y App Store, tomadas de la app de las tiendas con datos de ejemplo. Sin precios, como piden las dos.
 * Uso: `STORE=1 npx vite build --outDir node_modules/.cache/tienda --emptyOutDir`, `node scripts/serve.mjs 4176 node_modules/.cache/tienda` y node web/ficha.ts <carpeta>
 */
const [carpeta = 'ficha'] = process.argv.slice(2);
const navegador = await chromium.launch(process.env['CI'] ? {} : { channel: 'chrome' });
const letra = `data:font/woff2;base64,${readFileSync(new URL('gabarito.woff2', import.meta.url)).toString('base64')}`;

type Lamina = readonly [archivo: string, titulo: string, plus: boolean, fondo: 'campo' | 'banda'];
/** Lo que no viene gratis lo dice en la propia imagen: Apple lo exige. */
const LAMINAS: readonly Lamina[] = [
  ['1-hoy', 'Para los días sin ganas, 2\u00a0minutos bastan', false, 'campo'],
  ['2-energia', 'Con poca energía, tu día se hace más corto', false, 'banda'],
  ['3-enfoque', 'Enfócate con el teléfono boca abajo', false, 'campo'],
  ['4-respira', 'Respira un minuto cuando el día pesa', false, 'banda'],
  ['5-progreso', 'Un día en blanco no borra lo que ya hiciste', true, 'campo'],
  ['6-crecer', 'Tus metas crecen paso a paso', true, 'banda'],
];

async function fotos(sistema: Sistema, ancho: number, alto: number, escala: number): Promise<Map<string, string>> {
  const page: Page = await bolsillo(navegador, sistema, { responde: { 'Purchases.getCustomerInfo': cliente(sistema, true) }, foto: { viewport: { width: ancho, height: alto }, deviceScaleFactor: escala } });
  await page.addInitScript(() => { localStorage.setItem('app.shop', 'true'); });
  const listas = new Map<string, string>();
  const foto = async (nombre: string) => {
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
    await page.waitForTimeout(900);
    listas.set(nombre, `data:image/png;base64,${(await page.screenshot()).toString('base64')}`);
  };
  await primeraAccion(page);
  await irA(page, 'Completa');
  const datos = historial('2026-01-20');
  await llenar(page, { ...datos, item_logs: datos.item_logs.filter((l) => l.local_date !== '2026-12-25') });
  await irAHoy(page);
  // Brote con lo que se ganó, y sin el globo encima.
  await boton(page, /^Tengo algo nuevo/).tap();
  for (const pieza of [/^Corona de flores/, /^Regadera/]) await page.getByRole('dialog').getByRole('button', { name: pieza }).tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).tap();
  await energia(page, 'Alta');
  await page.waitForTimeout(6000); // el aviso de abajo se va
  await foto('1-hoy');
  await boton(page, 'Energía: alta').tap();
  await energia(page, 'Baja');
  await page.waitForTimeout(6000);
  await foto('2-energia');
  await irAProgreso(page);
  await foto('5-progreso');
  await irACrecer(page);
  await page.getByLabel('¿Qué quieres lograr?').fill('Correr 5 km');
  await boton(page, 'Seguir').tap();
  await boton(page, '14').tap();
  await page.getByLabel('¿Cuál es tu primer paso?').fill('Trotar hasta el parque');
  await boton(page, 'Sembrar mi meta').tap();
  for (let i = 0; i < 4; i++) { if (i) await boton(page, 'Hacer otro hoy').tap(); await boton(page, 'Hice mi paso').tap(); }
  await page.waitForTimeout(6500);
  await foto('6-crecer');
  await irAEnfoque(page);
  await boton(page, /Boca abajo/).tap();
  await foto('3-enfoque');
  await boton(page, /^Respira/).tap();
  await foto('4-respira');
  await page.context().close();
  return listas;
}

const estilo = `@font-face{font-family:G;src:url(${letra})}*{margin:0;box-sizing:border-box}
  body{font-family:G,sans-serif;overflow:hidden;height:100vh;display:flex;flex-direction:column;align-items:center}
  .campo{background:linear-gradient(#0E4B32,#0A3A26);color:#F3FAF5}.banda{background:linear-gradient(#CBE7F3,#E3F2E7);color:#12201A}`;

async function arma(sistema: Sistema, ancho: number, alto: number, listas: Map<string, string>) {
  const dir = `${carpeta}/${sistema === 'android' ? 'google-play' : 'app-store'}`;
  mkdirSync(dir, { recursive: true });
  const page = await navegador.newPage({ viewport: { width: ancho, height: alto } });
  const u = ancho / 100;
  for (const [archivo, titulo, plus, fondo] of LAMINAS) {
    await page.setContent(`<style>${estilo}
      h1{font-size:${8 * u}px;line-height:1.08;font-weight:700;text-align:center;padding:${8 * u}px ${5 * u}px 0;text-wrap:balance}
      p{font-family:Inter,sans-serif;font-size:${3.1 * u}px;margin-top:${2.6 * u}px;padding:${1 * u}px ${2.8 * u}px;border-radius:99px;background:#F0B06C;color:#2A1804;font-weight:600}
      div{flex:none;width:${78 * u}px;margin-top:${5.5 * u}px;border:${1.6 * u}px solid #12201A;border-radius:${7 * u}px;overflow:hidden;box-shadow:0 ${2 * u}px ${8 * u}px rgb(0 0 0/.28)}
      img{display:block;width:100%}</style><body class="${fondo}"><h1>${titulo}</h1>${plus ? '<p>Incluido en Plus</p>' : ''}<div><img src="${listas.get(archivo) ?? ''}"></div>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/${archivo}.png` });
  }
  await page.close();
}

const [android, iphone] = await Promise.all([fotos('android', 412, 732, 2.5), fotos('iphone', 402, 874, 3)]);
await arma('android', 1080, 1920, android);
await arma('iphone', 1206, 2622, iphone);

const brote = `<svg viewBox="0 0 100 120" width="100%"><path d="M50 56V38" stroke="#4F9E70" stroke-width="4" stroke-linecap="round" fill="none"/><g fill="#4F9E70"><path transform="translate(50 38) scale(-1 1)" d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z"/><path transform="translate(50 38)" d="M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z"/></g><path d="M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z" fill="#A9D9B4"/><path d="M38 72v3.5M62 72v3.5" stroke="#16302A" stroke-width="5.6" stroke-linecap="round"/><path d="M43 82q7 7.5 14 0" stroke="#16302A" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`;
const page = await navegador.newPage({ viewport: { width: 1024, height: 500 } });
await page.setContent(`<style>${estilo} h1{position:absolute;left:64px;top:148px;font-size:66px;line-height:1.06;font-weight:700} i{position:absolute;right:92px;top:78px;width:330px;height:330px;border-radius:50%;background:#F0B06C;opacity:.9} div{position:absolute;right:72px;bottom:-34px;width:370px}</style><body class="campo"><h1>Para los días<br>sin ganas,<br>2 minutos bastan</h1><i></i><div>${brote}</div>`);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: `${carpeta}/google-play/portada-1024x500.png` });
await page.setViewportSize({ width: 512, height: 512 });
await page.setContent(`<style>*{margin:0}img{display:block;width:512px}</style><img src="data:image/png;base64,${readFileSync(new URL('../ios/App/App/Assets.xcassets/AppIcon.appiconset/icono.png', import.meta.url)).toString('base64')}">`);
await page.screenshot({ path: `${carpeta}/google-play/icono-512.png` });
await navegador.close();
