import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { boton, irAEnfoque } from './ayuda.ts';

/** Un hosting de mentira donde se puede «subir» otra versión a mitad de la prueba. */
const DIST = join(import.meta.dirname, '..', 'dist');
const TIPOS: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
let servidor: Server, version = 1;
test.describe.configure({ mode: 'serial' });
test.beforeEach(async () => {
  version = 1;
  servidor = createServer((req, res) => {
    void (async () => {
      const ruta = new URL(req.url ?? '/', 'http://x').pathname;
      const nombre = ruta === '/' ? '/index.html' : ruta;
      let datos: Buffer | string = await readFile(join(DIST, nombre)).catch(() => '');
      if (nombre === '/index.html') datos = datos.toString().replace('<head>', `<head><meta name="numero" content="${version}">`);
      if (nombre === '/sw.js') datos = datos.toString().replace(/(url:"index\.html",revision:")/, `$1${version}`);
      res.writeHead(datos.length ? 200 : 404, { 'Content-Type': TIPOS[extname(nombre)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(datos);
    })();
  });
  await new Promise<void>((listo) => { servidor.listen(0, 'localhost', listo); });
});
test.afterEach(() => { servidor.closeAllConnections(); servidor.close(); });

const numero = (page: Page) => page.locator('meta[name="numero"]').getAttribute('content').catch(() => null);
const visible = (page: Page, si: boolean) => page.evaluate((v) => {
  Object.defineProperty(document, 'visibilityState', { value: v ? 'visible' : 'hidden', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, si);
/** Sale a otra app y vuelve. */
async function vuelve(page: Page, segundos: number) {
  await visible(page, false);
  await page.clock.fastForward(segundos * 1000);
  await visible(page, true);
}
async function abre(page: Page) {
  await page.clock.install({ time: new Date('2026-12-25T10:00:00-05:00') });
  await page.goto(`http://localhost:${(servidor.address() as AddressInfo).port}/`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // ya la sirve el teléfono, como la app instalada
  expect(await numero(page)).toBe('1');
}

test('al volver a la app entra sola la versión nueva, y lo guardado sigue ahí', async ({ page }) => {
  await abre(page);
  const datos = await page.evaluate(() => { localStorage.setItem('prueba', 'sigue'); return localStorage.length; });
  version = 2;
  await vuelve(page, 5); // un ir y venir no la molesta
  await page.waitForTimeout(1500);
  expect(await numero(page)).toBe('1');
  await vuelve(page, 120);
  await expect.poll(() => numero(page), { timeout: 15_000 }).toBe('2');
  expect(await page.evaluate(() => localStorage.length)).toBe(datos);
  // Sin otra versión no vuelve a recargar.
  await page.evaluate(() => { (window as unknown as { misma: boolean }).misma = true; });
  await vuelve(page, 120);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as { misma?: boolean }).misma)).toBe(true);
});

test('al abrir la app también entra sola', async ({ page }) => {
  await abre(page);
  version = 2;
  await page.reload();
  await expect.poll(() => numero(page), { timeout: 15_000 }).toBe('2');
});

test('no interrumpe a quien está escribiendo ni a quien ya tocó algo; entra a la próxima', async ({ page }) => {
  await abre(page);
  await page.evaluate(() => { document.body.append(Object.assign(document.createElement('textarea'), { id: 'nota', value: 'a medias' })); });
  version = 2;
  await vuelve(page, 120);
  await page.waitForTimeout(2000);
  expect(await numero(page)).toBe('1');
  await expect(page.locator('#nota')).toHaveValue('a medias');
  await page.evaluate(() => document.querySelector('#nota')?.remove());
  await vuelve(page, 120);
  await expect.poll(() => numero(page), { timeout: 15_000 }).toBe('2');
});

test('no corta un enfoque', async ({ page }) => {
  await abre(page);
  for (const paso of ['Explorar sin cuenta', 'Saltar', 'Continuar con la versión gratis', 'Bajar el ruido', 'Empezar (2 min)', 'Hecho', 'Sí, repetir']) await boton(page, paso).tap();
  await irAEnfoque(page);
  await boton(page, 'Empezar').tap();
  await expect(page.getByRole('timer')).toBeVisible();
  version = 2;
  await vuelve(page, 120);
  await page.waitForTimeout(2000);
  expect(await numero(page)).toBe('1');
});
