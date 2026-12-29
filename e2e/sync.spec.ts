import { expect, test, type Page } from '@playwright/test';
import { agregar, boton, guardado, irA, irAHoy, letraGrande, pasaA, primeraAccion, sinCortes, sinFallas, sinRed } from './ayuda.ts';
import { alDia, CLAVE, conCorreo, correoNuevo, creaCuenta, entra, entraDeNuevo, NUBE, pideCodigo, telefono } from './nube.ts';

async function sincroniza(page: Page) {
  await irA(page, /^Cuenta/);
  await boton(page, 'Sincronizar ahora').tap();
  await expect(boton(page, 'Sincronizar ahora')).toBeEnabled();
  await alDia(page);
}
const cola = (page: Page) => guardado<{ table: string; attempts: number }>(page, 'outbox');
const nombres = async (page: Page) => (await guardado<{ title: string; deleted_at: string | null }>(page, 'items')).filter((i) => i.deleted_at === null).map((i) => i.title).sort();
const TABLAS = ['profiles', 'areas', 'systems', 'items', 'item_logs', 'day_states', 'notes', 'routines', 'focus_sessions', 'paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews'];
const todo = async (page: Page) => Object.fromEntries(await Promise.all(TABLAS.map(async (t) => [t, (await guardado<{ id: string }>(page, t)).sort((a, b) => (a.id < b.id ? -1 : 1))] as const)));

test.describe('dos teléfonos', () => {
  test('una cuenta nueva lleva lo suyo a otro teléfono', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    const correo = correoNuevo();
    await primeraAccion(a);
    await agregar(a, 'Leer 15 minutos');
    await irA(a, 'Completa');
    await irAHoy(a);
    await creaCuenta(a, correo);
    await expect(a.getByText('Listo. Lo tuyo ya está en tu cuenta')).toBeVisible();
    await expect(a.getByText(correo)).toBeVisible();
    expect(await cola(a)).toEqual([]);

    await entraDeNuevo(b, correo);
    await irAHoy(b);
    await expect(b.getByRole('checkbox', { name: 'Meditar 5 minutos' })).toBeChecked();
    await expect(b.getByRole('navigation').getByRole('button', { name: /^Crecer/ })).toBeVisible();
    expect(await todo(b)).toEqual(await todo(a));
  });

  test('sin internet los dos cambian cosas y al volver terminan iguales', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    const correo = correoNuevo();
    await primeraAccion(a);
    await agregar(a, 'Leer 15 minutos');
    await agregar(a, 'Lavar los platos');
    await creaCuenta(a, correo);
    await entraDeNuevo(b, correo);
    await sinRed(a);
    await sinRed(b);

    await irAHoy(a);
    await agregar(a, 'Desde el primero');
    await irA(b, /^Mis hábitos|^Hábitos|^Todo/);
    await b.getByRole('button', { name: /^Lavar los platos/ }).tap();
    await b.getByRole('dialog').getByRole('button', { name: 'Quitar' }).tap();
    await b.getByRole('button', { name: /^Leer 15 minutos/ }).tap();
    await b.getByLabel('¿Qué quieres hacer?').fill('Leer en la cama');
    await boton(b, 'Guardar').tap();
    await expect(b.getByRole('dialog')).toBeHidden();
    await irA(a, /^Cuenta/);
    await expect(a.getByText('Sin conexión. Se sube solo cuando vuelva.')).toBeVisible();

    await a.context().setOffline(false);
    await b.context().setOffline(false);
    // Al volver la red se sincroniza sin tocar nada; solo falta que el primero se entere de lo del segundo.
    await expect.poll(async () => (await cola(a)).length + (await cola(b)).length, { timeout: 15_000 }).toBe(0);
    await sincroniza(b);
    await sincroniza(a);
    expect(await nombres(a)).toEqual(expect.arrayContaining(['Desde el primero', 'Leer en la cama']));
    expect(await nombres(a)).not.toContain('Lavar los platos');
    expect(await todo(b)).toEqual(await todo(a));
  });

  test('un cambio sale solo y el otro lo recibe al abrir', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    const correo = correoNuevo();
    await primeraAccion(a);
    await creaCuenta(a, correo);
    await entraDeNuevo(b, correo);
    await irAHoy(a);
    await agregar(a, 'Llamar a mamá');
    await expect.poll(async () => (await cola(a)).length, { timeout: 10_000 }).toBe(0);
    await b.reload();
    await expect.poll(() => nombres(b), { timeout: 10_000 }).toContain('Llamar a mamá');
  });

  test('la apariencia también viaja', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    const correo = correoNuevo();
    await primeraAccion(a);
    await creaCuenta(a, correo);
    await entraDeNuevo(b, correo);
    await irA(a, /^Apariencia/);
    await a.getByRole('checkbox', { name: 'Modo legible' }).tap();
    await expect.poll(async () => (await cola(a)).length, { timeout: 10_000 }).toBe(0);
    await sincroniza(b);
    await expect(b.locator('html')).toHaveAttribute('data-readable', '');
  });
});

