import { expect, test, type Page } from '@playwright/test';
import { ambiente, boton, irA, irACrecer, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas } from './ayuda.ts';
import { historial, llenar } from './progreso-datos.ts';

test.beforeEach(({ context }) => reloj(context));

const lamina = (page: Page) => page.locator('.recap-card');
const texto = (page: Page, t: string | RegExp) => expect(lamina(page)).toHaveAttribute('aria-label', t);
const siguiente = (page: Page) => boton(page, 'Siguiente').tap();
async function enResumen(page: Page) {
  await primeraAccion(page);
  await llenar(page, historial('2026-01-20'));
  await irACrecer(page);
  await boton(page, /¿qué planta eres\?/).tap();
}
/** Cuántos colores distintos hay: una lámina en blanco tendría uno. */
const colores = (page: Page) => lamina(page).evaluate((c: HTMLCanvasElement) => {
  const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, s = new Set<number>();
  for (let i = 0; i < d.length; i += 4 * 97) s.add((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
  return s.size;
});

test('las primeras acciones solo dicen cuánto falta', async ({ page }) => {
  await primeraAccion(page);
  await irACrecer(page);
  await expect(page.getByText('Tu resumen florece con 2 días activos más.')).toBeVisible();
  await expect(boton(page, /¿qué planta eres\?/)).toHaveCount(0);
});

test('pasa las láminas, esconde los nombres y comparte la misma imagen que se ve', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { enviado: { type: string; size: number }[] };
    w.enviado = [];
    navigator.canShare = () => true;
    navigator.share = (d) => { w.enviado.push(...(d?.files ?? []).map((f) => ({ type: f.type, size: f.size }))); return Promise.resolve(); };
  });
  await enResumen(page);
  await texto(page, /^Mi 2026\. Mira lo que creció/);
  await sinFallas(page, 'resumen');
  const vistos: string[] = [];
  while (await boton(page, 'Siguiente').isVisible()) {
    await expect(boton(page, 'Compartir esta')).toBeEnabled();
    expect(await colores(page)).toBeGreaterThan(8);
    vistos.push((await lamina(page).getAttribute('aria-label'))!);
    if (/hábito estrella/.test(vistos.at(-1)!)) {
      await texto(page, /Caminar|Leer/);
      await page.getByLabel('Mostrar los nombres que escribí').uncheck();
      await expect(lamina(page)).not.toHaveAttribute('aria-label', /Caminar|Leer/);
    }
    await siguiente(page);
  }
  expect(vistos.length).toBeGreaterThanOrEqual(5);
  await texto(page, /¿Y tú, qué planta eres\?/);
  expect([...vistos, await lamina(page).getAttribute('aria-label')].join()).not.toMatch(/ánimo|energía|hermana|café/i); // nada sensible
  await boton(page, 'Compartir mi resumen').tap();
  await expect.poll(() => page.evaluate(() => (window as unknown as { enviado: { type: string; size: number }[] }).enviado)).toEqual([{ type: 'image/png', size: expect.any(Number) }]);
  await page.getByRole('radio', { name: 'Mes' }).or(boton(page, 'Mes')).first().tap();
  await texto(page, /^Mi diciembre/);
});
test('sin menú de compartir, la imagen se descarga', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); });
  await enResumen(page);
  const baja = page.waitForEvent('download');
  await boton(page, 'Compartir esta').tap();
  expect((await baja).suggestedFilename()).toMatch(/-intro\.png$/);
  await expect(page.getByText('Imagen guardada')).toBeVisible();
});
test('cabe con letra grande y de noche', async ({ page }) => {
  await ambiente(page, 'night', 'dark');
  await enResumen(page);
  await sinFallas(page, 'resumen de noche');
  await letraGrande(page, 320);
  await page.reload();
  await irACrecer(page);
  await sinCortes(page, 'la entrada al resumen con letra grande');
  await boton(page, /¿qué planta eres\?/).tap();
  await sinCortes(page, 'resumen con letra grande');
});

test.describe('calificar', () => {
  const tarjeta = (page: Page) => page.locator('.rate');
  /** Tres días de uso y una semana después, con el día hecho. */
  async function semana(page: Page) {
    await primeraAccion(page);
    await expect(tarjeta(page)).toHaveCount(0);
    for (const d of ['26', '27']) {
      await pasaA(page, `2026-12-${d}T10:00:00-05:00`);
      await boton(page, 'Hecho').tap();
    }
    await expect(tarjeta(page)).toHaveCount(0); // tercer día: todavía no
    await pasaA(page, '2027-01-01T10:00:00-05:00');
    await expect(tarjeta(page)).toHaveCount(0); // el día sigue abierto: no interrumpe
    await boton(page, 'Hecho').tap();
    await expect(tarjeta(page)).toBeVisible();
  }
  test('aparece después de una semana, con el día hecho; «Ahora no» la calla', async ({ page }) => {
    await semana(page);
    await sinFallas(page, 'Hoy con la tarjeta');
    await boton(page, 'Ahora no').tap();
    await expect(tarjeta(page)).toHaveCount(0);
    await pasaA(page, '2027-01-02T10:00:00-05:00');
    await boton(page, 'Hecho').tap();
    await expect(tarjeta(page)).toHaveCount(0);
  });
  test('envía lo que se eligió; sin red no se pierde lo escrito', async ({ page }) => {
    const enviado: unknown[] = [];
    let falla = true;
    await page.context().route('**/rest/v1/rpc/send_rating', async (route) => {
      if (falla) return route.abort();
      enviado.push(route.request().postDataJSON());
      return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    });
    await semana(page);
    await tarjeta(page).getByRole('radio', { name: '5 estrellas' }).tap();
    const hoja = page.getByRole('dialog');
    await expect(hoja.getByRole('radio', { name: '5 estrellas' })).toBeChecked();
    await hoja.getByLabel(/^Tu reseña/).fill('Me encanta Brote');
    await expect(hoja.getByLabel(/Pueden mostrar mi reseña/)).not.toBeChecked();
    // Mientras la hoja sube, el botón todavía está medio afuera y se mide de menos.
    await hoja.evaluate((e) => Promise.all(e.getAnimations({ subtree: true }).map((x) => x.finished.catch(() => null))));
    await expect(boton(page, 'Enviar')).toBeInViewport({ ratio: 1 });
    await sinFallas(page, 'calificar');
    await boton(page, 'Enviar').tap();
    await expect(hoja.getByText(/No se pudo enviar/)).toBeVisible();
    await expect(hoja.getByLabel(/^Tu reseña/)).toHaveValue('Me encanta Brote');
    falla = false;
    await boton(page, 'Enviar').tap();
    await expect(hoja.getByText('Gracias. La leemos de verdad.')).toBeVisible();
    expect(enviado).toEqual([{ id_: expect.any(String), stars_: 5, review_: 'Me encanta Brote', show_: false, version_: expect.any(String) }]);
    await boton(page, 'Ver mi resumen').tap();
    await expect(lamina(page)).toBeVisible();
    await irA(page, /^Calificar/);
    await expect(boton(page, 'Borrar mi calificación')).toBeVisible();
  });
});
