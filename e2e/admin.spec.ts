import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { purchase } from '../supabase/tests/hotmart.ts';
import { ambiente, boton, guardado, irA, letraGrande, primeraAccion, sinCortes, sinFallas } from './ayuda.ts';
import { alDia, CLAVE, correoGratis, correoNuevo, creaCuenta, NUBE, telefono } from './nube.ts';

const FUNCIONES: [string, object][] = [
  ['admin_overview', {}], ['admin_find', { q: 'ejemplo' }], ['admin_plus', { mail: 'x@ejemplo.test', until: '2027-06-01T00:00:00Z' }], ['admin_revoke', { mail: 'x@ejemplo.test' }], ['admin_events', {}], ['admin_ratings', {}], ['admin_launch', { p: { year: null } }],
];
const llama = (nombre: string, cuerpo: object, llave: string | null) =>
  fetch(`${NUBE}/rest/v1/rpc/${nombre}`, { method: 'POST', body: JSON.stringify(cuerpo), headers: { apikey: CLAVE, 'Content-Type': 'application/json', ...(llave ? { Authorization: `Bearer ${llave}` } : {}) } });
const llaveDe = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('app.session')!) as { access_token: string }).access_token);
const jefa = () => `${randomUUID().slice(0, 8)}@admin.test`;
const hotmart = (aviso: object) => fetch(`${NUBE}/functions/v1/hotmart`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-HOTMART-HOTTOK': 'hottok-local-de-prueba' }, body: JSON.stringify(aviso) });
async function enPanel(page: Page) {
  await primeraAccion(page);
  await creaCuenta(page, jefa());
  await irA(page, 'Administración');
  await expect(page.getByText('con Plus activo')).toBeVisible();
}
const busca = async (page: Page, texto: string) => {
  await page.getByLabel('Buscar por correo').fill(texto);
  await boton(page, 'Buscar').tap();
};

test('una cuenta normal no ve el panel ni puede llamarlo, aunque hable directo con el servidor', async ({ browser }) => {
  const page = await telefono(browser);
  await primeraAccion(page);
  await creaCuenta(page, correoNuevo());
  await page.getByRole('navigation').getByRole('button', { name: 'Más' }).tap();
  await expect(boton(page, /^Cuenta/)).toBeVisible();
  await expect(boton(page, 'Administración')).toHaveCount(0);
  const llave = await llaveDe(page);
  for (const [nombre, cuerpo] of FUNCIONES) {
    expect((await llama(nombre, cuerpo, llave)).status, nombre).toBe(403);
    expect((await llama(nombre, cuerpo, null)).status, `${nombre} sin sesión`).toBe(401);
  }
  // Tampoco puede nombrarse, ni leer o escribir las tablas.
  expect((await llama('make_admin', { email: 'x@ejemplo.test' }, llave)).status).toBeGreaterThanOrEqual(400);
  expect((await llama('gift_plus', { email: 'x@ejemplo.test' }, llave)).status).toBeGreaterThanOrEqual(400);
  const [cabeza, yo] = [{ apikey: CLAVE, Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' }, await page.evaluate(() => (JSON.parse(localStorage.getItem('app.session')!) as { user: { id: string } }).user.id)];
  for (const tabla of ['staff', 'admin_log', 'hotmart_events', 'app_config', 'ratings']) expect((await fetch(`${NUBE}/rest/v1/${tabla}?select=*`, { headers: cabeza })).status, tabla).toBe(403);
  expect((await fetch(`${NUBE}/rest/v1/staff`, { method: 'POST', headers: cabeza, body: JSON.stringify({ user_id: yo, is_admin: true }) })).status).toBe(403);
  expect((await fetch(`${NUBE}/rest/v1/entitlements`, { method: 'POST', headers: cabeza, body: JSON.stringify({ user_id: yo, buyer_email: 'x@ejemplo.test', source: 'manual', kind: 'one_time', ref: 'x', state: 'active' }) })).status).toBe(403);
  expect(await (await llama('i_am_admin', {}, llave)).json()).toBe(false);
  // El estado de Hotmart tampoco se le cuenta.
  const salud = await fetch(`${NUBE}/functions/v1/health?app=${encodeURIComponent('http://localhost:4173/')}`, { headers: cabeza });
  expect(await salud.json()).toEqual({ returns: true });
});

test('busca un correo, le da Plus, lo extiende y lo quita sin borrar nada', async ({ browser }) => {
  const [panel, clienta] = [await telefono(browser), await telefono(browser)];
  const correo = correoGratis();
  await primeraAccion(clienta);
  await creaCuenta(clienta, correo);
  const pestanas = () => clienta.getByRole('navigation').getByRole('button').allTextContents();
  const sincroniza = async () => { await irA(clienta, /^Cuenta/); await boton(clienta, 'Sincronizar ahora').tap(); await alDia(clienta); };
  // Sigue con el almacenamiento de Plus de las pruebas hasta la primera sincronización.
  await expect.poll(pestanas).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);

  await enPanel(panel);
  await busca(panel, 'ab');
  await expect(panel.getByRole('alert')).toHaveText('Escribe al menos tres letras');
  await busca(panel, 'nadie-con-esto');
  await expect(panel.getByText('No hay cuentas ni compras con «nadie-con-esto».')).toBeVisible();
  await busca(panel, ` ${correo.toUpperCase()} `);
  const ficha = panel.locator('.admin-person');
  await expect(ficha).toHaveCount(1);
  await expect(ficha.getByText('Sin Plus')).toBeVisible();
  await expect(ficha.getByText(/^Cuenta desde el/)).toBeVisible();

  await boton(panel, '30 días').tap();
  await expect(ficha.getByText('Plus activo hasta el 24 de enero de 2027')).toBeVisible();
  await sincroniza();
  await expect.poll(pestanas).toContain('Crecer');
  await boton(panel, '1 año').tap(); // se suma a lo que ya tenía
  await expect(ficha.getByText('Plus activo hasta el 24 de enero de 2028')).toBeVisible();
  await boton(panel, 'Elegir fecha').tap();
  await panel.getByLabel('Activo hasta').fill('2020-01-01');
  await boton(panel, 'Guardar').tap();
  await expect(ficha.getByRole('alert')).toHaveText('Elige una fecha futura');
  await panel.getByLabel('Activo hasta').fill('2027-06-15');
  await boton(panel, 'Guardar').tap();
  await expect(ficha.getByText('Plus activo hasta el 15 de junio de 2027')).toBeVisible();

  await boton(panel, 'Quitar Plus').tap();
  await expect(panel.getByRole('dialog')).toContainText('No se borra nada de lo que guardó.');
  await panel.getByRole('dialog').getByRole('button', { name: 'Quitar Plus' }).tap();
  await expect(ficha.getByText('Sin Plus')).toBeVisible();
  await sincroniza();
  await expect.poll(pestanas).toEqual(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
  expect(await guardado(clienta, 'items')).toHaveLength(1);
  await irA(clienta, /^Plus/);
  await expect(clienta.getByText('Tu acceso a Plus se cerró. Lo que guardaste sigue aquí.')).toBeVisible();

  await panel.getByRole('main').getByText('Avisos', { exact: true }).tap();
  await expect(panel.getByText(`Se quitó Plus a ${correo}`)).toBeVisible();
});

test.describe('datos', () => {
  // Las dos guardan el mismo formulario: a la vez, una pisaría lo de la otra. Van en fila.
  test.describe.configure({ mode: 'default' });

  test('da Plus a un correo sin cuenta y muestra los avisos de Hotmart, también el producto sin registrar', async ({ browser }) => {
    const page = await telefono(browser);
    const [sinCuenta, comprador, raro, producto] = [correoGratis(), correoGratis(), correoGratis(), Date.now() % 1_000_000_000];
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx: `A${producto}`, email: comprador }));
    await hotmart(purchase('PURCHASE_APPROVED', { day: 350, tx: `B${producto}`, email: raro, product: producto }));
    await enPanel(page);
    await busca(page, sinCuenta);
    await expect(page.getByText('Todavía no tiene cuenta ni compras.', { exact: false })).toBeVisible();
    await boton(page, '1 año').tap();
    await expect(page.locator('.admin-person').getByText(/^Plus activo hasta el/)).toBeVisible();
    await busca(page, comprador);
    await expect(page.getByText('Hotmart, pago único, activo')).toBeVisible();
    await expect(page.getByText('Plus activo, sin fecha final')).toBeVisible();

    await page.getByRole('main').getByText('Avisos', { exact: true }).tap();
    const aviso = page.locator('.admin-events li').filter({ hasText: raro });
    await expect(aviso).toContainText('Compra aprobada');
    await expect(aviso).toContainText('Producto sin registrar');
    await expect(page.getByText(/Nombre Privado|1122334455/)).toHaveCount(0);
    // Al registrar el producto, la compra que esperaba se aplica sola.
    await page.getByRole('main').getByText('Datos', { exact: true }).tap();
    await page.getByLabel('ID del producto').fill(String(producto));
    await boton(page, 'Guardar datos').tap();
    await expect(page.getByText('Datos guardados')).toBeVisible();
    await page.getByRole('main').getByText('Personas', { exact: true }).tap();
    await busca(page, raro);
    await expect(page.getByText('Plus activo, sin fecha final')).toBeVisible();
  });

  test('pega los enlaces de Hotmart y quién responde, y todos los ven sin subir otra versión', async ({ browser }) => {
    const [page, visita] = [await telefono(browser), await telefono(browser)];
    await enPanel(page);
    await page.getByRole('main').getByText('Datos', { exact: true }).tap();
    await page.getByLabel('Enlace del plan anual').fill('https://malo.test/hotmart.com');
    await boton(page, 'Guardar datos').tap();
    await expect(page.getByRole('alert')).toHaveText('Debe ser un enlace https de hotmart.com');
    await page.getByLabel('Enlace del plan anual').fill('https://pay.hotmart.com/panel?off=anual');
    await page.getByLabel(/^Enlace del Pase Fundador/).fill('https://pay.hotmart.com/fundador');
    await boton(page, 'Guardar datos').tap();
    // Sin el código de la oferta no se podrían contar los cupos.
    await expect(page.getByRole('alert')).toContainText('?off=');
    await page.getByLabel(/^Enlace del Pase Fundador/).fill('https://pay.hotmart.com/fundador?off=fundador');
    await page.getByLabel('Precio del Pase Fundador, en dólares').fill('24.50');
    await page.getByLabel('Nombre completo o razón social').fill('Quien Vende SAS');
    await boton(page, 'Guardar datos').tap();
    await expect(page.getByText('Datos guardados')).toBeVisible();
    await visita.goto('./');
    await visita.context().addInitScript(() => localStorage.setItem('app.adult', 'true'));
    await visita.goto('privacidad.html');
    await expect(visita.getByText('Quien Vende SAS').first()).toBeVisible();
    // Lo mismo para quien va a comprar, en un teléfono sin Plus.
    const nueva = await telefono(browser);
    await nueva.addInitScript(() => localStorage.setItem('app.adult', 'true'));
    await primeraAccion(nueva);
    const correo = correoGratis();
    await creaCuenta(nueva, correo);
    await irA(nueva, /^Plus/);
    // Con su correo ya escrito, para que Hotmart no se lo pida y la compra le llegue a esta cuenta.
    const suCorreo = `email=${encodeURIComponent(correo)}`;
    // Con cupos, el Pase Fundador va primero y marcado.
    await expect(nueva.getByRole('radio', { name: /^Pase Fundador/ })).toBeChecked();
    await expect(nueva.getByText('Quedan 20 de 20')).toBeVisible();
    await expect(nueva.getByText('US$24.50 una sola vez. No se renueva.', { exact: false })).toBeVisible();
    await expect(nueva.getByRole('link', { name: 'Continuar con el Pase Fundador' })).toHaveAttribute('href', `https://pay.hotmart.com/fundador?off=fundador&${suCorreo}`);
    await nueva.getByRole('radio', { name: /^Plan anual/ }).check({ force: true });
    await expect(nueva.getByRole('link', { name: 'Continuar con el plan anual' })).toHaveAttribute('href', `https://pay.hotmart.com/panel?off=anual&${suCorreo}`);
    // Se deja como estaba para las demás pruebas.
    await page.getByLabel('Enlace del plan anual').fill('');
    await page.getByLabel(/^Enlace del Pase Fundador/).fill('');
    await page.getByLabel('Nombre completo o razón social').fill('');
    await boton(page, 'Guardar datos').tap();
    await expect(page.getByLabel('Enlace del plan anual')).toHaveValue('');
  });
});

