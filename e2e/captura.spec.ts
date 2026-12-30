import { expect, test, type Page } from '@playwright/test';
import { ambiente, boton, guardado, irA, irAEnfoque, irAHoy, letraGrande, primeraAccion, reloj, sinCortes, sinFallas } from './ayuda.ts';

test.beforeEach(({ context }) => reloj(context)); // viernes 25, 10:00
const abrir = async (page: Page, texto: string) => {
  await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
  await page.getByLabel('¿Qué quieres hacer?').fill(texto);
};
const detectado = (page: Page) => page.locator('.capture-line');
type Fila = { title: string; deleted_at: string | null };
const vivas = async <T extends Fila>(page: Page, tabla: string) => (await guardado<T>(page, tabla)).filter((f) => f.deleted_at === null);

async function completa(page: Page) {
  await primeraAccion(page);
  await irA(page, 'Completa');
  await irAHoy(page);
}

test('dentista viernes 3pm: al calendario con un toque, y se puede deshacer', async ({ page }) => {
  await completa(page);
  await abrir(page, 'dentista viernes 3pm');
  await expect(detectado(page)).toHaveText('Detectado: Calendario · Hoy 15:00');
  await page.getByLabel('¿Qué quieres hacer?').fill('dentista martes 3pm');
  await expect(detectado(page)).toHaveText('Detectado: Calendario · Martes 15:00');
  await sinFallas(page, 'captura');
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('status').getByText('En tu calendario')).toBeVisible();
  expect(await vivas(page, 'dates')).toMatchObject([{ title: 'Dentista', on_date: '2026-12-29', at_time: '15:00' }]);
  await boton(page, 'Deshacer').tap();
  await expect.poll(() => vivas(page, 'dates')).toEqual([]);
});

test('una tarea para mañana y un hábito con su duración', async ({ page }) => {
  await completa(page);
  await abrir(page, 'revisar apuntes mañana');
  await expect(detectado(page)).toHaveText('Detectado: Tarea · Mañana');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeHidden();
  await abrir(page, 'leer 15 min');
  await expect(detectado(page)).toHaveText('Detectado: Hábito · Todos los días, 15 min');
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await vivas(page, 'items')).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'task', title: 'Revisar apuntes', due_on: '2026-12-26' }),
    expect.objectContaining({ kind: 'habit', title: 'Leer 15 min', micro_action: 'Lee una página' }),
  ]));
});

test('se puede corregir antes de guardar, con lo entendido ya puesto', async ({ page }) => {
  await completa(page);
  await abrir(page, 'correr martes y jueves');
  await page.getByLabel('¿Qué quieres hacer?').fill('correr los martes y jueves 20 min');
  await expect(detectado(page)).toHaveText('Detectado: Hábito · Martes y jueves, 20 min');
  await boton(page, 'Cambiar algo').tap();
  await expect(page.getByLabel('¿Qué quieres hacer?')).toHaveValue('Correr 20 min');
  await expect(boton(page, 'Martes')).toHaveAttribute('aria-pressed', 'true');
  await expect(boton(page, 'Lunes')).toHaveAttribute('aria-pressed', 'false');
  await boton(page, 'Cerrar').tap();
  await abrir(page, 'cumpleaños de Laura 14 de mayo');
  await expect(detectado(page)).toHaveText('Detectado: Calendario · 14 de mayo de 2027, cada año');
  await boton(page, 'Cambiar algo').tap();
  await expect(page.getByLabel('Nombre')).toHaveValue('Cumpleaños de Laura');
  await expect(page.getByLabel('Día')).toHaveValue('2027-05-14');
  await expect(page.getByRole('checkbox', { name: 'Se repite cada año' })).toBeChecked();
});

test('un tiempo se puede empezar ahí mismo', async ({ page }) => {
  await completa(page);
  await abrir(page, 'dibujar media hora');
  await boton(page, 'Empezar ahora, 30 min').tap();
  await expect(page.getByRole('timer')).toHaveText(/^(30:00|29:5\d)$/);
  await expect(page.getByRole('heading', { name: 'Dibujar' })).toBeVisible();
});

