import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { agregar, boton, guardado, irA, letraGrande, pasaA, primeraAccion, quieta, reloj, sinCortes, sinFallas } from './ayuda.ts';

/** Quien usa lo gratis: la semana de regalo, Progreso sin Plus y el conteo. La app corre sin nube. */
const NUBE = 'http://localhost:54321/**';
const barra = (page: Page) => page.getByRole('navigation').getByRole('button');
const aProgreso = async (page: Page) => { await barra(page).filter({ hasText: 'Progreso' }).tap(); await quieta(page); };
const dia = (n: number) => `2026-12-${n}T10:00:00-05:00`;
const hazlo = async (page: Page) => { await boton(page, 'Hecho').tap(); await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible(); };
/** El 25, el 26 y el 27 hizo algo. */
async function tresDias(page: Page) {
  await primeraAccion(page);
  await expect(page.getByText('Llevas 1 de 3 días para abrir tu semana de Plus')).toBeVisible();
  await pasaA(page, dia(26));
  await expect(page.getByText(/para abrir tu semana de Plus/)).toHaveCount(0); // se celebra al hacer algo, no se recuerda lo que falta
  await hazlo(page);
  await expect(page.getByText('Llevas 2 de 3 días para abrir tu semana de Plus')).toBeVisible();
  await pasaA(page, dia(27));
  await hazlo(page);
  await expect(page.getByText(/para abrir tu semana de Plus/)).toHaveCount(0);
}
test.beforeEach(async ({ context }) => {
  await reloj(context);
  await context.route(NUBE, (r) => r.abort());
});

test('al tercer día con algo hecho se abre una semana de Plus; al terminar se esconde y no se borra', async ({ page }) => {
  await tresDias(page);
  const regalo = page.getByRole('region', { name: 'Una semana de Plus, de regalo' });
  await expect(regalo).toContainText('Llevas 3 días con algo hecho.');
  await expect(regalo).toContainText('Sin tarjeta y sin cobro.');
  await boton(page, 'Abrir mi semana').tap();
  await quieta(page);
  await expect(boton(page, /^Tu semana en un minuto/)).toBeVisible();
  // Crear salas y los conectores no entran en el regalo.
  await irA(page, /^Conectores Plus/);
  await expect(page.getByRole('heading', { level: 1, name: 'Plus' })).toBeVisible();
  await expect(page.getByText('Tu semana de regalo va hasta el', { exact: false })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Más' }).tap();
  await expect(boton(page, /^Plus.*Regalo hasta el/)).toBeVisible();

  await pasaA(page, '2027-01-02T10:00:00-05:00'); // el séptimo día todavía es suyo, y lo dice
  await aProgreso(page);
  await expect(boton(page, /^Tu semana en un minuto/)).toBeVisible();
  await expect(page.getByText('Hoy es el último día de tu semana de regalo.', { exact: false })).toBeVisible();
  await expect(boton(page, 'Ver los planes')).toBeVisible();
  await pasaA(page, '2027-01-03T10:00:00-05:00');
  await hazlo(page);
  await expect(page.getByRole('region', { name: 'Tu semana de Plus terminó' })).toContainText('Lo que guardaste sigue aquí.');
  await aProgreso(page);
  await expect(boton(page, /^Tu semana en un minuto/)).toHaveCount(0);
  await expect(boton(page, 'Abrir mi semana de Plus')).toHaveCount(0); // es una sola vez
  expect(await guardado(page, 'item_logs')).toHaveLength(4);
});

test('«Después» no insiste, y la semana se puede abrir desde Progreso', async ({ page }) => {
  await tresDias(page);
  await boton(page, 'Después').tap();
  await pasaA(page, dia(28));
  await hazlo(page);
  await expect(page.getByRole('region', { name: 'Una semana de Plus, de regalo' })).toHaveCount(0);
  await aProgreso(page);
  await expect(page.getByText('4 días con algo hecho. No tienen que ser seguidos.')).toBeVisible();
  await boton(page, 'Abrir mi semana de Plus').tap();
  await expect(boton(page, /^Tu semana en un minuto/)).toBeVisible();
});

test('Progreso sin Plus muestra lo propio y lleva a los planes; en Mínima no está', async ({ page }) => {
  await primeraAccion(page);
  await aProgreso(page);
  await expect(page.getByText('viernes, 25 de diciembre: con algo hecho', { exact: false })).toHaveCount(1);
  await expect(page.getByText('Al tercer día con algo hecho', { exact: false })).toBeVisible();
  await sinFallas(page, 'Progreso sin Plus');
  await boton(page, 'Ver Plus').tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Plus' })).toBeVisible();
  await irA(page, 'Mínima');
  await expect(barra(page).filter({ hasText: 'Progreso' })).toHaveCount(0);
});

for (const ancho of [320, 390]) test(`Progreso sin Plus y el regalo no se cortan con letra al 200 % en ${ancho} px`, async ({ page }) => {
  await letraGrande(page, ancho);
  await tresDias(page);
  await sinCortes(page, 'el regalo en Hoy');
  await aProgreso(page);
  await sinCortes(page, 'Progreso sin Plus');
});

test('en el Safari de un iPhone, la pila y el botón de comprar se ven sin deslizar', async ({ page }) => {
  // El ancho de letra cambia dónde queda todo. La de este equipo puede ser mucho más ancha que la de un iPhone; esta es parecida.
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.body.style.fontFamily = "'Liberation Sans', Arial, sans-serif"; }));
  await page.setViewportSize({ width: 390, height: 664 });
  await primeraAccion(page);
  await pasaA(page, dia(26));
  const borde = (await page.getByRole('navigation').boundingBox())!.y;
  const abajo = async (que: ReturnType<Page['locator']>) => { const c = (await que.boundingBox())!; return c.y + c.height; };
  expect(await abajo(boton(page, 'Iniciar 2 min'))).toBeLessThanOrEqual(borde);
  expect(await abajo(page.getByRole('slider', { name: '¿Cómo andas de energía?' }))).toBeLessThanOrEqual(borde);
  await irA(page, /^Plus/);
  expect(await abajo(boton(page, 'Continuar con el plan anual'))).toBeLessThanOrEqual(borde);
  // Y con el Pase Fundador ya abierto, que va primero.
  await page.evaluate(() => localStorage.setItem('app.launch', JSON.stringify({ founder: 'https://pay.hotmart.com/F1?off=fundador', founder_left: 7 })));
  await page.reload();
  await irA(page, /^Plus/);
  await expect(page.getByText('Quedan 7 de 20')).toBeVisible();
  expect(await abajo(page.getByText('Continuar con el Pase Fundador', { exact: true }))).toBeLessThanOrEqual(borde);
});

