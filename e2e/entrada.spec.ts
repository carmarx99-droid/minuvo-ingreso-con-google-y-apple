import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { APP_TAGLINE } from '../src/config/brand.ts';
import { ambiente, boton, guardado, irA, letraGrande, primeraAccion, sinCortes, sinEntrada, sinFallas, sinRed } from './ayuda.ts';
import { alDia, autoriza, codigo, conCorreo, correoGratis, correoNuevo, creaCuenta, entra, NUBE, pideCodigo, telefono } from './nube.ts';

const titulo = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const lamina = (page: Page) => page.locator('.tour-slide:not([inert])');
const enHoy = (page: Page) => expect(titulo(page, 'Dos minutos para ti')).toBeVisible();

/** Un teléfono recién instalado: nadie ha pasado por la entrada. */
async function nuevo(browser: Browser, { direccion = test.info().project.use.baseURL!, iphone }: { direccion?: string; iphone?: 'safari' | 'instalada' } = {}): Promise<Page> {
  const context = await browser.newContext({ baseURL: direccion, viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
  if (iphone) await comoIphone(context, iphone === 'instalada');
  return context.newPage();
}
const comoIphone = (context: BrowserContext, instalada: boolean) =>
  context.addInitScript((value) => { Object.defineProperty(navigator, 'standalone', { value, configurable: true }); }, instalada);
/** La página donde se elige la cuenta de Google; en las pruebas, la de `scripts/cloud.mjs`. */
async function eligeCuenta(page: Page, correo: string) {
  await expect(titulo(page, 'Elige una cuenta')).toBeVisible();
  await page.getByLabel('Correo').fill(correo);
  await boton(page, 'Continuar').tap();
}
/** Autoriza y sale hacia Google. */
async function conGoogle(page: Page) {
  await boton(page, 'Continuar con Google').tap();
  await autoriza(page, 'Continuar con Google');
}
/** Termina el recorrido. Los planes no salen al entrar. */
async function alFinal(page: Page) {
  await boton(page, 'Saltar').tap();
  await expect(page.locator('.entry')).toHaveCount(0);
}

test.describe('la entrada', () => {
  test('de abrir a Hoy: bienvenida y cuatro láminas, sin planes; no se repite', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await expect(titulo(page, APP_TAGLINE)).toBeVisible();
    for (const via of ['Continuar con Google', 'Continuar con correo', 'Explorar sin cuenta']) await expect(boton(page, via)).toBeInViewport();
    await expect(boton(page, /Apple/)).toHaveCount(0); // su cuenta es de pago: no se ofrece lo que no sirve
    await expect(page.getByRole('navigation')).toHaveCount(0);

    await boton(page, 'Explorar sin cuenta').tap();
    for (const [i, t] of ['Sin culpa', 'Mínimo esfuerzo', 'Enfoque con compañía', 'Progreso real'].entries()) {
      await expect(titulo(page, t)).toBeInViewport({ ratio: 1 });
      await expect(page.getByText(`Paso ${i + 1} de 4`)).toBeAttached();
      if (i > 0) await expect(titulo(page, t)).toBeFocused();
      await boton(page, i < 3 ? 'Siguiente' : 'Empezar').tap();
    }
    await enHoy(page);
    await expect(page.getByRole('navigation')).toBeVisible();
    await page.reload();
    await enHoy(page);
  });

  test('Brote y el cielo responden, y Hoy ya sabe cómo llegó', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    const control = page.getByRole('slider', { name: '¿Con cuánta energía llegas hoy?' });
    const figura = page.locator('.ground .brote');
    await expect(figura).toHaveAttribute('data-mood', 'calm');
    await control.fill('5');
    await expect(figura).toHaveAttribute('data-mood', 'rest');
    await expect(control).toHaveAttribute('aria-valuetext', 'Baja');
    await expect(page.getByText('Hoy basta con dos minutos. De verdad')).toBeVisible();
    const frio = await page.locator('.entry').evaluate((e) => getComputedStyle(e).backgroundColor);
    await control.fill('95');
    await expect(figura).toHaveAttribute('data-mood', 'happy');
    expect(await page.locator('.entry').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(frio);
    await boton(page, 'Explorar sin cuenta').tap();
    await alFinal(page);
    await enHoy(page);
    await expect.poll(async () => (await guardado<{ energy: string }>(page, 'day_states')).map((d) => d.energy)).toEqual(['high']);
  });

  test('sin tocar el control no se inventa una respuesta', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await boton(page, 'Explorar sin cuenta').tap();
    await alFinal(page);
    await enHoy(page);
    expect(await guardado(page, 'day_states')).toEqual([]);
  });

  test('las láminas se deslizan con el dedo y cada una se puede probar', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await boton(page, 'Explorar sin cuenta').tap();
    await expect(lamina(page).locator('.demo-count')).toHaveText('12 días con algo hecho');
    await boton(page, 'Hoy').tap();
    await expect(lamina(page).locator('.demo-count')).toHaveText('13 días con algo hecho');

    const dedo = await page.context().newCDPSession(page);
    const desliza = async (de: number, a: number) => {
      const punto = (x: number) => [{ x, y: 250 }];
      await dedo.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punto(de) });
      for (let i = 1; i <= 16; i++) {
        await dedo.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punto(de + ((a - de) * i) / 16) });
        await page.waitForTimeout(16);
      }
      await dedo.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(500);
    };
    await desliza(380, 60);
    await expect(titulo(page, 'Mínimo esfuerzo')).toBeInViewport({ ratio: 1 });
    await expect(lamina(page).getByText('Leer 10 páginas')).toBeVisible();
    await boton(page, 'Día bajo').tap();
    await expect(lamina(page).getByText('Lee una página')).toBeVisible();
    await desliza(60, 380);
    await expect(titulo(page, 'Sin culpa')).toBeInViewport({ ratio: 1 });
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Mínimo esfuerzo')).toBeFocused();
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Enfoque con compañía')).toBeFocused();
    await boton(page, 'Olas').tap();
    await expect(boton(page, 'Olas')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Tu planta está creciendo')).toBeVisible();
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Progreso real')).toBeFocused();
    // Al pasar de lámina se calla.
    await boton(page, 'Volver').tap();
    await expect(titulo(page, 'Enfoque con compañía')).toBeFocused();
    await expect(boton(page, 'Olas')).toHaveAttribute('aria-pressed', 'false');
    for (const t of ['Mínimo esfuerzo', 'Sin culpa']) {
      await boton(page, 'Volver').tap();
      await expect(titulo(page, t)).toBeFocused();
    }
    await boton(page, 'Volver').tap();
    await expect(titulo(page, APP_TAGLINE)).toBeFocused();
  });

  test('funciona entera sin internet', async ({ browser }) => {
    const page = await nuevo(browser);
    // Las láminas pasan sin animación: tocar mientras se deslizaban las movía y la prueba fallaba de vez en cuando.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await sinRed(page);
    await page.reload();
    await conGoogle(page);
    await expect(page.getByRole('alert')).toHaveText('Sin conexión. Puedes explorar sin cuenta y entrar después.');
    await boton(page, 'Explorar sin cuenta').tap();
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Mínimo esfuerzo')).toBeFocused();
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Enfoque con compañía')).toBeFocused();
    // La lámina termina de deslizarse: buscar el botón a mitad de camino la devolvería.
    await expect.poll(() => page.locator('.tour-track').evaluate((e) => Math.round(e.scrollLeft / e.clientWidth * 100))).toBe(200);
    await boton(page, 'Lluvia').tap();
    await expect(page.getByText('Tu planta está creciendo')).toBeVisible();
    await alFinal(page);
    await boton(page, 'Bajar el ruido').tap();
    await boton(page, 'Empezar (2 min)').tap();
    await boton(page, 'Hecho').tap();
    await boton(page, 'Sí, repetir').tap();
    await expect(titulo(page, 'Listo por hoy')).toBeVisible();
  });

  test('quien ya usa la app no la ve al actualizar', async ({ browser }) => {
    const page = await nuevo(browser);
    await sinEntrada(page.context());
    await primeraAccion(page);
    await page.context().addInitScript(() => localStorage.removeItem('app.entry')); // como quien viene de la versión anterior
    await page.reload();
    await expect(titulo(page, 'Listo por hoy')).toBeVisible();
    await expect(page.locator('.entry')).toHaveCount(0);
  });
});