test.describe('seguridad', () => {
  test('cada persona ve solo lo suyo, también si llama al servidor por su cuenta', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    await primeraAccion(a);
    await agregar(a, 'Algo privado');
    await creaCuenta(a, correoNuevo());
    await primeraAccion(b);
    await creaCuenta(b, correoNuevo());
    expect(await nombres(b)).not.toContain('Algo privado');

    const ficha = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('app.session')!) as { access_token: string; user: { id: string } }));
    const [deA, deB] = [await ficha(a), await ficha(b)];
    const pide = (ruta: string, token: string | null, resto: RequestInit = {}) =>
      fetch(`${NUBE}/rest/v1/${ruta}`, { ...resto, headers: { apikey: CLAVE, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
    for (const tabla of TABLAS) {
      expect((await pide(`${tabla}?select=*`, null)).status, `${tabla} sin sesión`).toBe(401);
      const suyas = (await (await pide(`${tabla}?select=user_id`, deB.access_token)).json()) as { user_id: string }[];
      expect(suyas.every((f) => f.user_id === deB.user.id), tabla).toBe(true);
    }
    const [mia] = (await (await pide('items?select=*&title=eq.Algo privado', deA.access_token)).json()) as { id: string }[];
    expect(await (await pide(`items?id=eq.${mia!.id}`, deB.access_token)).json()).toEqual([]);
    expect(await (await pide(`items?id=eq.${mia!.id}`, deB.access_token, { method: 'PATCH', body: '{"title":"x","updated_at":"2027-01-01T00:00:00Z"}' })).json()).toEqual([]);
    expect((await pide(`items?id=eq.${mia!.id}`, deA.access_token, { method: 'DELETE' })).status).toBe(403);
    expect((await pide('rpc/pull_changes', null, { method: 'POST', body: '{"since":0}' })).status).toBe(401);
    expect((await fetch(`${NUBE}/rest/v1/items`)).status).toBe(401);
  });

  test('sin cuenta no sale nada del teléfono', async ({ browser }) => {
    const page = await telefono(browser);
    const salidas: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) salidas.push(r.url()); });
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await irA(page, /^Cuenta/);
    await page.waitForTimeout(2000);
    expect(salidas).toEqual([]);
  });
});

