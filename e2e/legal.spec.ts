import { expect, test, type Browser, type Page } from '@playwright/test';
import { APP_NAME } from '../src/config/brand.ts';
import { abreCierre, animo, boton, guardado, irA, letraGrande, pasaA, primeraAccion, sinCortes, sinFallas } from './ayuda.ts';
import { alDia, autoriza, CLAVE, conCorreo, correoGratis, correoNuevo, entra, NUBE, pideCodigo } from './nube.ts';

const hoja = (page: Page) => page.getByRole('dialog');
const CASILLAS = [/^Tengo 18 años o más y acepto los términos/, /^Autorizo el tratamiento de mis datos personales/, /^Autorizo guardar también mi ánimo, mi energía y mis notas/];

/** Un teléfono que ya pasó la entrada, sin haber autorizado nada. */
async function sinAutorizar(browser: Browser, hora = '2026-12-25T10:00:00-05:00'): Promise<Page> {
  const context = await browser.newContext({ baseURL: test.info().project.use.baseURL!, viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
  await context.addInitScript(() => { if (localStorage.getItem('app.entry') === null) localStorage.setItem('app.entry', '{"done":true}'); });
  await context.clock.install({ time: new Date(hora) });
  return context.newPage();
}
const ficha = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('app.session')!) as { access_token: string }).access_token);
const lee = async (page: Page, ruta: string) => (await (await fetch(`${NUBE}/rest/v1/${ruta}`, { headers: { apikey: CLAVE, Authorization: `Bearer ${await ficha(page)}` } })).json()) as Record<string, unknown>[];

test.describe('al crear la cuenta', () => {
  test('nada viene marcado, sin las dos primeras no sigue, y lo sensible es aparte', async ({ browser }) => {
    const page = await sinAutorizar(browser);
    const pedidos: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/auth/v1/')) pedidos.push(r.url()); });
    await page.goto('./');
    await irA(page, /^Cuenta/);
    await boton(page, 'Continuar con correo').tap();
    for (const c of CASILLAS) await expect(hoja(page).getByLabel(c)).not.toBeChecked();
    const sigue = hoja(page).getByRole('button', { name: 'Continuar con correo' });
    await sigue.tap();
    await expect(hoja(page).getByRole('alert')).toHaveText('Para seguir hacen falta las dos primeras casillas.');
    await hoja(page).getByLabel(CASILLAS[0]!).check();
    await sigue.tap();
    await expect(hoja(page).getByRole('alert')).toBeVisible();
    await sinFallas(page, 'autorización');
    expect(pedidos).toEqual([]); // antes de autorizar no se pide ni se envía nada
    await hoja(page).getByLabel(CASILLAS[1]!).check();
    await sigue.tap();
    await expect(page.getByLabel('Tu correo')).toBeVisible();

    await entra(page, correoGratis());
    await alDia(page);
    const pruebas = await lee(page, 'consents?select=kind,granted,version,at&order=id');
    expect(pruebas.map((p) => [p['kind'], p['granted']])).toEqual([['adult', true], ['data', true]]);
    expect(pruebas.every((p) => p['version'] === '2026-12-26' && !Number.isNaN(Date.parse(p['at'] as string)))).toBe(true);
  });

  test('la política y los términos se leen ahí mismo y no se pierde lo marcado', async ({ browser }) => {
    const page = await sinAutorizar(browser);
    await page.goto('./');
    await irA(page, /^Cuenta/);
    await boton(page, 'Continuar con Google').tap();
    await hoja(page).getByLabel(CASILLAS[0]!).check();
    await hoja(page).getByRole('button', { name: 'Términos' }).tap();
    const texto = page.locator('.legal');
    await expect(texto.getByRole('heading', { name: /Garantía y derecho de retracto/ })).toBeAttached();
    await sinFallas(page, 'términos');
    await texto.getByRole('link', { name: 'política de datos' }).tap(); // de uno al otro, sin salir de la app
    await expect(texto.getByRole('heading', { name: /Datos sensibles: tú decides/ })).toBeAttached();
    await texto.getByRole('link', { name: 'Tus derechos' }).tap();
    await expect(texto.getByRole('heading', { name: /Tus derechos/ })).toBeInViewport();
    expect(new URL(page.url()).hash).toBe('');
    await hoja(page).last().getByRole('button', { name: 'Cerrar', exact: true }).tap();
    await expect(hoja(page).getByLabel(CASILLAS[0]!)).toBeChecked();
  });

  test('una cuenta sin la autorización vigente no sincroniza hasta darla, y puede dejarlo para después', async ({ browser }) => {
    const page = await sinAutorizar(browser);
    const correo = correoNuevo();
    await primeraAccion(page);
    await irA(page, /^Cuenta/);
    // Entra una cuenta de antes: tiene sesión y nunca autorizó.
    await page.route('**/rpc/give_consent', (r) => r.abort());
    await entra(page, correo);
    await expect(boton(page, 'Cerrar sesión')).toBeVisible();
    await page.evaluate(() => localStorage.removeItem('app.agreed'));
    await page.reload();
    await expect(hoja(page).getByRole('heading', { name: 'Para seguir sincronizando' })).toBeVisible();
    await page.unrouteAll();
    expect(await lee(page, 'items?select=id')).toEqual([]);
    await boton(page, 'Ahora no').tap();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible(); // la app sigue igual
    await irA(page, /^Cuenta Falta un paso/);
    for (const c of CASILLAS.slice(0, 2)) await page.getByLabel(c).check();
    await boton(page, 'Autorizar y seguir').tap();
    await alDia(page);
    await expect.poll(async () => (await lee(page, 'items?select=id')).length).toBe(1);
  });
});