test.describe('planes', () => {
  /** Plus se abre cuando la persona lo busca, desde Más. */
  async function aPlus(browser: Browser) {
    const page = await nuevo(browser);
    await page.goto('./');
    await boton(page, 'Explorar sin cuenta').tap();
    await alFinal(page);
    await irA(page, /^Plus/);
    return page;
  }

  test('sin enlace de Hotmart, el botón lo dice y deja seguir con lo gratis', async ({ browser }) => {
    const page = await aPlus(browser);
    await expect(page.getByRole('radio', { name: /Plan anual/ })).toBeChecked();
    for (const dato of ['US$39.00', 'US$6.99', 'Ahorras 53\u00a0%', 'Equivale a US$3.25/mes o US$0.11/día', '15 días de garantía.']) await expect(page.getByText(dato, { exact: true })).toBeVisible();
    await page.getByRole('radio', { name: /Plan mensual/ }).tap();
    await boton(page, 'Continuar con el plan mensual').tap();
    const hoja = page.getByRole('dialog');
    await expect(hoja.getByRole('heading', { name: 'El pago se está configurando' })).toBeVisible();
    await expect(hoja).toContainText('El plan mensual todavía no se puede pagar desde aquí.');
    await sinFallas(page, 'pago sin configurar');
    await boton(page, 'Seguir con lo gratis').tap();
    await expect(hoja).toBeHidden();
    await expect(page.getByRole('navigation').getByRole('button')).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
  });

  test('quien ya compró tiene a mano entrar con su correo', async ({ browser }) => {
    const page = await aPlus(browser);
    await expect(boton(page, 'Entrar con el correo de mi compra')).toBeVisible();
  });

  test('quien ya tiene Plus llega con todo abierto', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await entra(page, correoNuevo());
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
    await alFinal(page);
    await enHoy(page);
    await expect(page.getByRole('navigation').getByRole('button')).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
  });
});

