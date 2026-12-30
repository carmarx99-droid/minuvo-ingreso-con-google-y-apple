import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { abreCierre, animo, agregar, boton, energia, brote, guardado, irA, irAHoy, pasaA, primeraAccion, reloj, sinRed } from './ayuda.ts';

test.beforeEach(({ context }) => reloj(context));

const pestanas = (page: Page) => page.getByRole('navigation').getByRole('button');
interface Dia { local_date: string; mood: number | null; energy: string | null; closing_energy: number | null; good_things: string[]; closed_at: string | null }
const dia = async (page: Page, fecha: string) => (await guardado<Dia>(page, 'day_states')).find((d) => d.local_date === fecha);

/** Tres hábitos, energía media y la misión puesta. */
async function diaCompleto(page: Page) {
  await primeraAccion(page);
  await agregar(page, 'Leer 15 minutos');
  await agregar(page, 'Estudiar francés');
  await pasaA(page, '2026-12-26T10:00:00-05:00');
  await energia(page, 'Media');
  await boton(page, /^Elegir la misión/).tap();
  await page.getByLabel('¿Qué es lo más importante hoy?').fill('Terminar el borrador');
  await boton(page, 'Guardar misión').tap();
  await expect(page.getByRole('checkbox', { name: 'Terminar el borrador' })).toBeVisible();
}

test.describe('niveles', () => {
  test('empieza en Esencial; Mínima quita barra y extras, y Deshacer los devuelve', async ({ page }) => {
    await primeraAccion(page);
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await boton(page, 'Más').tap();
    await expect(boton(page, 'Esencial')).toHaveAttribute('aria-pressed', 'true');
    await boton(page, 'Mínima').tap();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(pestanas(page)).toHaveCount(5);
    await boton(page, 'Mínima').tap();
    await boton(page, 'Volver').tap();
    await expect(boton(page, /^Pendientes e ideas/)).toHaveCount(0);
    await expect(boton(page, /misión/)).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await boton(page, 'Ajustes').tap(); // siempre hay cómo volver a subir
    await boton(page, 'Completa').tap();
    await expect(pestanas(page)).toHaveCount(5);
  });

  test('apagar un módulo esconde, no borra', async ({ page }) => {
    await diaCompleto(page);
    await irA(page, /^Elegir uno por uno/);
    const modulo = (n: string) => page.getByRole('checkbox', { name: n });
    await modulo('Misión del día').tap();
    await expect(modulo('Misión del día')).not.toBeChecked();
    await page.goBack();
    await expect(page.getByText('A tu medida')).toBeVisible();
    await irAHoy(page);
    await expect(page.getByRole('heading', { name: 'Misión de hoy' })).toHaveCount(0);
    await irA(page, /^Elegir uno por uno/);
    await modulo('Misión del día').tap();
    await irAHoy(page);
    await expect(page.getByRole('checkbox', { name: 'Terminar el borrador' })).toBeVisible();
  });

  test('áreas y sistemas aparece solo si se enciende', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Dos');
    await irA(page, /^Hábitos y tareas/);
    await expect(boton(page, 'Nuevo sistema')).toHaveCount(0);
    await page.goBack();
    await boton(page, 'Completa').tap();
    await boton(page, /^Hábitos y sistemas/).tap();
    await boton(page, 'Nuevo sistema').tap();
    await page.getByLabel('Nombre').fill('Mañana tranquila');
    await page.getByLabel('Señal (opcional)').fill('Después de cepillarme');
    await page.getByLabel('Área (opcional)').fill('Cuerpo');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('heading', { name: 'Cuerpo' })).toBeVisible();

    await boton(page, 'Dos Cada día').tap();
    await boton(page, 'Más opciones').tap();
    await page.getByLabel('Sistema', { exact: true }).selectOption({ label: 'Mañana tranquila' });
    for (const d of ['Domingo', 'Martes', 'Jueves', 'Sábado']) await boton(page, d).tap();
    await boton(page, 'Guardar').tap();
    await expect(boton(page, 'Dos L X V')).toBeVisible();

    await boton(page, 'Editar sistema: Mañana tranquila').tap();
    await boton(page, 'Quitar').tap();
    await expect(page.getByRole('heading', { name: 'Mañana tranquila' })).toHaveCount(0);
    await expect(boton(page, 'Dos L X V')).toBeVisible(); // no se pierde
    await boton(page, 'Deshacer').tap();
    await expect(page.getByRole('heading', { name: 'Mañana tranquila' })).toBeVisible();
  });

  test('el gesto de volver cierra la pantalla, no la app', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, /^Apariencia/);
    await expect(page.getByRole('heading', { name: 'Apariencia' })).toBeFocused();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Más' })).toBeFocused();
    await boton(page, /^Apariencia/).tap();
    await irAHoy(page);
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await irA(page, /^Estado de la app/);
    await expect(page.getByRole('heading', { name: 'Estado de la app' })).toBeVisible();
  });
});