test.describe('lo sensible', () => {
  test('el primer cierre pregunta una vez; sin marcar nada funciona igual y no sale del teléfono', async ({ browser }) => {
    const page = await sinAutorizar(browser);
    await primeraAccion(page);
    await irA(page, /^Cuenta/);
    await entra(page, correoGratis());
    await alDia(page);
    await pasaA(page, '2026-12-26T21:00:00-05:00');
    await expect(boton(page, 'Hecho')).toBeVisible(); // primero el hábito; el permiso sale al abrir el cierre
    await expect(page.getByRole('heading', { name: 'Esto es solo tuyo' })).toHaveCount(0);
    await abreCierre(page);
    await expect(page.getByRole('heading', { name: 'Esto es solo tuyo' })).toBeVisible();
    await expect(page.getByLabel(/^Autorizo guardarlos en mi cuenta/)).not.toBeChecked();
    await sinFallas(page, 'permiso del cierre');
    await boton(page, 'Continuar').tap();
    await animo(page, 4);
    await page.getByLabel('Cosa buena 1').fill('algo muy privado');
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('heading', { name: 'Día cerrado' })).toBeVisible();
    await irA(page, /^Cuenta/);
    await boton(page, 'Sincronizar ahora').tap();
    await alDia(page); // no queda como pendiente ni como error
    expect(await lee(page, 'day_states?select=mood')).toEqual([]);
    expect((await guardado<{ mood: number }>(page, 'day_states')).some((d) => d.mood !== null)).toBe(true);

    // Lo autoriza después en Cuenta: sube lo que ya había.
    await boton(page, /^Ánimo, energía y notas Solo en este teléfono/).tap();
    await expect(boton(page, 'Autorizar y seguir')).toBeDisabled();
    await hoja(page).getByRole('checkbox').check();
    await boton(page, 'Autorizar y seguir').tap();
    await expect.poll(async () => (await lee(page, 'day_states?select=good_things')).map((d) => d['good_things'])).toContainEqual(['algo muy privado']);
    // Y lo retira: se borra de la nube y se queda en el teléfono.
    await boton(page, /^Ánimo, energía y notas En tu cuenta/).tap();
    await boton(page, 'Retirar la autorización').tap();
    await expect(page.getByText('Listo. Ya no están en la nube')).toBeVisible();
    expect(await lee(page, 'day_states?select=mood')).toEqual([]);
    expect((await guardado<{ mood: number }>(page, 'day_states')).some((d) => d.mood !== null)).toBe(true);
    expect((await lee(page, 'consents?select=kind,granted&kind=eq.sensitive&order=id')).map((c) => c['granted'])).toEqual([false, true, false]);
  });

  test('las notas también preguntan, y lo que trae un atajo no se pierde', async ({ browser }) => {
    const page = await sinAutorizar(browser);
    await page.goto('./?action=add&text=Desde%20Siri');
    await expect(hoja(page).getByRole('heading', { name: 'Esto es solo tuyo' })).toBeVisible();
    await hoja(page).getByRole('checkbox').check();
    await boton(page, 'Continuar').tap();
    await expect(hoja(page).getByRole('textbox')).toHaveValue('Desde Siri');
    await boton(page, 'Anotar').tap();
    await hoja(page).getByRole('button', { name: 'Cerrar', exact: true }).tap();
    // Al crear la cuenta ya no se vuelve a preguntar, y la nota sube.
    await irA(page, /^Cuenta/);
    await boton(page, 'Continuar con correo').tap();
    await expect(hoja(page).getByRole('checkbox')).toHaveCount(2);
    await autoriza(page, 'Continuar con correo');
    await entra(page, correoGratis());
    await alDia(page);
    expect((await lee(page, 'notes?select=text')).map((n) => n['text'])).toEqual(['Desde Siri']);
  });
});