/** El enlace del último correo, como lo trae la plantilla de fábrica de Supabase. */
const enlaceDe = async (correo: string) => /href="([^"]+)"/.exec(await (await fetch(`${NUBE}/_mail?to=${correo}`)).text())![1]!.replaceAll('&amp;', '&');

test.describe('entrar', () => {
  test('con correo, una cuenta nueva sigue al recorrido', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await boton(page, 'Continuar con correo').tap();
    await sinFallas(page, 'autorización');
    await conCorreo(page);
    await sinFallas(page, 'correo');
    const correo = correoGratis();
    const c = await pideCodigo(page, correo);
    await page.reload(); // el iPhone cerró la app mientras miraba el correo
    await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
    await page.waitForTimeout(1100); // el servidor pide un segundo entre uno y otro
    await boton(page, 'Enviar otro').tap();
    await expect(page.getByRole('dialog').getByText('Enviamos otro código')).toBeVisible();
    await page.getByLabel('Código').fill(await codigo(correo, c));
    await boton(page, 'Entrar').tap();
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(boton(page, 'Volver')).toHaveCount(0); // ya entró: no hay a qué volver
    await alFinal(page);
    await enHoy(page);
    await irA(page, /^Cuenta/);
    await alDia(page);
  });

  test('una cuenta con lo suyo va directo a Hoy, sin recorrido ni planes', async ({ browser }) => {
    const correo = correoGratis();
    const viejo = await nuevo(browser);
    await sinEntrada(viejo.context());
    await primeraAccion(viejo);
    await creaCuenta(viejo, correo);
    for (const via of ['correo', 'Google']) {
      const page = await nuevo(browser);
      await page.goto('./');
      if (via === 'Google') await conGoogle(page);
      if (via === 'correo') await entra(page, correo);
      else await eligeCuenta(page, correo); // mismo correo confirmado: es la misma cuenta
      await expect(page.getByText('Listo. Aquí está lo tuyo')).toBeVisible();
      await expect(page.getByRole('checkbox', { name: 'Meditar 5 minutos' })).toBeVisible();
      await expect(page.locator('.entry')).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole('checkbox', { name: 'Meditar 5 minutos' })).toBeVisible();
    }
  });

  test('con Google, una cuenta nueva vuelve al recorrido con su energía guardada', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await page.getByRole('slider').fill('10');
    await conGoogle(page);
    await eligeCuenta(page, correoGratis());
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    expect(await page.evaluate(() => localStorage.getItem('app.trip'))).toBe('null'); // el secreto se usa una vez
    await alFinal(page);
    await enHoy(page);
    await expect.poll(async () => (await guardado<{ energy: string }>(page, 'day_states')).map((d) => d.energy)).toEqual(['low']);
    await page.reload();
    await enHoy(page);
    await irA(page, /^Cuenta/);
    await alDia(page);
  });

  test('si cancela en Google vuelve a la bienvenida y puede seguir', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    await conGoogle(page);
    await page.getByRole('link', { name: 'Cancelar' }).tap();
    await expect(page.getByRole('alert')).toHaveText('No terminaste de entrar con Google. Intenta otra vez o usa tu correo.');
    expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('');
    await boton(page, 'Continuar con Google').tap();
    await expect(titulo(page, 'Elige una cuenta')).toBeVisible();
    await page.goBack(); // o vuelve con el gesto de atrás
    await expect(boton(page, 'Continuar con Google')).toBeEnabled();
    await boton(page, 'Explorar sin cuenta').tap();
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
  });

  /** Responde como Supabase con unos proveedores encendidos y otros no. */
  const conProveedores = (page: Page, external: Record<string, boolean>) =>
    page.route('**/auth/v1/settings', (r) => r.fulfill({ json: { external }, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' } }));
  test('Google sin activar lo dice aquí mismo, sin salir de la app', async ({ browser }) => {
    const page = await nuevo(browser);
    await conProveedores(page, { google: false, apple: false, email: true });
    await page.goto('./');
    await conGoogle(page);
    await expect(page.getByRole('alert')).toHaveText('Entrar con Google no está disponible en este momento. Usa tu correo: funciona igual.');
    await sinFallas(page, 'aviso');
    expect(page.url()).toBe('http://localhost:4173/');
    for (const via of ['Google', 'correo']) await expect(boton(page, `Continuar con ${via}`)).toBeEnabled();
  });

  test('si la app no está entre las direcciones permitidas no sale: nadie termina en otra parte', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.route('**/functions/v1/health*', (r) => r.fulfill({ json: { returns: false }, headers: { 'Access-Control-Allow-Origin': '*' } }));
    const salidas: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/authorize')) salidas.push(r.url()); });
    await page.goto('./');
    await conGoogle(page);
    await expect(page.getByRole('alert')).toHaveText('Entrar con Google no está disponible en este momento. Usa tu correo: funciona igual.');
    expect([salidas, page.url()]).toEqual([[], 'http://localhost:4173/']);
  });
  test('la nube confirma las direcciones: la de la app sí, otra no', async () => {
    const pregunta = async (app: string) => (await (await fetch(`${NUBE}/functions/v1/health?app=${encodeURIComponent(app)}`)).json()) as unknown;
    expect(await pregunta('http://localhost:4173/')).toEqual({ returns: true });
    expect(await pregunta('https://otra.ejemplo.com/')).toEqual({ returns: false });
  });

  test('el enlace del correo vuelve a la app y entra solo en el teléfono que lo pidió', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./');
    const correo = correoGratis();
    await pideCodigo(page, correo);
    await page.goto(await enlaceDe(correo));
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
    expect(page.url()).toBe('http://localhost:4173/'); // ni las llaves quedan en la dirección
    // El mismo enlace, otra vez: ya se usó.
    await page.goto(await enlaceDe(correo));
    await expect(page.getByText('Ese enlace ya se usó o venció. Pide otro código.').first()).toBeVisible();
  });
  test('en otro teléfono pregunta antes, y si no es suyo no entra', async ({ browser }) => {
    const [pide, abre] = [await nuevo(browser), await nuevo(browser)];
    const correo = correoGratis();
    await pide.goto('./');
    await pideCodigo(pide, correo);
    await abre.goto(await enlaceDe(correo));
    const hoja = abre.getByRole('dialog');
    await expect(hoja).toContainText(`Abriste el enlace que llegó a ${correo}. ¿Es tu correo?`);
    await sinFallas(abre, 'enlace de otro teléfono');
    await boton(abre, 'No es mío').tap();
    await expect(hoja).toBeHidden();
    expect(await abre.evaluate(() => localStorage.getItem('app.session'))).toBeNull();
    await pide.reload();
    await pide.waitForTimeout(1100);
    await boton(pide, 'Enviar otro').tap();
    await expect(pide.getByText('Enviamos otro código')).toBeVisible();
    await abre.goto(await enlaceDe(correo));
    await autoriza(abre, 'Sí, entrar');
    await expect(titulo(abre, 'Sin culpa')).toBeVisible();
  });

  test('un código que no pidió esta app se ignora', async ({ browser }) => {
    const page = await nuevo(browser);
    const pedidos: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/token')) pedidos.push(r.url()); });
    await page.goto('./?code=robado');
    await expect(titulo(page, APP_TAGLINE)).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    expect(pedidos).toEqual([]);
  });

  test('desde Cuenta también se entra con Google', async ({ browser }) => {
    const page = await telefono(browser);
    await primeraAccion(page);
    await irA(page, /^Cuenta/);
    await sinFallas(page, 'cuenta');
    await conGoogle(page);
    await eligeCuenta(page, correoGratis());
    await expect(page.getByText('Listo. Lo tuyo ya está en tu cuenta')).toBeVisible();
    await irA(page, /^Cuenta/);
    await alDia(page);
  });
});

