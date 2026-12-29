import { expect, test, type Page } from '@playwright/test';
import { agregar, boton, brote, energia, escribeLaMia, guardado, irA, letraGrande, pasaA, quieta, reloj, sinCortes, sinFallas } from './ayuda.ts';

const bateria = (page: Page) => page.getByRole('slider', { name: '¿Cómo andas de energía?' });
const guardada = async (page: Page) => (await guardado<{ energy: string | null }>(page, 'day_states'))[0]?.energy ?? null;
const lista = (page: Page) => page.getByRole('main').getByRole('checkbox');

test.beforeEach(async ({ context, page }) => {
  await reloj(context);
  await page.goto('./');
  // Tareas, no hábitos: la pila solo mueve lo que se hace una vez.
  await escribeLaMia(page, 'Enviar uno');
  for (const x of ['dos', 'tres', 'cuatro', 'cinco', 'seis']) await agregar(page, `Enviar ${x}`);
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

/** A qué día quedó cada tarea en el teléfono. */
const fechas = async (page: Page) => Object.fromEntries((await guardado<{ title: string; due_on: string | null }>(page, 'items')).map((i) => [i.title, i.due_on]));
const dejar = (page: Page) => page.getByRole('button', { name: /Dejar en hoy$/ });
const SIN_FECHA = { 'Enviar uno': null, 'Enviar dos': null, 'Enviar tres': null, 'Enviar cuatro': null, 'Enviar cinco': null, 'Enviar seis': null };
const REPARTIDAS = { 'Enviar uno': null, 'Enviar dos': '2026-12-26', 'Enviar tres': '2026-12-27', 'Enviar cuatro': '2026-12-28', 'Enviar cinco': '2026-12-29', 'Enviar seis': '2026-12-26' };

test('al bajarla se ve a qué día iría cada tarea antes de soltar; al subirla vuelven', async ({ page }) => {
  await quieta(page);
  await bateria(page).scrollIntoViewIfNeeded();
  const caja = (await bateria(page).boundingBox())!, y = caja.y + caja.height / 2;
  await page.mouse.move(caja.x + caja.width * .95, y);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width * .9, y, { steps: 3 });
  await expect(dejar(page)).toHaveCount(0);
  await page.mouse.move(caja.x + caja.width * .05, y, { steps: 6 });
  await expect(dejar(page)).toHaveCount(5);
  await expect(page.getByRole('heading', { name: 'Mañana' })).toBeVisible();
  expect(await fechas(page)).toEqual(SIN_FECHA); // todavía es un anticipo
  await page.mouse.up();
  await expect(page.getByText('5 tareas cambiaron de día')).toBeVisible();
  expect(await fechas(page)).toEqual(REPARTIDAS);
  await boton(page, 'Energía: baja').tap();
  await energia(page, 'Alta');
  await expect(page.getByText('5 tareas volvieron a hoy')).toBeVisible();
  await expect(dejar(page)).toHaveCount(0);
  expect(await fechas(page)).toEqual(SIN_FECHA);
});

test('una se deja en hoy con un toque, y «Deshacer» las trae todas', async ({ page }) => {
  await energia(page, 'Baja');
  await boton(page, /^Enviar tres/).tap();
  await expect(dejar(page)).toHaveCount(4);
  await expect.poll(async () => (await fechas(page))['Enviar tres']).toBeNull();
  await boton(page, 'Energía: baja').tap();
  await energia(page, 'Alta');
  await boton(page, 'Energía: alta').tap();
  await energia(page, 'Baja');
  await expect(dejar(page)).toHaveCount(4); // la que trajo de vuelta no se mueve otra vez hoy
  await boton(page, 'Deshacer').tap();
  await expect(dejar(page)).toHaveCount(0);
  expect(await fechas(page)).toEqual(SIN_FECHA);
});

test('lo movido se ve en el Calendario y llega solo a Hoy cuando es su día', async ({ page }) => {
  await energia(page, 'Baja');
  await expect(dejar(page)).toHaveCount(5);
  await irA(page, 'Completa');
  await irA(page, /^Calendario/);
  await page.getByRole('group', { name: 'Días del mes' }).getByRole('button', { name: /^sábado 26/ }).tap();
  await expect(page.getByText('Enviar dos', { exact: true })).toBeVisible();
  await expect(page.getByText('Enviar seis', { exact: true })).toBeVisible();
  await pasaA(page, '2026-12-27T10:00:00-05:00');
  await energia(page, 'Alta');
  expect(await fechas(page)).toEqual(REPARTIDAS); // al otro día, subirla ya no las mueve
  await expect(dejar(page)).toHaveCount(0);
});

for (const luz of ['light', 'dark'] as const) test(`los días que reciben tareas se leen bien en ${luz === 'light' ? 'claro' : 'oscuro'}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: luz });
  await energia(page, 'Baja');
  await expect(dejar(page)).toHaveCount(5);
  await quieta(page);
  await sinFallas(page, 'días');
});

test('los días que reciben tareas no se cortan con letra al 200 %', async ({ page }) => {
  await letraGrande(page, 320);
  await page.reload();
  await energia(page, 'Baja');
  await expect(dejar(page)).toHaveCount(5);
  await sinCortes(page, 'días');
});
