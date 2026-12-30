import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { APP_ID } from '../src/config/brand.ts';
import { agregar, boton, guardado, irA, irAHoy, primeraAccion, sinCortes, sinFallas } from './ayuda.ts';
import { bolsillo, cliente, pasa, pedidos, responde, type Sistema } from './bolsillo.ts';
import { alDia, autoriza, correoGratis, creaCuenta, NUBE } from './nube.ts';

/** La app de App Store y Google Play, compilada como se envía. El teléfono y las tiendas son de mentira; la cuenta, la de la nube local. */
const SISTEMAS: readonly Sistema[] = ['android', 'iphone'];
const TIENDA_DE = { android: 'Google Play', iphone: 'App Store' } as const;
const irAPlus = (page: Page) => irA(page, /^Plus/);
const mayor = async (page: Page, seguir: string) => {
  const hoja = page.getByRole('dialog');
  await hoja.getByLabel(/Tengo 18 años o más/).check();
  await hoja.getByRole('button', { name: seguir }).tap();
};

for (const sistema of SISTEMAS) {
  test.describe(sistema, () => {
    test('abre sin nada de la web: ni Hotmart, ni instalar, ni otra tienda', async ({ browser }) => {
      const page = await bolsillo(browser, sistema, { entrada: true });
      const fuera: string[] = [];
      page.on('request', (r) => { if (!/^(http:\/\/localhost:4176|data:|blob:)/.test(r.url())) fuera.push(r.url()); });
      await page.goto('./');
      await expect(boton(page, 'Probar sin cuenta')).toBeVisible();
      await expect.poll(() => pedidos(page, 'SplashScreen', 'hide')).toHaveLength(1);
      await boton(page, 'Probar sin cuenta').tap();
      await page.evaluate(() => { localStorage.setItem('app.entry', '{"done":true}'); });
      await page.reload();
      for (const fila of [/^Plus/, /^Cuenta/, /^Avisos/, /^Copia/, /^Estado/]) {
        await irA(page, fila);
        const texto = await page.locator('body').innerText();
        expect(texto, String(fila)).not.toMatch(/hotmart|safari|chrome|pantalla de inicio|navegador|fundador|US\$/i);
        expect(texto, String(fila)).not.toMatch(sistema === 'android' ? /App Store|iPhone|Apple/ : /Google Play|Android/);
        await page.goBack();
      }
      expect(fuera).toEqual([]);
      // Sin haber abierto Plus no se habla con la tienda; aquí ya se abrió.
      await expect(page.getByText('Administración')).toHaveCount(0);
    });

    test('la franja de la hora y la de abajo siguen el color de la pantalla', async ({ browser }) => {
      const page = await bolsillo(browser, sistema, { entrada: true });
      await page.goto('./');
      const franjas = async () => (await pedidos(page, 'Edges', 'paint')).at(-1);
      await expect(boton(page, 'Probar sin cuenta')).toBeVisible();
      if (sistema === 'iphone') return expect(await franjas()).toBeUndefined(); // ahí la app llega hasta el borde
      await expect.poll(async () => (await franjas())?.['bottom']).toBe('#f2f7f5');
      const media = (await franjas())!['top'];
      expect(media).toMatch(/^#[0-9a-f]{6}$/);
      await page.getByRole('slider').fill('100');
      await expect.poll(async () => (await franjas())!['top']).not.toBe(media);
      // Hoy tiene su propio encabezado.
      const alta = (await franjas())!['top'];
      await boton(page, 'Probar sin cuenta').tap();
      await expect.poll(async () => (await franjas())!['top']).not.toBe(alta);
      await page.evaluate(() => { localStorage.setItem('app.entry', '{"done":true}'); localStorage.setItem('app.appearance', '{"ambient":"plum"}'); });
      await page.reload();
      await expect(page.getByRole('navigation')).toBeVisible();
      // La barra de secciones flota sobre el fondo; la hora va sobre el encabezado.
      const color = (parte: string) => page.locator(parte).first().evaluate((el) => `#${[...getComputedStyle(el).backgroundColor.matchAll(/\d+/g)].slice(0, 3).map(([n]) => Number(n).toString(16).padStart(2, '0')).join('')}`);
      await expect.poll(franjas).toEqual({ top: await color('.top'), bottom: await color('body') });
    });

    test('compra el plan anual sin cuenta, con el precio de la tienda, y Plus se abre', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      await irAPlus(page);
      await expect(page.getByText('$ 169.900 / año')).toBeVisible();
      await expect(page.getByText('Sale a $ 14.158 al mes')).toBeVisible();
      await expect(page.getByText('Ahorras 53 %')).toBeVisible();
      await expect(page.getByText(`Se cobra en tu cuenta de ${TIENDA_DE[sistema]} y se renueva sola cada año`)).toBeVisible();
      for (const enlace of ['Política de datos', 'Términos']) await expect(boton(page, enlace)).toBeVisible();
      // Solo un número interno: sin correo ni identificadores del aparato.
      expect(await pedidos(page, 'Purchases', 'configure')).toEqual([expect.objectContaining({ apiKey: sistema === 'android' ? 'goog_prueba' : 'appl_prueba', automaticDeviceIdentifierCollectionEnabled: false })]);
      expect((await pedidos(page, 'Purchases', 'configure'))[0]!['appUserID'] ?? null).toBeNull();
      await responde(page, { 'Purchases.purchasePackage': cliente(sistema, true), 'Purchases.getCustomerInfo': cliente(sistema, true) });
      await boton(page, 'Continuar con el plan anual').tap();
      await mayor(page, 'Continuar con el plan anual');
      await expect(page.getByText('Restaurar compras')).toHaveCount(0);
      expect(await pedidos(page, 'Purchases', 'purchasePackage')).toEqual([{ aPackage: expect.objectContaining({ packageType: 'ANNUAL' }) as unknown }]);
      expect(await guardado(page, 'meta')).toContainEqual({ key: 'store_plan', value: { source: sistema === 'android' ? 'google_play' : 'app_store', kind: 'subscription', state: 'active', valid_until: '2027-12-25T15:00:00.000Z', renews_at: '2027-12-25T15:00:00.000Z' } });
      // Sigue abierto al volver, y se administra en la tienda.
      await page.reload();
      await irAPlus(page);
      await expect(page.getByText(/Se renueva/)).toBeVisible();
      await boton(page, 'Administrar suscripción').tap();
      await expect.poll(() => pedidos(page, 'Browser', 'open')).toEqual([expect.objectContaining({ url: sistema === 'android' ? 'https://play.google.com/store/account/subscriptions' : 'https://apps.apple.com/account/subscriptions' })]);
    });

    test('cerrar la hoja de pago no reclama; pendiente y fallida se explican', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      await irAPlus(page);
      await page.getByRole('radio', { name: /Plan mensual/ }).check();
      const comprar = boton(page, 'Continuar con el plan mensual');
      await responde(page, { 'Purchases.purchasePackage': { falla: { code: '1', message: 'Purchase was cancelled.' } } });
      await comprar.tap();
      await mayor(page, 'Continuar con el plan mensual');
      await expect(comprar).toBeEnabled();
      await expect(page.locator('p.notice')).toHaveCount(0);
      await responde(page, { 'Purchases.purchasePackage': { falla: { code: '20', message: 'The payment is pending.' } } });
      await comprar.tap();
      await expect(page.getByText('Tu compra está pendiente. Cuando la tienda la confirme, Plus se abre solo.')).toBeVisible();
      await responde(page, { 'Purchases.purchasePackage': { falla: { code: '2', message: 'There was a problem with the store.' } } });
      await comprar.tap();
      await expect(page.getByText('La compra no se completó. No se cobró nada. Intenta otra vez.')).toBeVisible();
      expect((await pedidos(page, 'Purchases', 'purchasePackage')).at(-1)).toEqual({ aPackage: expect.objectContaining({ packageType: 'MONTHLY' }) as unknown });
    });

    test('restaurar: si no hay nada lo dice, y si hay, abre Plus', async ({ browser }) => {
      const page = await bolsillo(browser, sistema, { responde: { 'Purchases.restorePurchases': cliente(sistema, false) } });
      await page.goto('./');
      await irAPlus(page);
      await boton(page, 'Restaurar compras').tap();
      await expect(page.getByText('No encontramos una compra activa en esta cuenta de la tienda.')).toBeVisible();
      await responde(page, { 'Purchases.restorePurchases': cliente(sistema, true) });
      await boton(page, 'Restaurar compras').tap();
      await expect(page.getByText('Plus está activo. Ya está todo abierto')).toBeVisible();
      await expect(boton(page, 'Administrar suscripción')).toBeVisible();
    });

    test('si la tienda no da planes o no hay internet, lo dice y deja intentar', async ({ browser }) => {
      const page = await bolsillo(browser, sistema, { responde: { 'Purchases.getOfferings': { falla: { code: '10', message: 'Error performing request.' } } } });
      await page.goto('./');
      await irAPlus(page);
      await expect(page.getByRole('alert')).toHaveText('No se pudo abrir la tienda. Revisa tu conexión e intenta otra vez.');
      await responde(page, { 'Purchases.getOfferings': { current: null, all: {} } });
      await boton(page, 'Intentar de nuevo').tap();
      await expect(page.getByText(/^Los planes no están disponibles en este momento/)).toBeVisible();
      await expect(boton(page, 'Restaurar compras')).toBeVisible();
    });

    test('un aviso al día, solo si la persona lo enciende, y se apaga igual', async ({ browser }) => {
      const page = await bolsillo(browser, sistema, { responde: { 'LocalNotifications.requestPermissions': { display: 'denied' } } });
      await page.goto('./');
      await irA(page, /^Avisos/);
      expect(await pedidos(page, 'LocalNotifications', 'requestPermissions')).toEqual([]);
      await boton(page, 'Almorzar, 13:00').tap();
      await expect(page.getByText(/^Tu teléfono no permite avisos/)).toBeVisible();
      await expect(boton(page, 'Sin aviso')).toHaveAttribute('aria-pressed', 'true');
      await responde(page, { 'LocalNotifications.requestPermissions': { display: 'granted' } });
      await boton(page, 'Almorzar, 13:00').tap();
      await expect(boton(page, 'Almorzar, 13:00')).toHaveAttribute('aria-pressed', 'true');
      const [puesto] = await pedidos(page, 'LocalNotifications', 'schedule');
      expect(puesto).toEqual({ notifications: [expect.objectContaining({ body: 'Con 2 minutos basta. Si hoy no se puede, no pasa nada.', schedule: { on: { hour: 13, minute: 0 }, allowWhileIdle: true } })] });
      await boton(page, 'Sin aviso').tap();
      await expect(boton(page, 'Sin aviso')).toHaveAttribute('aria-pressed', 'true');
      expect((await pedidos(page, 'LocalNotifications', 'cancel')).length).toBeGreaterThan(1);
    });

    test('sin cuenta también se borra todo del teléfono', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      await primeraAccion(page);
      await irAHoy(page);
      expect((await guardado(page, 'items')).length).toBeGreaterThan(0);
      await irA(page, /^Cuenta/);
      await expect(page.getByText(/Lo tuyo no pasa solo a esta app/)).toBeVisible();
      await boton(page, 'Borrar todo de este teléfono').tap();
      const otra = page.waitForEvent('load');
      await page.getByRole('dialog').getByRole('button', { name: 'Borrar todo' }).tap();
      await otra;
      await expect(page.getByRole('main')).toBeVisible();
      expect(await guardado(page, 'items')).toEqual([]);
      expect(await guardado(page, 'item_logs')).toEqual([]);
    });

    test('entra con Google en el navegador seguro del teléfono y vuelve a la app', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      await irA(page, /^Cuenta/);
      await boton(page, 'Continuar con Google').tap();
      await autoriza(page, 'Continuar con Google');
      await expect.poll(async () => (await pedidos(page, 'Browser', 'open')).length).toBe(1);
      const salida = String((await pedidos(page, 'Browser', 'open'))[0]!['url']);
      expect(salida).toContain(`redirect_to=${encodeURIComponent(`${APP_ID}://entrar`)}`);
      const google = await browser.newPage();
      const correo = correoGratis();
      await google.goto(salida);
      await google.getByLabel('Correo').fill(correo);
      const vuelta = google.waitForResponse((r) => r.url().startsWith(`${NUBE}/auth/v1/callback`) && r.status() === 302);
      await google.getByRole('button', { name: 'Continuar' }).click();
      const enlace = (await vuelta).headers()['location']!;
      expect(enlace.startsWith(`${APP_ID}://entrar?code=`)).toBe(true);
      await pasa(page, 'App', 'appUrlOpen', { url: enlace });
      await alDia(page);
      await expect(page.getByText(correo)).toBeVisible();
      expect((await pedidos(page, 'Browser', 'close')).length).toBeGreaterThan(0);
    });

    test('la cuenta se borra desde la app, y avisa que el cobro se cancela en la tienda', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      const correo = correoGratis();
      await creaCuenta(page, correo);
      await boton(page, 'Eliminar cuenta y todos mis datos').tap();
      const hoja = page.getByRole('dialog');
      await expect(hoja.getByText(/borrar tu cuenta no cancela el cobro/)).toBeVisible();
      await hoja.getByRole('button', { name: /Eliminar/ }).tap();
      await expect(hoja).toBeHidden();
      await irA(page, /^Cuenta/);
      await expect(boton(page, 'Continuar con correo')).toBeVisible();
      await expect(page.getByText(correo)).toHaveCount(0);
    });

    test('las pantallas propias son accesibles y no se cortan', async ({ browser }) => {
      const page = await bolsillo(browser, sistema);
      await page.goto('./');
      for (const fila of [/^Plus/, /^Avisos/, /^Cuenta/]) {
        await irA(page, fila);
        if (String(fila).includes('Plus')) await expect(page.getByText('$ 169.900 / año')).toBeVisible();
        await sinFallas(page, String(fila));
        for (const width of [320, 430]) {
          await page.setViewportSize({ width, height: 932 });
          await sinCortes(page, `${String(fila)} a ${width}`);
        }
        await page.goBack();
      }
    });
  });
}