test.describe('iPhone', () => {
  test('instalada: Google se abre aparte y la app recoge la sesión', async ({ browser }) => {
    const page = await nuevo(browser, { iphone: 'instalada' });
    const lista = page.waitForResponse(/settings/); // antes de abrir: puede llegar enseguida
    await page.goto('./');
    await expect(boton(page, 'Instalar')).toHaveCount(0);
    await lista;
    const otra = page.waitForEvent('popup');
    await conGoogle(page);
    const google = await otra;
    await expect(page.getByText('Termina de entrar con Google en la otra ventana')).toBeVisible();
    await eligeCuenta(google, correoGratis());
    await expect.poll(() => google.isClosed()).toBe(true);
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
  });

  test('instalada: cerrar la ventana sin entrar no deja nada trabado', async ({ browser }) => {
    const page = await nuevo(browser, { iphone: 'instalada' });
    await page.goto('./');
    const otra = page.waitForEvent('popup');
    await conGoogle(page);
    const google = await otra;
    await google.getByRole('link', { name: 'Cancelar' }).tap();
    await expect(titulo(google, 'Esta ventana no llegó a la app')).toBeVisible();
    await google.close();
    await boton(page, 'Cancelar').tap();
    await expect(boton(page, 'Continuar con correo')).toBeEnabled();
  });

  test('instalada: si el teléfono no deja abrirla, ofrece el correo', async ({ browser }) => {
    const page = await nuevo(browser, { iphone: 'instalada' });
    await page.addInitScript(() => { window.open = () => null; });
    await page.goto('./');
    await conGoogle(page);
    await expect(page.getByRole('alert')).toHaveText('Tu teléfono no dejó abrir Google. Toca otra vez o usa tu correo.');
  });

  test('si Google volvió a un Safari que no comparte nada, lo explica', async ({ browser }) => {
    const page = await nuevo(browser, { iphone: 'safari' });
    await page.goto('./?code=de-la-app-instalada');
    await expect(titulo(page, 'Esta ventana no llegó a la app')).toBeVisible();
    await expect(page.getByText(/entra con tu correo/)).toBeVisible();
    await sinFallas(page, 'ventana perdida');
  });

  test('en Safari explica cómo instalarla antes de explorar sin cuenta', async ({ browser }) => {
    const page = await nuevo(browser, { iphone: 'safari' });
    await page.goto('./');
    await boton(page, 'Explorar sin cuenta').tap();
    await expect(page.getByRole('dialog')).toContainText('Elige «Agregar a Inicio»');
    await sinFallas(page, 'instalar');
    await boton(page, 'Seguir en Safari').tap();
    await expect(titulo(page, 'Sin culpa')).toBeVisible();
  });
});