for (const [nombre, prepara] of [['claro', null], ['oscuro', (p: Page) => ambiente(p, 'forest', 'dark')], ['letra al 200 %', (p: Page) => letraGrande(p, 390)]] as const) {
  test(`las cuatro partes son accesibles y no se cortan, ${nombre}`, async ({ browser }) => {
    test.slow();
    const page = await telefono(browser);
    await prepara?.(page);
    await enPanel(page);
    const revisa = async (donde: string) => { await sinFallas(page, donde); await sinCortes(page, donde); };
    await busca(page, 'test');
    await expect(page.locator('.admin-person').first()).toBeVisible();
    await revisa('personas');
    await page.getByRole('main').getByText('Avisos', { exact: true }).tap();
    await expect(page.getByText('Actualizar')).toBeVisible();
    await revisa('avisos');
    await page.getByRole('main').getByText('Estado', { exact: true }).tap();
    const estado = page.locator('.admin-state').first().locator('li'); // la segunda lista son las reseñas
    await expect(estado).toHaveText([/Avisos de compra de HotmartFunciona/, /Regreso a la app al entrarListo/, /Dirección general \(Site URL\)Todavía es http:\/\/localhost:4173/, /GoogleEncendido/, /AppleApagado en Supabase/]);
    await expect(page.getByRole('link', { name: 'Registro de avisos de Hotmart' })).toHaveAttribute('href', /^https:\/\/supabase\.com\/dashboard\/project\/.+\/functions\/hotmart\/logs$/);
    await revisa('estado');
    await page.getByRole('main').getByText('Datos', { exact: true }).tap();
    await expect(page.getByLabel('Enlace del plan anual')).toBeVisible();
    await revisa('datos');
  });
}

test('una reseña llega al panel sin decir de quién es, y se puede borrar', async ({ browser }) => {
  const texto = `Me ayuda a empezar ${randomUUID().slice(0, 6)}`;
  const page = await telefono(browser);
  await primeraAccion(page);
  await irA(page, /^Calificar/);
  await page.getByRole('radio', { name: '4 estrellas' }).check();
  await page.getByLabel(/^Tu reseña/).fill(texto);
  await boton(page, 'Enviar').tap();
  await expect(page.getByText('Gracias. La leemos de verdad.')).toBeVisible();
  const panel = await telefono(browser);
  await enPanel(panel);
  await boton(panel, 'Estado').or(panel.getByRole('radio', { name: 'Estado' })).first().tap();
  const fila = panel.getByRole('listitem').filter({ hasText: texto });
  await expect(fila).toContainText('4 estrellas');
  await expect(fila).toContainText('No la publiques: no dio permiso');
  await boton(page, 'Cerrar').last().tap();
  await irA(page, /^Calificar/);
  await boton(page, 'Borrar mi calificación').tap();
  await expect(page.getByText('Calificación borrada')).toBeVisible();
  await expect(boton(page, /^Calificar \S+$/)).toBeVisible();
});