test.describe('Hoy limpia', () => {
  test('con todo encendido, la acción, «Solo 2 min» y la batería se ven sin deslizar y hay un solo botón principal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await diaCompleto(page);
    await irA(page, 'Completa');
    await irAHoy(page);
    const barra = (await page.getByRole('navigation').boundingBox())!.y;
    for (const x of [page.locator('.focus h2'), boton(page, 'Hecho'), boton(page, 'Solo 2 min'), page.getByRole('slider', { name: '¿Cómo andas de energía?' })]) {
      const caja = (await x.boundingBox())!;
      expect(caja.y + caja.height).toBeLessThan(barra);
    }
    await expect(page.locator('main .btn[data-kind=primary]')).toHaveCount(1);
  });

  test('«Solo 2 min» propone la versión mínima y la marca', async ({ page }) => {
    await diaCompleto(page);
    await expect(page.locator('.focus h2')).toHaveText('Meditar 5 minutos');
    await boton(page, 'Solo 2 min').tap();
    await expect(page.getByRole('heading', { name: 'Cierra los ojos y respira lento diez veces' })).toBeFocused();
    await expect(boton(page, 'Solo 2 min')).toHaveCount(0);
    await boton(page, 'Hecho').tap();
    await expect(page.locator('.focus h2')).toHaveText('Leer 15 minutos'); // la siguiente vuelve completa
    const hoy = (await guardado<{ local_date: string; level: string }>(page, 'item_logs')).filter((l) => l.local_date === '2026-12-26');
    expect(hoy.map((l) => l.level)).toEqual(['micro']);
  });

  test('el coach cambia con la situación y nunca pasa de una frase', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    const frase = page.locator('.coach');
    await boton(page, /^Tengo algo nuevo/).tap();
    await boton(page, 'Cerrar').tap();
    await pasaA(page, '2026-12-26T09:00:00-05:00');
    const manana = await frase.textContent();
    await page.reload();
    await expect(frase).toHaveText(manana!); // no baila mientras la miras
    await energia(page, 'Baja');
    await expect(frase).not.toHaveText(manana!);
    await pasaA(page, '2027-01-05T09:00:00-05:00');
    await expect(frase).toHaveText(/^Qué bueno verte\./);
    await irA(page, /^Elegir uno por uno/);
    await page.getByRole('checkbox', { name: 'Frase del coach' }).tap();
    await irAHoy(page);
    await expect(frase).toHaveText('Qué bueno verte. Empieza con algo pequeño'); // sin coach queda el saludo fijo
  });
});