test.describe('entrar', () => {
  test('un código equivocado se dice, y al volver del correo sigue en el mismo paso', async ({ browser }) => {
    const page = await telefono(browser);
    await primeraAccion(page);
    await irA(page, /^Cuenta Sin cuenta/);
    await conCorreo(page);
    await page.getByLabel('Tu correo').fill('ana@');
    await boton(page, 'Enviar código').tap();
    await expect(page.getByRole('alert')).toHaveText('Revisa el correo: le falta algo');
    const correo = correoNuevo();
    const bueno = await pideCodigo(page, correo);
    await page.reload(); // el iPhone cerró la app mientras miraba el correo
    await irA(page, /^Cuenta/);
    await boton(page, 'Entrar').tap();
    await expect(page.getByRole('alert')).toHaveText('Escribe el código del correo');
    await page.getByLabel('Código').fill(bueno === '000000' ? '111111' : '000000');
    await boton(page, 'Entrar').tap();
    await expect(page.getByRole('alert')).toHaveText('Ese código no sirve o ya venció. Usa el del último correo.');
    await page.getByLabel('Código').fill(` ${bueno.slice(0, 3)} ${bueno.slice(3)} `);
    await boton(page, 'Entrar').tap();
    await alDia(page);
  });
  test('si el correo trae solo un enlace, sirve pegarlo', async ({ browser }) => {
    const [a, b] = [await telefono(browser), await telefono(browser)];
    const correo = correoNuevo();
    for (const page of [a, b]) { // la primera vez confirma la cuenta; la segunda solo entra
      await page.goto('./');
      await irA(page, /^Cuenta/);
      await pideCodigo(page, correo);
      const texto = await (await fetch(`${NUBE}/_mail?to=${correo}`)).text();
      await page.getByLabel('Código').fill(/href="([^"]+)"/.exec(texto)![1]!.replaceAll('&amp;', '&'));
      await boton(page, 'Entrar').tap();
      await alDia(page);
    }
  });
  test('sin internet lo dice y no se pierde nada', async ({ browser }) => {
    const page = await telefono(browser);
    await primeraAccion(page);
    await irA(page, /^Cuenta/);
    await conCorreo(page);
    await sinRed(page);
    await page.getByLabel('Tu correo').fill(correoNuevo());
    await boton(page, 'Enviar código').tap();
    await expect(page.getByRole('alert')).toHaveText('Sin conexión. Intenta otra vez cuando tengas internet.');
    expect(await nombres(page)).toHaveLength(1);
  });
  test('con la sesión vencida y sin red sigue dentro, y se renueva al volver', async ({ browser }) => {
    const page = await telefono(browser);
    await primeraAccion(page);
    await creaCuenta(page, correoNuevo());
    await sinRed(page);
    await pasaA(page, '2026-12-26T10:00:00-05:00');
    await agregar(page, 'Sin red');
    await irA(page, /^Cuenta/);
    await expect(page.getByText('Sin conexión. Se sube solo cuando vuelva.')).toBeVisible();
    await page.context().setOffline(false);
    await alDia(page);
    expect(await cola(page)).toEqual([]);
  });
});

