import { chromium, type Page } from '@playwright/test';
import { ambiente, boton, irA, irAEnfoque, irAHoy, irAProgreso, primeraAccion, reloj } from '../e2e/ayuda.ts';
import { historial, llenar } from '../e2e/progreso-datos.ts';

/**
 * Capturas reales de la app, con datos de ejemplo, para la página de venta.
 * Corre después de una prueba de navegador, que deja listo un teléfono con Plus: `npm run preview` y node web/capturas.ts <carpeta>
 */
const [carpeta = '/tmp'] = process.argv.slice(2);
const navegador = await chromium.launch({ channel: 'chrome' });
for (const tema of ['light', 'dark'] as const) {
  const contexto = await navegador.newContext({ baseURL: 'http://localhost:4173/', storageState: 'node_modules/.cache/plus.json', viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
  await reloj(contexto);
  const page: Page = await contexto.newPage();
  if (tema === 'dark') await ambiente(page, 'plum', 'dark');
  const foto = async (nombre: string) => { await page.waitForTimeout(700); await page.screenshot({ path: `${carpeta}/${nombre}-${tema}.png` }); };
  await primeraAccion(page);
  await irA(page, 'Completa');
  const datos = historial('2026-01-20');
  await llenar(page, { ...datos, item_logs: datos.item_logs.filter((l) => l.local_date !== '2026-12-25') });
  await irAHoy(page);
  await page.waitForTimeout(6000);
  await foto('hoy');
  await irAProgreso(page);
  await foto('progreso');
  await page.getByRole('navigation').getByRole('button', { name: 'Crecer' }).tap();
  await foto('crecer');
  await irAEnfoque(page);
  await boton(page, 'Lluvia').tap();
  await boton(page, /^Empezar/).tap();
  await page.clock.fastForward('16:00');
  await foto('enfoque');
  await contexto.close();
}
await navegador.close();