test('la pila cambia de color con la energía', async ({ page }) => {
  await primeraAccion(page);
  await pasaA(page, dia(26));
  const pila = page.getByRole('slider', { name: '¿Cómo andas de energía?' });
  const colores = new Set<string>();
  await pila.focus();
  for (const nivel of ['10', '50', '90']) {
    await pila.fill(nivel);
    await page.waitForTimeout(500);
    colores.add(await page.locator('.battery i').first().evaluate((e) => getComputedStyle(e).backgroundColor));
  }
  expect(colores.size).toBe(3);
});

test.describe('el conteo', () => {
  /** Las pruebas no cuentan; aquí el navegador se hace pasar por el de una persona. */
  async function escucha(context: BrowserContext) {
    const enviado: unknown[] = [];
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    await context.route('**/rest/v1/rpc/count_event', async (r) => {
      if (r.request().method() === 'POST') enviado.push(r.request().postDataJSON());
      await r.fulfill({ status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } });
    });
    return enviado;
  }
  test('manda solo qué pasó y el canal, una vez al día', async ({ context, page }) => {
    const enviado = await escucha(context);
    await primeraAccion(page);
    await pasaA(page, '2026-12-25T10:05:00-05:00');
    await expect.poll(() => enviado).toEqual([{ what: 'start', via: null }, { what: 'first_action', via: null }]);
    await pasaA(page, dia(26));
    await hazlo(page);
    await expect.poll(() => enviado.slice(2)).toEqual([{ what: 'return', via: null }]);
  });
  test('quien ya la usaba no cuenta como nuevo', async ({ context, page }) => {
    await primeraAccion(page);
    const enviado = await escucha(context);
    await page.evaluate(() => localStorage.removeItem('app.count'));
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await page.waitForTimeout(500);
    expect(enviado).toEqual([]);
  });
});

test('la primera acción se celebra a la vista: «Llevas 1 de 3 días»', async ({ page }) => {
  await primeraAccion(page);
  await expect(page.getByText('Llevas 1 de 3 días para abrir tu semana de Plus')).toBeInViewport({ ratio: 1 });
  await page.getByRole('checkbox', { name: 'Meditar 5 minutos' }).tap(); // al desmarcar, se va
  await expect(page.getByText(/para abrir tu semana de Plus/)).toHaveCount(0);
});

test('lo recién anotado se ve: «Te queda: Pagar la luz», y «Por hoy basta» no insiste', async ({ page }) => {
  await primeraAccion(page);
  await agregar(page, 'Pagar la luz');
  await expect(page.getByRole('heading', { name: 'Te queda: Pagar la luz' })).toBeVisible();
  await expect(page.getByText('Llevas 1 de 3 días para abrir tu semana de Plus')).toBeVisible(); // el día ya cuenta
  await boton(page, 'Por hoy basta').tap();
  await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeFocused();
  await aProgreso(page);
  await barra(page).filter({ hasText: 'Hoy' }).tap();
  await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
  await boton(page, 'Seguir un poco').tap();
  await expect(boton(page, 'Hecho')).toBeVisible();
});

test('nada tapa «Abrir mi semana» al ganarla, ni con otra tarea pendiente', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 740 });
  await primeraAccion(page);
  for (const d of [26, 27]) {
    await pasaA(page, dia(d));
    if (d === 27) await agregar(page, 'Pagar la luz');
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('heading', { name: d === 27 ? /^Te queda: / : 'Listo por hoy' })).toBeVisible();
  }
  await expect(page.locator('.toast', { hasText: 'Deshacer' })).toHaveCount(0);
  const abrir = boton(page, 'Abrir mi semana'), caja = (await abrir.boundingBox())!;
  expect(caja.y + caja.height).toBeLessThanOrEqual((await page.getByRole('navigation').boundingBox())!.y);
  await abrir.tap();
  await expect(boton(page, /^Tu semana en un minuto/)).toBeVisible();
});

test('Plus empieza por la semana propia', async ({ page }) => {
  await primeraAccion(page);
  await irA(page, /^Plus/);
  const primero = page.getByRole('main').getByRole('heading').first();
  await expect(primero).toHaveText('Así va tu semana');
  await expect(page.getByText('1 día con algo hecho. Con Plus ves', { exact: false })).toBeVisible();
  await sinFallas(page, 'Plus');
});