test('en Android, volver cierra lo que esté abierto y, sin nada abierto, deja la app atrás', async ({ browser }) => {
  const page = await bolsillo(browser, 'android');
  await page.goto('./');
  await agregar(page, 'Regar la mata');
  await irA(page, /^Apariencia/);
  await pasa(page, 'App', 'backButton');
  await expect(boton(page, /^Apariencia/)).toBeVisible();
  await irAHoy(page);
  await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
  await expect(page.getByRole('dialog')).toBeVisible();
  await pasa(page, 'App', 'backButton');
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(await pedidos(page, 'App', 'minimizeApp')).toEqual([]);
  await pasa(page, 'App', 'backButton');
  await expect.poll(() => pedidos(page, 'App', 'minimizeApp')).toHaveLength(1);
});

test('marcar algo se siente en el dedo, y la copia sale por el menú del teléfono', async ({ browser }) => {
  const page = await bolsillo(browser, 'iphone');
  await page.goto('./');
  await agregar(page, 'Regar la mata');
  await boton(page, 'Hecho').tap();
  await expect.poll(async () => (await pedidos(page, 'Haptics', 'impact')).length).toBeGreaterThan(0);
  await irA(page, /^Copia/);
  await boton(page, 'Guardar una copia').tap();
  await expect.poll(() => pedidos(page, 'Share', 'share')).toEqual([{ files: ['file:///cache/imagen.png'] }]);
  const [archivo] = await pedidos(page, 'Filesystem', 'writeFile');
  expect(archivo).toEqual(expect.objectContaining({ directory: 'CACHE', path: expect.stringMatching(/\.json$/) }));
  expect(Buffer.from(String(archivo!['data']), 'base64').toString()).toContain('"items"');
});

