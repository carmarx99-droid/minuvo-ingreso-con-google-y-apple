import { chromium, type Page } from '@playwright/test';
import { ambiente, boton, energia, irA, irAEnfoque, irAHoy, irAProgreso, primeraAccion, reloj } from '../e2e/ayuda.ts';
import { historial, llenar } from '../e2e/progreso-datos.ts';

/**
 * Capturas reales de la app, con datos de ejemplo, para la página de venta.
 * Corre después de una prueba de navegador, que deja listo un teléfono con Plus: `npm run preview` y node web/capturas.ts <carpeta>
 */
const [carpeta = '/tmp'] = process.argv.slice(2);
const navegador = await chromium.launch(process.env['CI'] ? {} : { channel: 'chrome' });
for (const tema of ['light', 'dark'] as const) {
  const contexto = await navegador.newContext({ baseURL: 'http://localhost:4173/', storageState: 'node_modules/.cache/plus.json', viewport: { width: 396, height: 792 }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
  await reloj(contexto);
  const page: Page = await contexto.newPage();
  if (tema === 'dark') await ambiente(page, 'plum', 'dark');
  const foto = async (nombre: string) => { await page.waitForTimeout(700); await page.screenshot({ path: `${carpeta}/${nombre}-${tema}.png` }); };
  await primeraAccion(page);
  await irA(page, 'Completa');
  const datos = historial('2026-01-20');
  await llenar(page, { ...datos, item_logs: datos.item_logs.filter((l) => l.local_date !== '2026-12-25') });
  // La mascota de esta persona: con su nombre y lo que se ganó.
  await irAHoy(page);
  await boton(page, /^Tengo algo nuevo/).tap();
  for (const pieza of [/^Corona de flores/, /^Medalla/, /^Regadera/]) await page.getByRole('dialog').getByRole('button', { name: pieza }).tap();
  await page.getByLabel('Nombre').fill('Nilo');
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).tap();
  await page.waitForTimeout(6000);
  // La pila, con carga y a la vista.
  await energia(page, 'Alta');
  await boton(page, 'Energía: alta').tap();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
  await foto('hoy');
  await irAProgreso(page);
  await foto('progreso');
  await boton(page, /^Tu semana en un minuto/).tap();
  await foto('semana');
  await page.getByRole('banner').getByRole('button', { name: 'Progreso' }).tap();
  await page.getByRole('navigation').getByRole('button', { name: 'Crecer' }).tap();
  // Dos metas ya cumplidas, que son sus flores.
  for (const [meta, dias] of [['Menos celular', '7'], ['Mi primera canción', '21']] as const) {
    await page.getByLabel('¿Qué quieres lograr?').fill(meta);
    await boton(page, 'Seguir').tap();
    await boton(page, dias).tap();
    await page.getByLabel('¿Cuál es tu primer paso?').fill('Diez minutos');
    await boton(page, 'Sembrar mi meta').tap();
    for (let i = 0; i < Number(dias); i++) { if (i) await boton(page, 'Hacer otro hoy').tap(); await boton(page, 'Hice mi paso').tap(); }
  }
  // Una meta escrita por la persona, con unos días ya caminados.
  await page.getByLabel('¿Qué quieres lograr?').fill('Correr 5 km');
  await boton(page, 'Seguir').tap();
  await boton(page, '14').tap();
  await page.getByLabel('¿Cuál es tu primer paso?').fill('Trotar hasta el parque');
  await boton(page, 'Sembrar mi meta').tap();
  for (let i = 0; i < 4; i++) { await boton(page, 'Hice mi paso').tap(); await boton(page, 'Hacer otro hoy').tap(); }
  await page.waitForTimeout(6500);
  await page.evaluate(() => scrollTo(0, 0));
  await foto('crecer');
  await irAEnfoque(page);
  await boton(page, 'Lluvia').tap();
  await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
  await foto('enfoque'); // la pantalla tal como se abre: Brote, Boca abajo y En grupo a la vista
  await boton(page, /Boca abajo/).tap();
  await foto('enfoque-boca-abajo');
  await contexto.close();
}
await navegador.close();
