import { expect, test } from '@playwright/test';
import { boton, letraGrande, sinCortes } from './ayuda.ts';
import AxeBuilder from '@axe-core/playwright';

/** El sitio de venta y las páginas legales, ya generados y con los encabezados del hosting. */
test.use({ baseURL: 'http://localhost:4175/' });
/** Lo que responde Supabase con lo escrito en Administración. */
test.beforeEach(({ page }) => page.route('**/rest/v1/rpc/launch_settings', (r) => r.fulfill({ json: { owner: { name: 'Persona de Ejemplo', email: 'ayuda@ejemplo.test' } }, headers: { 'Access-Control-Allow-Origin': '*' } })));
const PAGINAS = ['index.html', 'privacidad.html', 'terminos.html', 'soporte.html', 'borrar-cuenta.html'];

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
  await boton(page, 'Saludar a la planta de Menta').tap();
  await expect(page.locator('[data-sala] .brote[data-move]')).toHaveCount(3);
  await boton(page, 'Levantar el teléfono de Helecho').tap();
  await expect(page.getByText('Lo levantó')).toBeVisible();
  await expect(page.locator('[data-sala] .linked-light[data-on]')).toHaveCount(0);
  await boton(page, 'Ponerlo boca abajo otra vez').tap();
  await expect(page.locator('[data-sala] .linked-light[data-on]')).toHaveCount(2);
  await expect(boton(page, 'Levantar el teléfono de Helecho')).toBeVisible();
});
test('en el celular cabe en menos de ocho pantallas', async ({ page }) => {
  await page.route('**/rest/v1/rpc/launch_settings', (r) => r.abort()); // sin los datos legales del pie
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toBeLessThan(8); // con la tarjeta del Pase Fundador; cambia un poco con la letra de cada equipo
});
test('al subir la pila de muestra, las tareas vuelven a hoy; al bajarla, pasan a mañana de una en una', async ({ page }) => {
  await page.goto('./');
  const pila = page.locator('[data-pila]'), listas = pila.locator('ul');
  const control = page.getByRole('slider', { name: 'Pila de ejemplo' });
  const quedan = async (hoy: string[], otro: string[], nivel: string) => {
    await expect(listas.first().locator('li')).toContainText(hoy);
    await expect(listas.first().locator('li')).toHaveCount(hoy.length);
    await expect(listas.last().locator('li')).toContainText(otro);
    await expect(listas.last().locator('li')).toHaveCount(otro.length);
    await expect(control).toHaveAttribute('aria-valuetext', nivel);
    await expect(pila.getByRole('button', { name: nivel, exact: true })).toHaveAttribute('aria-pressed', 'true');
  };
  await quedan(['Pagar la luz'], ['Ir al banco', 'Comprar café', 'Lavar ropa'], 'Baja');
  await control.scrollIntoViewIfNeeded();
  const caja = (await control.boundingBox())!, alto = (await pila.boundingBox())!.height;
  expect(caja.height).toBeGreaterThanOrEqual(44);
  await page.mouse.move(caja.x + caja.width * .17, caja.y + caja.height / 2);
  await page.mouse.down();
  await page.mouse.move(caja.x + caja.width * .5, caja.y + caja.height / 2, { steps: 5 });
  await quedan(['Pagar la luz', 'Ir al banco', 'Comprar café'], ['Lavar ropa'], 'Media');
  await page.mouse.move(caja.x + caja.width * .95, caja.y + caja.height / 2, { steps: 5 });
  await page.mouse.up();
  await quedan(['Pagar la luz', 'Ir al banco', 'Comprar café', 'Lavar ropa'], [], 'Alta');
  expect((await pila.boundingBox())!.height).toBe(alto); // la página no salta
  await control.press('Home');
  await quedan(['Pagar la luz'], ['Ir al banco', 'Comprar café', 'Lavar ropa'], 'Baja');
});
test('los tres niveles, Brote y el sonido responden al tocarlos', async ({ page }) => {
  await page.goto('./');
  const pila = page.locator('[data-pila]');
  await boton(page, 'Alta').tap();
  await expect(pila.locator('ul').first().locator('li')).toHaveCount(4);
  await boton(page, 'Saludar a Brote').tap();
  await expect(pila.locator('.globo')).toHaveText('Un poco también cuenta');
  await boton(page, 'Sonido suave').tap();
  await expect(boton(page, 'Sonido suave')).toHaveAttribute('aria-pressed', 'true');
});
test('los precios se ven en dólares, y en pesos al elegirlo o si se abre desde Colombia', async ({ page }) => {
  await page.goto('./');
  const precios = page.locator('#precios');
  await expect(precios.getByText('US$44.99', { exact: true })).toBeVisible();
  await expect(precios.getByText('PSE')).toBeHidden();
  await boton(page, 'COP').tap();
  await expect(precios.getByText('$129.000', { exact: true })).toBeVisible();
  await expect(precios.getByText('PSE')).toBeVisible();
  await expect(precios.getByText('US$44.99', { exact: true })).toBeHidden();
  // Fuera de «localhost» se pregunta el país, como en el hosting.
  await page.route('**/api/geo', (r) => r.fulfill({ json: { country: 'CO', currency: 'COP' } }));
  await page.goto('http://sitio.localhost:4175/'); // otro nombre para el mismo equipo
  await expect(precios.getByText('$24.900', { exact: true })).toBeVisible();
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

test('el canal del enlace sigue hasta la app, sin guardar nada', async ({ page }) => {
  await page.goto('./?de=ig');
  await expect(page.getByRole('link', { name: 'Probar gratis' }).first()).toHaveAttribute('href', /^https:\/\/app\.[^?]+\?de=ig$/);
  await page.goto('./?de=ad1'); // un anuncio, contado aparte
  await expect(page.getByRole('link', { name: 'Elegir el plan anual' })).toHaveAttribute('href', /[?&]sck=ad1$/);
  const aviso = await page.request.get('aviso-0700.ics');
  expect(await aviso.text()).toContain('RRULE:FREQ=DAILY');
});

test('si la red parpadea al abrir, los datos y el Pase Fundador salen en el siguiente intento', async ({ page }) => {
  let veces = 0;
  await page.route('**/rest/v1/rpc/launch_settings', (r) => (++veces === 1 ? r.abort() : veces === 2 ? r.fulfill({ status: 503, body: '' }) : r.fulfill({
    json: { owner: { name: 'Persona de Ejemplo', email: 'ayuda@ejemplo.test' }, founder: 'https://pay.hotmart.com/F1?off=fundador', founder_price: 54.99, founder_left: 7 }, headers: { 'Access-Control-Allow-Origin': '*' },
  })));
  await page.goto('./');
  await expect(page.locator('[data-fundador]')).toContainText('Quedan 7 de 20.');
  // El pie dice solo la marca; quién vende se lee completo en Términos.
  await expect(page.locator('.pie')).not.toContainText('Persona de Ejemplo');
  expect(veces).toBe(3);
});

test('el Pase Fundador avisa mientras no tiene enlace, lleva al pago con cupos y se esconde sin ellos', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.pie').getByRole('link', { name: 'ayuda@ejemplo.test' })).toBeVisible();
  const tarjeta = page.locator('[data-fundador]');
  // Sin enlace todavía: se ve con su precio, y el botón avisa sin llevar a ninguna parte.
  await expect(tarjeta).toContainText('US$54.99');
  await expect(tarjeta.getByRole('link')).toHaveCount(0);
  await tarjeta.getByRole('button', { name: 'Elegir el Pase Fundador' }).click();
  await expect(tarjeta.getByRole('status')).toContainText('Disponible pronto');
  await sinCortes(page, 'con el Pase Fundador por abrir');
  const responde = (founder_left: number) => page.route('**/rest/v1/rpc/launch_settings', (r) => r.fulfill({
    json: { owner: { email: 'ayuda@ejemplo.test' }, founder: 'https://pay.hotmart.com/F1?off=fundador', founder_price: 54.99, founder_left }, headers: { 'Access-Control-Allow-Origin': '*' },
  }));
  await responde(7);
  await page.goto('./?de=ig');
  await expect(tarjeta).toBeVisible();
  await expect(tarjeta).toContainText('US$54.99');
  await expect(tarjeta).toContainText('Quedan 7 de 20.');
  await expect(page.locator('.planes .plan:visible')).toHaveCount(3);
  await expect(page.locator('#precios')).toContainText('15 días de garantía en la web');
  await expect(tarjeta.getByRole('button')).toHaveCount(0);
  await expect(tarjeta.locator('[data-ir]')).toHaveAttribute('href', 'https://pay.hotmart.com/F1?off=fundador&sck=ig');
  await expect(page.locator('#precios')).toContainText('una semana de Plus de regalo, sin tarjeta y sin cobro');
  await sinCortes(page, 'con Pase Fundador');
  await responde(0);
  await page.reload();
  await expect(page.locator('.pie').getByRole('link', { name: 'ayuda@ejemplo.test' })).toBeVisible();
  await expect(tarjeta).toBeHidden();
});