const CARA = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
test('en iPhone, Apple entra con su propia hoja y una huella de un solo uso', async ({ browser }) => {
  const page = await bolsillo(browser, 'iphone', { responde: { 'AppleLogin.authorize': { token: 'identidad.de.apple', code: 'codigo' }, 'AppleLogin.button': { image: CARA } } });
  await page.route('**/auth/v1/settings', (r) => r.fulfill({ json: { external: { google: true, apple: true, email: true } } }));
  let enviado: Record<string, unknown> = {};
  await page.route('**/auth/v1/token?grant_type=id_token', (r) => { enviado = r.request().postDataJSON() as typeof enviado; return r.fulfill({ status: 400, json: { code: 'bad_jwt', message: 'x' } }); });
  await page.goto('./');
  await irA(page, /^Cuenta/);
  // El botón de Apple lo dibuja el iPhone, a la medida exacta: negro de día. El de Google lleva su logo.
  const cara = boton(page, 'Continuar con Apple').locator('img');
  await expect(cara).toHaveAttribute('src', CARA);
  await expect.poll(() => cara.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  const medida = (await boton(page, 'Continuar con Apple').boundingBox())!;
  expect((await pedidos(page, 'AppleLogin', 'button')).at(-1)).toEqual({ width: Math.round(medida.width), height: Math.round(medida.height), radius: expect.any(Number), dark: false });
  await expect.poll(() => boton(page, 'Continuar con Google').locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  // Apple va de primera y del mismo tamaño que Google.
  const [apple, google] = [(await boton(page, 'Continuar con Apple').boundingBox())!, (await boton(page, 'Continuar con Google').boundingBox())!];
  expect(apple.y).toBeLessThan(google.y);
  expect(apple.height).toBe(google.height);
  await boton(page, 'Continuar con Apple').tap();
  await autoriza(page, 'Continuar con Apple');
  await expect.poll(() => enviado['id_token']).toBe('identidad.de.apple');
  expect(enviado['provider']).toBe('apple');
  const [pedido] = await pedidos(page, 'AppleLogin', 'authorize');
  expect(pedido!['nonce']).toBe(createHash('sha256').update(String(enviado['nonce'])).digest('hex'));
  // Cerrar la hoja no es un error grave: se puede intentar otra vez.
  await responde(page, { 'AppleLogin.authorize': { falla: { message: 'canceled' } } });
  await boton(page, 'Continuar con Apple').tap();
  await expect(page.getByRole('alert')).toContainText('No terminaste de entrar con Apple');
});
