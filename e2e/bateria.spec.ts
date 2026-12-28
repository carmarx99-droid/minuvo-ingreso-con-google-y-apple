import { expect, test, type Page } from '@playwright/test';
import { agregar, boton, brote, energia, escribeLaMia, guardado, letraGrande, quieta, reloj, sinCortes, sinFallas } from './ayuda.ts';

const bateria = (page: Page) => page.getByRole('slider', { name: '¿Cómo andas de energía?' });
const guardada = async (page: Page) => (await guardado<{ energy: string | null }>(page, 'day_states'))[0]?.energy ?? null;
const lista = (page: Page) => page.getByRole('main').getByRole('checkbox');

test.beforeEach(async ({ context, page }) => {
  await reloj(context);
  await page.goto('./');
  await escribeLaMia(page, 'Uno');
  for (const x of ['Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis']) await agregar(page, x);
});

test('al arrastrarla, la lista y Brote responden antes de soltar; al soltar se guarda y se pliega', async ({ page }) => {
  await quieta(page);
  await bateria(page).scrollIntoViewIfNeeded();
  const caja = (await bateria(page).boundingBox())!, y = caja.y + caja.height / 2;
  expect(caja.height).toBeGreaterThanOrEqual(44);
  await expect(bateria(page)).toHaveAttribute('aria-valuetext', 'Sin elegir');
  await page.mouse.move(caja.x + caja.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width * .95, y, { steps: 6 });
  await expect(lista(page)).toHaveCount(4);
  await expect(page.getByText('Alta. Hasta 5 cosas a la vista.')).toBeVisible();
  const alta = await brote(page).innerHTML();
  await page.mouse.move(caja.x + caja.width * .05, y, { steps: 6 });
  await expect(lista(page)).toHaveCount(0);
  await expect(page.getByText('Baja. Una sola cosa, en su versión corta.')).toBeVisible();
  expect(await brote(page).innerHTML()).not.toBe(alta);
  expect(await guardada(page)).toBeNull();
  await page.mouse.move(caja.x + caja.width / 2, y, { steps: 6 });
  await page.mouse.up();
  await expect(bateria(page)).toHaveCount(0);
  await expect(lista(page)).toHaveCount(2);
  await expect.poll(() => guardada(page)).toBe('medium');
  await boton(page, 'Energía: media').tap();
  await expect(bateria(page)).toHaveValue('50');
});

test('un toque basta, y con el teclado se puede dudar', async ({ page }) => {
  await bateria(page).tap();
  await expect.poll(() => guardada(page)).toBe('medium');
  await boton(page, 'Energía: media').tap();
  await bateria(page).focus();
  await page.keyboard.press('End');
  await expect.poll(() => guardada(page)).toBe('high');
  await page.keyboard.press('Home');
  await expect.poll(() => guardada(page)).toBe('low');
  await page.keyboard.press('Enter');
  await expect(boton(page, 'Energía: baja')).toBeVisible();
});

for (const luz of ['light', 'dark'] as const) {
  test(`se lee bien en ${luz === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: luz });
    await sinFallas(page, 'sin elegir');
    for (const cual of ['Baja', 'Alta'] as const) {
      await energia(page, cual);
      await boton(page, `Energía: ${cual.toLowerCase()}`).tap();
      await sinFallas(page, cual);
    }
  });
}

test('con letra grande no se corta', async ({ page }) => {
  await letraGrande(page, 320);
  await page.reload();
  await expect(bateria(page)).toBeVisible();
  await sinCortes(page, 'batería');
});