test.describe('misión', () => {
  test('se escribe, se cumple, se deshace y al otro día se elige otra', async ({ page }) => {
    await diaCompleto(page);
    const mision = page.getByRole('checkbox', { name: 'Terminar el borrador' });
    await mision.tap();
    await expect(mision).toBeChecked();
    await expect(mision).toHaveCount(1); // no se repite en «Hecho hoy»
    await boton(page, 'Deshacer').tap();
    await expect(mision).not.toBeChecked();
    await pasaA(page, '2026-12-27T10:00:00-05:00');
    await boton(page, /^Elegir la misión/).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Terminar el borrador' }).tap(); // sigue como tarea
    await expect(mision).toBeVisible();
    await boton(page, 'Cambiar').tap();
    await boton(page, 'Dejar el día sin misión').tap();
    await expect(boton(page, /^Elegir la misión/)).toBeVisible();
  });

  test('si es lo único que queda, ocupa el lugar grande y su fila desaparece', async ({ page }) => {
    await page.goto('./');
    await boton(page, 'Crear').tap();
    await boton(page, 'Escribir la mía').tap();
    await page.getByLabel('¿Qué quieres hacer?').fill('Enviar el informe');
    await expect(page.getByText('Detectado: Tarea · Sin fecha')).toBeVisible();
    await boton(page, 'Guardar').tap();
    await boton(page, /^Elegir la misión/).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Enviar el informe' }).tap();
    await expect(page.getByText('Es tu misión de hoy')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Misión de hoy' })).toHaveCount(0);
  });
});

test.describe('pendientes e ideas', () => {
  test('se anota desde dos lugares, se convierte y se deshace', async ({ page }) => {
    await primeraAccion(page);
    await boton(page, /^Pendientes e ideas/).tap();
    const hoja = page.getByRole('dialog');
    await page.getByLabel('Anota algo para después').fill('Llamar al banco');
    await page.keyboard.press('Enter');
    await expect(hoja.getByRole('checkbox', { name: 'Llamar al banco' })).toBeVisible();
    await boton(page, 'Cerrar').tap();
    await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
    await boton(page, 'Para después').tap();
    await page.getByLabel('¿Qué quieres recordar?').fill('Idea para el taller');
    await boton(page, 'Guardar').tap();
    await expect(boton(page, 'Pendientes e ideas 2')).toBeVisible();

    await boton(page, /^Pendientes e ideas/).tap();
    await boton(page, 'Llamar al banco').tap();
    await boton(page, 'Tarea').tap();
    await expect(hoja.getByText('Llamar al banco')).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(hoja.getByRole('checkbox', { name: 'Llamar al banco' })).toBeVisible();
    await boton(page, 'Llamar al banco').tap();
    await boton(page, 'Misión').tap();
    await hoja.getByRole('checkbox', { name: 'Idea para el taller' }).tap();
    await expect(hoja.getByText(/^Nada anotado/)).toBeVisible();
    await boton(page, 'Cerrar').tap();
    await expect(boton(page, 'Pendientes e ideas')).toBeVisible();
    const items = await guardado<{ title: string; deleted_at: string | null }>(page, 'items');
    expect(items.filter((i) => i.title === 'Llamar al banco' && i.deleted_at === null)).toHaveLength(1);
  });
});

test.describe('cierre del día', () => {
  test('aparece de noche debajo de la acción, pide solo el ánimo y no se pierde a la mitad', async ({ page }) => {
    await diaCompleto(page);
    await expect(page.getByText('Cierre del día')).toHaveCount(0);
    await page.clock.setSystemTime(new Date('2026-12-26T18:59:50-05:00'));
    await page.clock.runFor(30_000); // llega la hora con la app abierta
    await expect(boton(page, 'Hecho')).toBeVisible(); // primero el hábito
    await abreCierre(page);
    await expect(boton(page, 'Hecho')).toHaveCount(0);
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('alert')).toHaveText('Desliza para decir cómo estuvo tu ánimo.');
    await animo(page, 4);
    await expect(brote(page)).toHaveAttribute('data-face', '4'); // lo refleja mientras se elige
    await page.getByLabel('Tu energía').fill('2');
    await page.getByLabel('Cosa buena 1').fill('Salió el sol');
    await expect.poll(async () => (await dia(page, '2026-12-26'))?.good_things).toEqual(['Salió el sol']);
    await page.reload();
    await abreCierre(page);
    await expect(page.getByLabel('Tu ánimo hoy')).toHaveValue('4');
    await expect(page.getByLabel('Tu ánimo hoy')).toHaveAttribute('aria-valuetext', 'Bien');
    await expect(page.getByLabel('Cosa buena 1')).toHaveValue('Salió el sol');
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('heading', { name: 'Día cerrado' })).toBeFocused();
    await expect(page.getByText('Ánimo: bien. Energía: 2 de 5')).toBeVisible();
    // La energía de la mañana queda aparte.
    expect(await dia(page, '2026-12-26')).toMatchObject({ mood: 4, energy: 'medium', closing_energy: 2, good_things: ['Salió el sol'] });
    await boton(page, 'Ver mi día').tap();
    await expect(boton(page, 'Hecho')).toBeVisible();
    await expect(boton(page, /^Cierre del día.*Hecho$/)).toBeVisible();
    await pasaA(page, '2026-12-27T10:00:00-05:00');
    await expect(page.getByText('Cierre del día')).toHaveCount(0);
  });

  test('«Ahora no» devuelve el día y no insiste al cambiar de pestaña', async ({ page }) => {
    await diaCompleto(page);
    await pasaA(page, '2026-12-26T20:00:00-05:00');
    await abreCierre(page);
    await boton(page, 'Ahora no').tap();
    await expect(boton(page, 'Hecho')).toBeVisible();
    await boton(page, 'Más').tap();
    await irAHoy(page);
    await expect(boton(page, 'Hecho')).toBeVisible();
    await boton(page, /^Cierre del día/).tap();
    await expect(page.getByRole('heading', { name: 'Cierre del día' })).toBeVisible();
  });

  test('pasada la medianoche cierra el día anterior; el primer día no se impone', async ({ page }) => {
    await page.clock.setSystemTime(new Date('2026-12-25T21:00:00-05:00'));
    await primeraAccion(page);
    await expect(boton(page, /^Cierre del día/)).toBeVisible(); // solo una fila
    await pasaA(page, '2026-12-26T00:40:00-05:00');
    await expect(page.getByText('Para el viernes, 25 de diciembre.')).toBeVisible();
    await abreCierre(page);
    await animo(page, 3);
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('heading', { name: 'Día cerrado' })).toBeVisible();
    expect((await dia(page, '2026-12-25'))?.mood).toBe(3);
    expect(await dia(page, '2026-12-26')).toBeUndefined();
    await pasaA(page, '2026-12-26T03:01:00-05:00');
    await expect(boton(page, 'Hecho')).toBeVisible();
  });

  test('la hora se puede cambiar', async ({ page }) => {
    await diaCompleto(page);
    await irA(page, /^Elegir uno por uno/);
    await page.getByLabel('Ofrecer el cierre desde').selectOption('21:00');
    await irAHoy(page);
    await pasaA(page, '2026-12-26T20:30:00-05:00');
    await expect(boton(page, 'Hecho')).toBeVisible();
    await expect(boton(page, /^Cierre del día/)).toHaveCount(0);
    await pasaA(page, '2026-12-26T21:00:00-05:00');
    await expect(boton(page, /^Cierre del día/)).toBeVisible();
  });
});

