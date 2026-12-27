import { expect, test } from '@playwright/test';
import { boton, letraGrande, sinCortes } from './ayuda.ts';
import AxeBuilder from '@axe-core/playwright';

/** El sitio de venta y las páginas legales, ya generados y con los encabezados del hosting. */
test.use({ baseURL: 'http://localhost:4175/' });
/** Lo que responde Supabase con lo escrito en Administración. */
test.beforeEach(({ page }) => page.route('**/rest/v1/rpc/launch_settings', (r) => r.fulfill({ json: { owner: { name: 'Persona de Ejemplo', email: 'ayuda@ejemplo.test' } }, headers: { 'Access-Control-Allow-Origin': '*' } })));
const PAGINAS = ['index.html', 'privacidad.html', 'terminos.html'];

test('la demostración muestra la versión corta de cada cosa y Brote crece al marcarla', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto('./');
  const demo = page.locator('.demo');
  await expect(demo.getByText('Haz 5 sentadillas')).toBeVisible();
  await boton(page, 'Dibujar').tap();
  await expect(boton(page, 'Dibujar')).toHaveAttribute('aria-pressed', 'true');
  await expect(demo.getByText('Dibuja un círculo y conviértelo en algo')).toBeVisible();
  for (let etapa = 1; etapa <= 5; etapa++) {
    await boton(page, 'Ya lo hice').tap();
    await expect(demo).toHaveAttribute('data-etapa', String(Math.min(etapa, 4)));
    await expect(demo.locator('.demo-brote .brote:visible')).toHaveAttribute('data-stage', String(Math.min(etapa, 4)));
    await boton(page, 'Probar con otra').tap();
  }
  expect(errores).toEqual([]);
});

test('lo gratis y lo de Plus se abren al tocarlos', async ({ page }) => {
  await page.goto('./');
  for (const [caja, funcion] of [['.gratis', 'Temporizador'], ['.plus', 'Crear salas de enfoque en grupo']] as const) {
    const fila = page.locator(caja).getByText(funcion, { exact: true });
    await expect(fila).toBeHidden();
    await page.locator(`${caja} summary`).tap();
    await expect(fila).toBeVisible();
    await page.locator(`${caja} summary`).tap();
    await expect(fila).toBeHidden();
  }
});
test('en la sala de muestra, una planta saluda y todas responden; levantar un teléfono la inclina', async ({ page }) => {
  await page.goto('./');
  await boton(page, 'Saludar a la planta de Ana').tap();
  await expect(page.locator('[data-sala] .brote[data-move]')).toHaveCount(3);
  await boton(page, 'Levantar el teléfono de Leo').tap();
  await expect(page.getByText('Lo levantó')).toBeVisible();
  await expect(page.locator('[data-sala] .linked-light[data-on]')).toHaveCount(0);
  await boton(page, 'Ponerlo boca abajo otra vez').tap();
  await expect(page.locator('[data-sala] .linked-light[data-on]')).toHaveCount(2);
});
test('una flor abre su recuerdo; Brote se viste, cambia de frase y se queja al quinto toque', async ({ page }) => {
  await page.goto('./');
  const recuerdo = page.locator('.recuerdos figure:visible');
  await expect(recuerdo).toContainText('Correr 5 km');
  await page.locator('.flores').getByRole('button', { name: 'Menos celular' }).tap();
  await expect(recuerdo).toHaveCount(1);
  await expect(recuerdo).toContainText('Menos celular');
  await page.getByLabel('Ponle nombre').fill('Nilo');
  await expect(page.locator('.mio-nombre')).toHaveText('Nilo');
  await boton(page, 'Celeste').tap();
  await boton(page, 'Corona de flores').tap();
  const suyo = page.locator('.mio-toca .brote:visible');
  await expect(suyo).toHaveAttribute('data-tint', 'sky');
  await expect(suyo).toHaveAttribute('data-wearing', 'crown');
  const dice = page.locator('.mio-dice');
  const antes = await dice.textContent();
  await boton(page, 'Noche').tap();
  await expect(dice).not.toHaveText(antes!);
  for (let i = 0; i < 5; i++) await boton(page, 'Tocar a Nilo').tap();
  await expect(dice).toHaveText('¡Ya!');
  await expect(dice).toHaveText('Ya pasó. Te quiero igual');
});
test('sin huecos a la vista, y lo de Administración aparece solo', async ({ page }) => {
  for (const archivo of PAGINAS) {
    await page.goto(archivo);
    await expect(page.locator('.pie').getByRole('link', { name: 'ayuda@ejemplo.test' })).toBeVisible();
    await expect(page.locator('.falta:visible')).toHaveCount(0);
  }
});

for (const archivo of PAGINAS) {
  for (const tema of ['light', 'dark'] as const) {
    test(`${archivo} accesible y sin cortes, ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
      await page.goto(archivo);
      await page.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true; });
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
      for (const ancho of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width: ancho, height: 800 });
        await sinCortes(page, `${archivo} a ${ancho}`);
      }
    });
  }
  test(`${archivo} con letra al 200 %`, async ({ page }) => {
    await letraGrande(page, 390);
    await page.goto(archivo);
    await sinCortes(page, archivo);
  });
}