test.describe('se ve y se lee', () => {
  test.slow();
  for (const [nombre, prepara] of [
    ['claro', () => Promise.resolve()],
    ['oscuro', (p: Page) => ambiente(p, 'plum', 'dark')],
    ['letra al 200 %', (p: Page) => letraGrande(p, 390)],
    ['iPhone SE', (p: Page) => p.setViewportSize({ width: 375, height: 667 })],
    ['acostado', (p: Page) => p.setViewportSize({ width: 844, height: 390 })],
  ] as const) {
    test(`accesible y sin cortes, ${nombre}`, async ({ browser }) => {
      const page = await nuevo(browser);
      await prepara(page);
      const revisa = async (donde: string) => { await sinFallas(page, donde); await sinCortes(page, donde); };
      await page.goto('./');
      await expect(titulo(page, APP_TAGLINE)).toBeVisible();
      await page.waitForTimeout(1200);
      for (const v of ['0', '50', '100']) {
        await page.getByRole('slider').fill(v);
        await revisa(`bienvenida ${v}`);
      }
      await boton(page, 'Explorar sin cuenta').tap();
      for (const t of ['Sin culpa', 'Mínimo esfuerzo', 'Enfoque con compañía', 'Progreso real']) {
        await expect(titulo(page, t)).toBeInViewport();
        await page.waitForTimeout(500);
        await revisa(t);
        if (t === 'Progreso real') {
          await boton(page, 'Con 10 minutos').tap();
          await revisa('simulador');
        }
        await boton(page, t === 'Progreso real' ? 'Empezar' : 'Siguiente').tap();
      }
      await enHoy(page);
      await revisa('Hoy');
    });
  }

  test('con movimiento reducido nada se desliza ni crece solo', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    expect(await page.locator('.sun').evaluate((e) => getComputedStyle(e).animationName)).toBe('none');
    await boton(page, 'Explorar sin cuenta').tap();
    await boton(page, 'Siguiente').tap();
    await expect(titulo(page, 'Mínimo esfuerzo')).toBeFocused();
    expect(await page.locator('.tour-track').evaluate((e) => Math.round(e.scrollLeft / e.clientWidth))).toBe(1);
  });
});