test('la copia de seguridad deja lo mismo en otro teléfono, sin conexión', async ({ page, browser, baseURL }) => {
  await diaCompleto(page);
  await boton(page, 'Hecho').tap();
  await boton(page, /^Pendientes e ideas/).tap();
  await page.getByLabel('Anota algo para después').fill('Idea para el taller');
  await boton(page, 'Anotar').tap();
  await boton(page, 'Cerrar').tap();
  await irA(page, /^Apariencia/);
  await boton(page, /^Solo texto/).tap();
  await page.goBack();
  await sinRed(page);
  await boton(page, /^Copia de seguridad.*Nunca$/).tap();
  const descarga = page.waitForEvent('download');
  await boton(page, 'Guardar una copia').tap();
  const archivo = await descarga;
  expect(archivo.suggestedFilename()).toBe(`${(await page.title()).toLowerCase()}-copia-2026-12-26.json`);
  await expect(page.getByText('Copia guardada')).toBeVisible();
  await page.goBack();
  await expect(boton(page, /^Copia de seguridad.*Hoy$/)).toBeVisible();
  await irAHoy(page);
  const vista = (p: Page) => p.getByRole('main').innerText();
  const original = await vista(page);

  const otro = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', ...(baseURL ? { baseURL } : {}) });
  await reloj(otro, '2026-12-26T10:05:00-05:00');
  const nuevo = await otro.newPage();
  await nuevo.goto('./');
  await irA(nuevo, /^Copia de seguridad/);
  await nuevo.locator('input[type=file]').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: await readFile(await archivo.path()) });
  await expect(nuevo.getByText(/^Listo: 4 hábitos y tareas y 2 marcas/)).toBeVisible();
  await expect(boton(nuevo, 'Hecho')).toBeVisible();
  expect(await vista(nuevo)).toBe(original);
  await expect(nuevo.locator('.companion-figure .brote')).toHaveCount(0); // el estilo también viaja
  await otro.close();
});
