import { expect, test, type Page } from '@playwright/test';
import { cancellation, purchase } from '../supabase/tests/hotmart.ts';
import { agregar, boton, guardado, irA, irAHoy, letraGrande, primeraAccion, sinCortes, sinFallas, sinRed } from './ayuda.ts';
import { alDia, codigo, correoGratis, creaCuenta, entra, NUBE, telefono } from './nube.ts';

/** La misma app, con los enlaces de Hotmart puestos. */
const VENTA = 'http://localhost:4174/';
const HOTTOK = 'hottok-local-de-prueba';
/** Lo que hace Hotmart: enviar un aviso a la función. */
async function hotmart(aviso: object, hottok = HOTTOK): Promise<[number, string]> {
  const r = await fetch(`${NUBE}/functions/v1/hotmart`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-HOTMART-HOTTOK': hottok }, body: JSON.stringify(aviso) });
  return [r.status, ((await r.json()) as { result: string }).result];
}
let n = 0;
/** Una transacción y un suscriptor nuevos: las pruebas comparten la base. */
const nueva = () => `${Date.now()}${process.pid}${n++}`;
const barra = (page: Page) => page.getByRole('navigation').getByRole('button').allTextContents();
const irAPlus = (page: Page) => irA(page, /^Plus/);
const revisa = async (page: Page) => { await boton(page, 'Revisar otra vez').tap(); };

test.describe('el plan', () => {
  test('gratis queda Hoy completo, y Plus solo se ofrece en Más', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    await primeraAccion(page);
    expect(await barra(page)).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    for (const pestana of ['Hoy', 'Enfoque', 'Crecer']) {
      await page.getByRole('navigation').getByRole('button', { name: pestana }).tap();
      await expect(page.getByRole('main')).toBeVisible();
      // Hoy solo celebra lo hecho y nombra la semana de regalo: ni precio ni botón de compra.
      await expect(page.getByText(/Plus|precio|comprar/i)).toHaveText(pestana === 'Hoy' ? ['Llevas 1 de 3 días para abrir tu semana de Plus'] : []);
      await expect(page.getByRole('main').getByRole('button', { name: /Plus/ })).toHaveCount(0);
    }
    // En Más todo sigue a la vista: Conectores lleva su candado y dice cómo abrirlo.
    await irA(page, /^Conectores Plus/);
    await expect(page.getByRole('heading', { name: 'Plus', level: 1 })).toBeVisible();
    await irAPlus(page);
    // El botón se ve sin bajar, con la garantía justo debajo.
    const comprar = boton(page, 'Continuar con el plan anual');
    await expect(comprar).toBeInViewport({ ratio: 1 });
    const [pagar, garantia] = [await comprar.boundingBox(), await page.locator('.guarantee').boundingBox()];
    expect(garantia!.y - pagar!.y - pagar!.height).toBeLessThan(40);
    // La primera vez confirma que es mayor de edad; después va directo.
    await boton(page, 'Continuar con el plan anual').tap();
    const hoja = page.getByRole('dialog');
    await expect(hoja.getByRole('button', { name: 'Ir a pagar en Hotmart' })).toBeDisabled();
    await sinFallas(page, 'mayor de edad');
    await hoja.getByLabel(/Tengo 18 años o más/).check();
    await expect(hoja.getByRole('link', { name: 'Ir a pagar en Hotmart' })).toHaveAttribute('href', 'https://pay.hotmart.com/prueba?off=anual');
    await hoja.getByRole('button', { name: 'Cerrar', exact: true }).tap();
    await page.reload();
    await irAPlus(page);
    await expect(page.getByRole('link', { name: 'Continuar con el plan anual' })).toHaveAttribute('href', 'https://pay.hotmart.com/prueba?off=anual');
    // Al salir a pagar, lo que sigue queda junto al botón.
    await expect(page.getByRole('heading', { name: '¿Ya pagaste?' })).toHaveCount(0);
    await page.context().route('https://pay.hotmart.com/**', (r) => r.fulfill({ body: 'pago' }));
    const [pago] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('link', { name: 'Continuar con el plan anual' }).tap()]);
    await pago.close();
    await expect(page.getByRole('status').filter({ hasText: '¿Ya pagaste?' }).getByRole('button', { name: 'Entrar con el correo de mi compra' })).toBeVisible();
    await page.getByRole('radio', { name: /Plan mensual/ }).tap();
    await expect(page.getByRole('link', { name: 'Continuar con el plan mensual' })).toHaveAttribute('href', 'https://pay.hotmart.com/prueba?off=mensual');
    await expect(page.getByText(/US\$7\.99 cada mes hasta que canceles/)).toBeVisible();
    await boton(page, 'Ver todo lo que abre').tap();
    await expect(page.getByText('Repaso', { exact: true })).toBeVisible();
    await expect(page.getByText('Temporizador', { exact: true })).toHaveCount(0);
    await page.getByRole('banner').getByRole('button', { name: 'Más' }).tap();
    await boton(page, /^Elegir uno por uno/).tap();
    await boton(page, /^Metas.*Plus$/).tap();
    await expect(page.getByRole('heading', { name: 'Plus', level: 1 })).toBeVisible();
  });

  test('quien compra antes de registrarse recibe Plus al entrar, y sirve sin internet', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    const correo = correoGratis();
    expect(await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx: nueva(), email: correo.toUpperCase() }))).toEqual([200, 'applied']);
    await primeraAccion(page);
    await irAPlus(page);
    await boton(page, 'Entrar con el correo de mi compra').tap();
    await entra(page, correo);
    await alDia(page);
    await expect.poll(() => barra(page)).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irAPlus(page);
    await expect(page.getByText('Es tuyo, sin más pagos.')).toBeVisible();
    // Al pagar se abre todo solo: no hay que tocar nada más.
    await expect(boton(page, 'Mostrar todo')).toHaveCount(0);
    await irA(page, /^Conectores/);
    await expect(boton(page, /^Webhook/)).toBeVisible();
    await sinRed(page);
    await page.reload();
    await expect.poll(() => barra(page)).toContain('Crecer');
  });

  test('un reembolso lo retira sin borrar nada, y otra compra lo devuelve', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    const [correo, tx] = [correoGratis(), nueva()];
    await primeraAccion(page);
    await creaCuenta(page, correo);
    await irAPlus(page);
    await revisa(page);
    await expect(page.getByText('Todavía no aparece. El pago puede tardar unos minutos.')).toBeVisible();
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx, email: correo }));
    await revisa(page);
    await expect(page.getByRole('heading', { name: 'Tienes Plus' })).toBeVisible();

    await irA(page, 'Completa');
    await irA(page, /^Metas/);
    await boton(page, 'Nueva meta').tap();
    await boton(page, 'Leer 12 libros').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('heading', { name: 'Leer 12 libros' })).toBeVisible();

    await hotmart(purchase('PURCHASE_REFUNDED', { day: 351, tx, email: correo, status: 'REFUNDED' }));
    await irA(page, /^Cuenta/);
    await boton(page, 'Sincronizar ahora').tap();
    await expect.poll(() => barra(page)).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irAPlus(page);
    await expect(page.getByText('Tu compra se devolvió. Lo que guardaste sigue aquí.')).toBeVisible();
    expect(await guardado(page, 'goals')).toHaveLength(1);

    await hotmart(purchase('PURCHASE_APPROVED', { day: 352, tx: nueva(), email: correo }));
    await revisa(page);
    await expect(page.getByRole('heading', { name: 'Tienes Plus' })).toBeVisible();
    await irA(page, /^Metas 1/);
    await expect(boton(page, /^Leer 12 libros/)).toBeVisible();
  });

  test('una suscripción dice cuándo se renueva, si falló el cobro y hasta cuándo dura al cancelar', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    const [correo, sub] = [correoGratis(), nueva()];
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, sub, tx: nueva(), next: 381, email: correo }));
    await primeraAccion(page);
    await creaCuenta(page, correo);
    const dice = async (texto: string | RegExp) => {
      await irA(page, /^Cuenta/);
      await boton(page, 'Sincronizar ahora').tap();
      await alDia(page);
      await irAPlus(page);
      await expect(page.getByText(texto)).toBeVisible();
    };
    await dice('Se renueva el 17 de enero de 2027.');
    await expect(page.getByRole('link', { name: 'Administrar en Hotmart' })).toHaveAttribute('href', 'https://consumer.hotmart.com/purchase');
    await hotmart(purchase('PURCHASE_DELAYED', { day: 381, sub, tx: nueva(), email: correo, status: 'OVERDUE' }));
    await dice(/El último cobro no pasó\. Revisa tu medio de pago antes del 24 de enero de 2027/);
    await hotmart(cancellation({ day: 382, sub, next: 381, email: correo }));
    await dice('Cancelaste la renovación. Sigue abierto hasta el 18 de enero de 2027.');
  });

  test('una compra hecha con otro correo se trae confirmando ese correo', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    const [mio, otro] = [correoGratis(), correoGratis()];
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx: nueva(), email: otro }));
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await creaCuenta(page, mio);
    await irAPlus(page);
    const pide = async (correo: string) => {
      await boton(page, 'Compré con otro correo').tap();
      await page.getByLabel('Correo de la compra').fill(correo);
      await boton(page, 'Enviar código').tap();
    };
    // Sale a pagar y vuelve: revisar y «otro correo» quedan junto al botón, una sola vez.
    await page.context().route('https://pay.hotmart.com/**', (r) => r.fulfill({ body: 'pago' }));
    // Al crear la cuenta ya confirmó su edad: el botón va directo.
    const [pago] = await Promise.all([page.context().waitForEvent('page'), page.getByRole('link', { name: 'Continuar con el plan anual' }).tap()]);
    await pago.close();
    await expect(page.getByRole('heading', { name: '¿Ya pagaste?' })).toBeVisible();
    await expect(boton(page, 'Revisar otra vez')).toHaveCount(1);
    await sinFallas(page, 'de vuelta del pago');
    await pide(mio.toUpperCase());
    await expect(page.getByRole('alert')).toHaveText('Ese es el correo de tu cuenta. Usa «Revisar otra vez».');
    await sinFallas(page, 'otro correo');
    await page.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).tap();

    const sinCompra = correoGratis();
    await pide(sinCompra);
    await page.getByLabel('Código').fill(await codigo(sinCompra));
    await boton(page, 'Traer mi compra').tap();
    await expect(page.getByRole('alert')).toHaveText('No encontramos una compra con ese correo.');
    await sinCortes(page, 'código de la compra');
    await page.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).tap();

    await pide(otro);
    await page.getByLabel('Código').fill(await codigo(otro));
    await boton(page, 'Traer mi compra').tap();
    await expect(page.getByText('Plus está activo. Ya está todo abierto')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tienes Plus' })).toBeVisible();
    // Sigue en su cuenta, con lo suyo.
    await irA(page, /^Cuenta/);
    await expect(page.getByText(mio)).toBeVisible();
    expect((await guardado<{ title: string }>(page, 'items')).map((i) => i.title)).toContain('Leer 15 minutos');
  });

  test('cerrar sesión se lleva el plan, no los datos', async ({ browser }) => {
    const page = await telefono(browser, VENTA);
    const correo = correoGratis();
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx: nueva(), email: correo }));
    await primeraAccion(page);
    await creaCuenta(page, correo);
    await expect.poll(() => barra(page)).toContain('Crecer');
    await boton(page, 'Cerrar sesión').tap();
    await boton(page, 'Dejar mis datos en este teléfono').tap();
    await expect.poll(() => barra(page)).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    expect(await guardado(page, 'items')).toHaveLength(1);
  });

  for (const [nombre, ancho] of [['normal', 430], ['letra al 200 %', 390]] as const) {
    test(`pantallas accesibles y sin cortes, ${nombre}`, async ({ browser }) => {
      const page = await telefono(browser, VENTA);
      if (ancho === 390) await letraGrande(page, ancho);
      const mira = async (donde: string) => { await sinFallas(page, donde); await sinCortes(page, donde); };
      await primeraAccion(page);
      await irA(page, /^Plus/);
      await mira('Plus sin cuenta');
      await page.getByRole('banner').getByRole('button', { name: 'Más' }).tap();
      await boton(page, /^Elegir uno por uno/).tap();
      await mira('módulos');
      const correo = correoGratis();
      await hotmart(purchase('PURCHASE_APPROVED', { day: 350, sub: nueva(), tx: nueva(), next: 381, email: correo }));
      await creaCuenta(page, correo);
      await irAPlus(page);
      await expect(page.getByRole('heading', { name: 'Tienes Plus' })).toBeVisible();
      await mira('Plus activo');
    });
  }
});