test.describe('las páginas públicas', () => {
  for (const archivo of ['privacidad.html', 'terminos.html']) {
    test(`${archivo} se abre sola, es accesible y no se corta`, async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', (e) => errores.push(e.message));
      await page.route('**/rpc/launch_settings', (r) => r.fulfill({ json: { year: null, month: null, owner: { name: 'Quien Vende <b>', email: 'ayuda@ejemplo.test' } }, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } }));
      await page.goto(archivo);
      // Lo escrito en Administración aparece sin volver a compilar, como texto y nada más.
      await expect(page.getByText('Quien Vende <b>').first()).toBeVisible();
      await expect(page.getByRole('link', { name: 'ayuda@ejemplo.test' }).first()).toHaveAttribute('href', 'mailto:ayuda@ejemplo.test');
      await sinFallas(page, archivo);
      await sinCortes(page, archivo);
      await page.getByRole('link', { name: APP_NAME }).tap();
      await expect(page.locator('#root')).toBeAttached();
      expect(errores).toEqual([]);
    });
  }
  test('con letra al 200 % en un teléfono chico no se cortan, ni la hoja de autorización', async ({ page }) => {
    await letraGrande(page, 360);
    for (const archivo of ['privacidad.html', 'terminos.html']) { await page.goto(archivo); await sinCortes(page, archivo); }
    await page.addInitScript(() => localStorage.setItem('app.entry', '{"done":true}'));
    await page.goto('./');
    await irA(page, /^Cuenta/);
    await boton(page, 'Continuar con correo').tap();
    await sinCortes(page, 'autorización');
    await conCorreo(page);
    await sinCortes(page, 'correo');
  });
});

test('pedir un código sin autorizar no crea nada en el servidor', async ({ browser }) => {
  const page = await sinAutorizar(browser);
  await page.goto('./');
  await irA(page, /^Cuenta/);
  await boton(page, 'Continuar con correo').tap();
  await hoja(page).getByRole('button', { name: 'Cerrar', exact: true }).tap();
  await expect(page.getByLabel('Tu correo')).toHaveCount(0);
  await expect(boton(page, 'Continuar con correo')).toBeVisible();
  expect(await pideCodigo(page, correoGratis())).toMatch(/^\d{6}$/); // al autorizar, sigue normal
});