test('«sin ganas» no crea nada: ofrece lo mínimo o respirar', async ({ page }) => {
  await completa(page);
  const antes = (await vivas(page, 'items')).length;
  await abrir(page, 'sin ganas');
  await expect(page.getByText('Hoy basta con lo mínimo.')).toBeVisible();
  await expect(boton(page, 'Guardar')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await boton(page, 'Ver mi versión mínima de hoy').tap();
  await expect(page.getByRole('status').getByText('Hoy, solo lo mínimo')).toBeVisible();
  expect((await guardado<{ energy: string }>(page, 'day_states'))[0]?.energy).toBe('low');
  await abrir(page, 'estoy muy estresada');
  await boton(page, 'Respirar un minuto').tap();
  await expect(page.locator('.breath')).toBeVisible();
  expect(await vivas(page, 'items')).toHaveLength(antes);
});

test('en Pendientes solo propone si dijo cuándo; siempre se puede anotar tal cual', async ({ page }) => {
  await completa(page);
  await boton(page, /^Pendientes e ideas/).tap();
  const campo = page.getByLabel('Anota algo para después');
  await campo.fill('comprar un cuaderno');
  await expect(detectado(page)).toHaveCount(0);
  await campo.fill('entregar el informe lunes 9am');
  await expect(detectado(page)).toHaveText('Detectado: Calendario · Lunes 09:00');
  await boton(page, 'Solo anotarlo').tap();
  await expect(boton(page, 'entregar el informe lunes 9am')).toBeVisible();
  await campo.fill('entregar el informe lunes 9am');
  await boton(page, 'Guardar').tap();
  await expect(campo).toHaveValue('');
  expect(await vivas(page, 'dates')).toMatchObject([{ title: 'Entregar el informe', on_date: '2026-12-28', at_time: '09:00' }]);
});

test('sin el módulo Calendario queda como tarea de ese día, con la hora en el nombre', async ({ page }) => {
  await primeraAccion(page);
  await abrir(page, 'dentista martes 3pm');
  await expect(detectado(page)).toHaveText('Detectado: Tarea · Martes');
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await vivas(page, 'items')).toEqual(expect.arrayContaining([expect.objectContaining({ title: 'Dentista, 15:00', due_on: '2026-12-29' })]));
});

test('no sale nada del teléfono para entenderlo', async ({ page }) => {
  const fuera: string[] = [];
  await completa(page);
  page.on('request', (r) => fuera.push(r.url()));
  await abrir(page, 'dentista martes 3pm');
  await expect(detectado(page)).toBeVisible();
  expect(fuera).toEqual([]);
});

test('se lee en oscuro y con la letra al 200 %', async ({ page }) => {
  await ambiente(page, 'plum', 'dark');
  await letraGrande(page, 390);
  await primeraAccion(page);
  for (const x of ['reunión de todo el equipo con la gente de la otra sede el próximo miércoles a las 3 y media', 'leer 15 min', 'sin ganas']) {
    await abrir(page, x);
    await sinFallas(page, x);
    await sinCortes(page, x);
    await boton(page, 'Cerrar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
  await irAEnfoque(page);
});

test('con el teclado abierto, «Guardar» queda a la vista', async ({ page }) => {
  // Chromium no abre un teclado de verdad: se imita lo que el teléfono avisa cuando tapa la parte de abajo.
  await page.addInitScript(() => {
    const vista = Object.assign(new EventTarget(), { scale: 1, offsetTop: 0, height: innerHeight });
    Object.defineProperty(window, 'visualViewport', { value: vista });
    Object.assign(window, { teclado: (alto: number, corrido: number) => {
      Object.assign(vista, { height: document.documentElement.clientHeight - alto, offsetTop: corrido });
      vista.dispatchEvent(new Event('resize'));
    } });
  });
  await completa(page);
  await abrir(page, 'dentista viernes 3pm');
  const alto = page.viewportSize()!.height;
  const teclado = (alto: number, corrido = 0) => page.evaluate(([a, c]) => (window as unknown as { teclado: (a: number, c: number) => void }).teclado(a!, c!), [alto, corrido]);
  const caja = async () => (await page.getByRole('dialog').boundingBox())!;
  const guardar = async () => { const b = (await boton(page, 'Guardar').boundingBox())!; return b.y + b.height; };
  await teclado(336);
  await expect.poll(guardar).toBeLessThanOrEqual(alto - 336);
  // El iPhone además corre la pantalla para mostrar el campo: la hoja sigue cabiendo en lo que se ve.
  await teclado(336, 200);
  await expect.poll(guardar).toBeLessThanOrEqual(alto - 136);
  expect((await caja()).y).toBeGreaterThanOrEqual(200);
  await teclado(0);
  await expect.poll(async () => { const b = await caja(); return Math.round(b.y + b.height); }).toBe(alto);
});