test('abrir Plus quita el aviso que taparía el botón de pagar', async ({ browser }) => {
  const page = await telefono(browser, VENTA);
  await page.goto('./');
  await boton(page, 'Bajar el ruido').tap();
  await boton(page, 'Empezar (2 min)').tap();
  await boton(page, 'Hecho').tap();
  await expect(boton(page, 'Sí, repetir')).toBeVisible();
  await irAPlus(page);
  await expect(boton(page, 'Continuar con el plan anual')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('.toast')).toHaveCount(0);
});

test('sin los enlaces de Hotmart el botón avisa con calma y nada se rompe', async ({ browser }) => {
  const page = await telefono(browser);
  await primeraAccion(page);
  expect(await barra(page)).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
  await irAPlus(page);
  await page.getByRole('radio', { name: /Plan mensual/ }).tap();
  await boton(page, 'Continuar con el plan mensual').tap();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByRole('heading', { name: 'El pago se está configurando' })).toBeVisible();
  await expect(hoja).toContainText('No se cobró nada, y todo lo gratis sigue abierto.');
  await boton(page, 'Seguir con lo gratis').tap();
  await expect(hoja).toBeHidden();
  await irAHoy(page);
  await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
});

test.describe('el webhook', () => {
  test('sin el Hottok correcto no cambia nada, y un aviso repetido se aplica una vez', async () => {
    const aviso = purchase('PURCHASE_APPROVED', { day: 350, tx: nueva(), email: correoGratis() });
    expect(await hotmart(aviso, 'otro')).toEqual([401, 'unauthorized']);
    expect(await hotmart(aviso, '')).toEqual([401, 'unauthorized']);
    expect(await hotmart(aviso)).toEqual([200, 'applied']);
    // Llegan a la vez, como un reintento que se cruza con el original.
    expect(await Promise.all([hotmart(aviso), hotmart(aviso), hotmart(aviso)])).toEqual(Array(3).fill([200, 'duplicate']));
    const otro = purchase('PURCHASE_APPROVED', { day: 350, tx: nueva(), email: correoGratis() });
    const juntos = await Promise.all(Array.from({ length: 6 }, () => hotmart(otro)));
    expect(juntos.filter(([, r]) => r === 'applied')).toHaveLength(1);
    expect(juntos.every(([s]) => s === 200)).toBe(true);
  });
  test('la función de la base no se puede llamar sin la clave del servidor', async () => {
    for (const nombre of ['process_hotmart_event', 'gift_plus', 'my_plan']) {
      const r = await fetch(`${NUBE}/rest/v1/rpc/${nombre}`, { method: 'POST', headers: { apikey: 'sb_publishable_local', 'Content-Type': 'application/json' }, body: nombre === 'gift_plus' ? '{"email":"x@ejemplo.test"}' : nombre === 'my_plan' ? '{}' : '{"p":{}}' });
      expect(r.status, nombre).toBe(401);
    }
  });
});