test.describe('cómo llega', () => {
  test('desde Instagram avisa que abra en el navegador y no ofrece Google', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL!, locale: 'es-CO', hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0' });
    const page = await context.newPage();
    await page.goto('./?de=ig');
    await expect(page.getByText(/Estás dentro de Instagram/)).toBeVisible();
    await expect(boton(page, 'Continuar con Google')).toHaveCount(0);
    await expect(boton(page, 'Continuar con correo')).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
    expect(await page.evaluate(() => localStorage.getItem('app.channel'))).toBe('"ig"');
    await sinFallas(page, 'navegador de Instagram');
  });

  test('al volver de Hotmart da las gracias y, sin cuenta, lleva directo a entrar con el correo', async ({ browser }) => {
    const page = await nuevo(browser);
    await page.goto('./?compra=1');
    const hoja = page.getByRole('dialog');
    await expect(hoja.getByRole('heading', { name: 'Gracias por tu compra' })).toBeVisible();
    await sinFallas(page, 'compra');
    await boton(page, 'Entrar con el correo de mi compra').tap();
    // Quien acaba de pagar no vuelve a ver precios.
    await expect(page.getByRole('heading', { name: 'Cuenta', level: 1 })).toBeVisible();
    await expect(page.getByText(/US\$/)).toHaveCount(0);
  });
});