test.describe('salir', () => {
  test('cerrar sesión deja o quita los datos, según elija', async ({ browser }) => {
    const page = await telefono(browser);
    const correo = correoNuevo();
    await primeraAccion(page);
    await creaCuenta(page, correo);
    await boton(page, 'Cerrar sesión').tap();
    await boton(page, 'Dejar mis datos en este teléfono').tap();
    await expect(page.getByText('Sesión cerrada. Tus datos siguen aquí')).toBeVisible();
    await expect(page.getByText(`Este teléfono guarda lo de ${correo}`)).toBeVisible();
    await irAHoy(page);
    await agregar(page, 'Mientras estaba fuera');
    await irA(page, /^Cuenta Entra otra vez/);
    await entra(page, correo);
    await alDia(page);
    expect(await cola(page)).toEqual([]);

    await boton(page, 'Cerrar sesión').tap();
    await boton(page, 'Quitar mis datos de este teléfono').tap();
    await expect(boton(page, 'Bajar el ruido')).toBeVisible();
    expect(await nombres(page)).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('app.session'))).toBeNull();
    await entraDeNuevo(page, correo);
    expect(await nombres(page)).toContain('Mientras estaba fuera');
  });
  test('entrar con otra cuenta pregunta qué hacer con lo que ya había', async ({ browser }) => {
    const page = await telefono(browser);
    const [ana, beto] = [correoNuevo(), correoNuevo()];
    await primeraAccion(page);
    await agregar(page, 'De Ana');
    await creaCuenta(page, ana);
    await boton(page, 'Cerrar sesión').tap();
    await boton(page, 'Dejar mis datos en este teléfono').tap();
    await entra(page, beto);
    await expect(page.getByRole('heading', { name: 'Este teléfono tiene datos de otra cuenta' })).toBeVisible();
    await expect(page.getByText(`Son de ${ana} y entraste como ${beto}`)).toBeVisible();
    await expect(page.getByText('Listo. Lo tuyo ya está en tu cuenta')).toHaveCount(0);
    await sinFallas(page, 'elegir');
    await boton(page, /^Quitarlos de este teléfono/).tap();
    await alDia(page);
    expect(await nombres(page)).toEqual([]);
  });
  test('borrar la cuenta la quita de la nube y deja lo del teléfono', async ({ browser }) => {
    const page = await telefono(browser);
    const correo = correoNuevo();
    await primeraAccion(page);
    await agregar(page, 'Se queda aquí');
    await creaCuenta(page, correo);
    const { access_token } = await page.evaluate(() => JSON.parse(localStorage.getItem('app.session')!) as { access_token: string });
    await boton(page, /^Eliminar cuenta y todos mis datos/).tap();
    await page.getByRole('checkbox', { name: /^Borrar también lo de este teléfono/ }).uncheck();
    await boton(page, 'Eliminar para siempre').tap();
    await expect(page.getByText('Cuenta borrada. Lo de este teléfono sigue aquí')).toBeVisible();
    expect(await nombres(page)).toContain('Se queda aquí');
    const quedan = await fetch(`${NUBE}/rest/v1/items?select=id`, { headers: { apikey: CLAVE, Authorization: `Bearer ${access_token}` } });
    expect(await quedan.json()).toEqual([]);
    // La misma dirección puede volver a empezar, y lo del teléfono sube a la cuenta nueva.
    await entra(page, correo);
    await alDia(page);
    expect(await cola(page)).toEqual([]);

    // Con la casilla, como viene marcada, tampoco queda nada en el teléfono.
    await boton(page, /^Eliminar cuenta y todos mis datos/).tap();
    await expect(page.getByRole('checkbox', { name: /^Borrar también lo de este teléfono/ })).toBeChecked();
    await boton(page, 'Eliminar para siempre').tap();
    await expect(boton(page, 'Bajar el ruido')).toBeVisible();
    expect(await nombres(page)).toEqual([]);
    expect(await page.evaluate(() => localStorage.getItem('app.session'))).toBeNull();
  });
});

test.describe('pantallas', () => {
  for (const [nombre, ancho] of [['normal', 430], ['letra al 200 %', 390]] as const) {
    test(`accesibles y sin cortes, ${nombre}`, async ({ browser }) => {
      const page = await telefono(browser);
      const revisa = async (donde: string) => { await sinFallas(page, donde); await sinCortes(page, donde); };
      if (ancho === 390) await letraGrande(page, ancho);
      await page.goto('./');
      await primeraAccion(page);
      await irA(page, /^Cuenta/);
      await revisa('formas de entrar');
      await boton(page, 'Continuar con correo').tap();
      await revisa('autorización');
      await conCorreo(page);
      await revisa('correo');
      const correo = `${'nombre.muy.largo'.repeat(2)}.${correoNuevo()}`;
      const c = await pideCodigo(page, correo);
      await revisa('código');
      await page.getByLabel('Código').fill(c);
      await boton(page, 'Entrar').tap();
      await alDia(page);
      await revisa('dentro');
      await boton(page, 'Cerrar sesión').tap();
      await revisa('salir');
      await page.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).tap();
      await boton(page, /^Eliminar cuenta y todos mis datos/).tap();
      await revisa('borrar');
    });
  }
});
