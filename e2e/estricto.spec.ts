import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { boton, guardado, letraGrande, pasaA, quieta, reloj, saleYVuelve, sinCortes, sinFallas } from './ayuda.ts';
import { historial, llenar } from './progreso-datos.ts';

/** Estas pruebas firman con Plus (el teléfono con compra). La prueba gratis de 7 días está en `promesas.spec.ts`. */
const barra = (page: Page, name: string | RegExp) => page.getByRole('navigation').getByRole('button', { name });
const marca = (page: Page, name: string) => page.getByRole('checkbox', { name });
const abre = async (page: Page) => {
  await barra(page, 'Más').tap();
  await boton(page, /^Modo Estricto/).tap();
  await quieta(page);
};
const sostener = async (page: Page, ms: number) => {
  const firma = boton(page, /Mantén presionado/);
  await firma.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(150);
  const caja = (await firma.boundingBox())!;
  await page.mouse.move(caja.x + 60, caja.y + 20);
  await page.mouse.down();
  await page.clock.runFor(ms);
  await page.mouse.up();
};
/** Viernes 25: cuatro hábitos con historia. Caminar y Leer, todos los días; Dibujar y Ordenar, entre semana. */
async function lleno(page: Page) {
  await page.goto('./');
  await expect(page.getByRole('main')).toBeVisible();
  const { items, item_logs } = historial('2026-12-01');
  await llenar(page, { items, item_logs });
}
async function firmar(page: Page) {
  await abre(page);
  for (let i = 0; i < 3; i++) await boton(page, 'Continuar').tap();
  await sostener(page, 3200);
  await expect(page.getByRole('heading', { name: /días, desde mañana/ })).toBeVisible();
}
const agrega = async (page: Page, titulo: string) => {
  await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
  await page.getByLabel('Qué vas a hacer').fill(titulo);
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
};

test('se firma sosteniendo tres segundos; antes de mañana se cancela en un toque y no queda rastro', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await abre(page);
  await sinFallas(page, 'duración');
  await expect(boton(page, '7 días')).toBeVisible(); // con Plus también, cuando quiera
  await expect(page.getByText('Prueba gratis')).toHaveCount(0);
  await boton(page, /^60 días/).tap();
  await boton(page, 'Continuar').tap();
  await marca(page, 'Ordenar el escritorio').tap(); // fuera
  await expect(page.getByText('quedan en pausa hasta el final')).toBeVisible();
  await sinFallas(page, 'qué entra');
  await boton(page, 'Continuar').tap();
  await expect(page.getByText('Opcional.')).toBeVisible();
  await boton(page, 'Continuar').tap();
  await expect(page.getByText('60 días. Del 26 de diciembre al 23 de febrero de 2027.')).toBeVisible();
  await sinFallas(page, 'firma');
  await sostener(page, 1500);
  expect(await guardado(page, 'commitments')).toEqual([]);
  await sostener(page, 3200);
  await expect(page.getByRole('heading', { name: '60 días, desde mañana' })).toBeVisible();
  await sinFallas(page, 'en espera');
  await barra(page, 'Hoy').tap();
  await expect(page.locator('html')).not.toHaveAttribute('data-strict'); // hoy todavía es la app de siempre
  await boton(page, 'Mañana empieza tu reto de 60 días').tap();
  await boton(page, 'Cancelar el reto').tap();
  await expect(page.getByRole('heading', { name: 'Duración' })).toBeVisible();
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await expect(page.locator('html')).not.toHaveAttribute('data-strict');
});

test('un día se cumple entero o se falla, y al cerrar no se toca más', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'mono');
  await expect(page.getByRole('heading', { level: 1, name: 'Día 1 de 30' })).toBeVisible();
  await expect(page.locator('.brote, .plant')).toHaveCount(0);
  await expect(barra(page, /Crecer/)).toHaveCount(0);
  await expect(page.getByText(/descans|2 min/i)).toHaveCount(0);
  await sinFallas(page, 'Hoy estricto');
  await marca(page, 'Caminar').tap();
  await expect(page.getByText('1 de 2', { exact: true })).toBeVisible();
  await marca(page, 'Leer 15 minutos').tap();
  await expect(page.getByText('Día cumplido. 2 de 2.')).toBeVisible();

  // Lo agregado para hoy cuenta, y quitarlo no lo salva.
  await agrega(page, 'Pagar la luz');
  await expect(page.getByText('2 de 3', { exact: true })).toBeVisible();
  await boton(page, 'Pagar la luz').tap();
  await expect(page.getByText('Su día ya llegó. No se mueve ni se cambia.')).toBeVisible();
  await quieta(page); // la hoja sube con peso
  await sinFallas(page, 'tarea de hoy');
  await boton(page, 'Cerrar').tap();
  await boton(page, 'Caminar').tap();
  await expect(page.getByText(/Está en tu compromiso/)).toBeVisible();
  await expect(boton(page, 'Quitar')).toHaveCount(0);
  await boton(page, 'Cerrar').tap();

  await pasaA(page, '2026-12-26T21:20:00-05:00');
  await expect(page.getByText(/Pendiente: Pagar la luz\. Cierra en 2\sh 3\d\smin\./)).toBeVisible();
  await expect(page.getByText('Cierre del día')).toHaveCount(0);
  await pasaA(page, '2026-12-27T00:00:20-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Día 2 de 30' })).toBeVisible();
  await expect(page.getByText('Ayer fallaste. 2 de 3.')).toBeVisible();
  await marca(page, 'Pagar la luz').tap(); // tarde: se hace, y el día sigue fallado
  await barra(page, 'Registro').tap();
  await expect(boton(page, /^Día 1 de 30.*Fallado$/)).toBeVisible();
  await expect(page.getByText('Hecha tarde, el 27 de diciembre')).toBeVisible();
  await sinFallas(page, 'Registro');
  await expect(page.locator('main')).toContainText('Fallaste. 2 de 3.');
});

test('se ve como nada más en la app: oscuro con el teléfono, sin plantas en Enfoque y sin puertas cerradas', async ({ page, context }) => {
  test.slow();
  await page.emulateMedia({ colorScheme: 'dark' });
  await reloj(context);
  await lleno(page);
  await barra(page, 'Más').tap();
  await boton(page, 'Completa').tap();
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'mono-dark');
  await sinFallas(page, 'Hoy oscuro');
  await page.emulateMedia({ colorScheme: 'light' }); // sigue al teléfono sin cerrar la app
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'mono');
  await barra(page, 'Enfoque').tap();
  await expect(page.locator('.plant')).toHaveCount(0);
  await sinFallas(page, 'Enfoque');
  await boton(page, 'Empezar').tap();
  await page.clock.runFor(61_000);
  await sinFallas(page, 'en sesión');
  await boton(page, 'Terminar').tap();
  await expect(page.getByText('Ese rato ya cuenta.')).toBeVisible();
  await expect(page.locator('.plant, .brote')).toHaveCount(0);
  await boton(page, 'Listo').tap();
  await barra(page, 'Más').tap();
  await sinFallas(page, 'Más');
  for (const fila of [/^Calendario/, /^Metas/, /^Copia de seguridad/, /^Plus/, /^Estado de la app/]) {
    await boton(page, fila).tap();
    await quieta(page);
    await sinFallas(page, String(fila));
    await boton(page, 'Más').first().tap();
    await quieta(page);
  }
  await expect(page.getByText('Términos', { exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Modo legible' }).tap({ force: true });
  await expect(page.locator('html')).toHaveAttribute('data-readable');
  // En el Calendario se mira, pero no se marca lo que ya pasó.
  await boton(page, /^Calendario/).tap();
  await page.getByRole('button', { name: /^jueves 24/ }).tap();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
});

test('salir pide la frase y 24 horas; «Sigo» lo deshace, y al final todo vuelve como estaba', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await barra(page, 'Más').tap();
  await boton(page, /^Tu compromiso/).tap();
  await quieta(page);
  await sinFallas(page, 'Compromiso');
  const pedir = async () => {
    await boton(page, 'Salir del reto').tap();
    await page.getByLabel('Escribe la frase').fill('me salgo');
    await boton(page, 'Pedir la salida').tap();
    await expect(page.getByText('Escríbela completa, tal como está arriba.')).toBeVisible();
    await page.getByLabel('Escribe la frase').fill('rompo mi compromiso');
    await boton(page, 'Pedir la salida').tap();
    await expect(page.getByText(/El reto termina en 2[34]\sh/)).toBeVisible();
  };
  await pedir();
  await boton(page, 'Sigo').tap();
  await pasaA(page, '2026-12-27T12:00:00-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Día 2 de 30' })).toBeVisible(); // desistió: sigue
  await barra(page, 'Más').tap();
  await boton(page, /^Tu compromiso/).tap();
  await pedir();
  await pasaA(page, '2026-12-28T11:00:00-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Día 3 de 30' })).toBeVisible(); // los días siguen contando
  await pasaA(page, '2026-12-28T12:05:00-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Abandonado. Día 3 de 30' })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await sinFallas(page, 'final');
  const [imagen] = await Promise.all([page.waitForEvent('download'), boton(page, 'Compartir el resultado').tap()]);
  expect(imagen.suggestedFilename()).toMatch(/\.png$/);
  await boton(page, /^Volver a/).tap();
  await expect(page.locator('html')).not.toHaveAttribute('data-strict');
  await expect(page.locator('.companion-figure .brote')).toBeVisible();
  await abre(page);
  await expect(page.getByText('Abandonado. Día 3 de 30')).toBeVisible(); // no se borra
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-strict');
});

test('30 días completos terminan solos, y nada se renueva', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await marca(page, 'Caminar').tap();
  await marca(page, 'Leer 15 minutos').tap();
  await expect(page.getByText('Día cumplido. 2 de 2.')).toBeVisible();
  await pasaA(page, '2027-01-05T09:00:00-05:00'); // nueve días sin abrirla
  await expect(page.getByText('Último registro: 26 de diciembre. 9 días fallados.')).toBeVisible();
  await barra(page, 'Más').tap();
  await boton(page, /^Tu compromiso/).tap();
  await expect(page.getByText('Este reto ya no llega al 85 % de los días cumplidos')).toBeVisible();
  await pasaA(page, '2027-01-25T00:00:30-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Terminado. 30 días' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Cumplidos');
  await expect(page.getByText('Sin premio esta vez')).toBeVisible(); // un día de treinta
  await boton(page, 'Firmar otro reto').tap();
  await expect(page.getByRole('heading', { name: 'Duración' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-strict');
});

/** Un reto que termina hoy viernes 25. Falló uno de cada `falla` días; sin decirlo, uno de cada diez. */
async function ganado(page: Page, days: number, falla = 10) {
  const suma = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const starts_on = suma('2026-12-25', -days);
  const fila = { user_id: 'u', created_at: `${suma(starts_on, -1)}T12:00:00.000Z`, updated_at: `${suma(starts_on, -1)}T12:00:00.000Z`, deleted_at: null, rev: 0 };
  const weekdays = [0, 1, 2, 3, 4, 5, 6];
  await page.goto('./');
  await expect(page.getByRole('main')).toBeVisible();
  await llenar(page, {
    items: [{ ...fila, id: 'caminar', kind: 'habit', title: 'Caminar', micro_action: 'Dar una vuelta corta', micro_seconds: 120, system_id: null, energy_level: 'medium', target_value: null, unit: null, due_on: null, paused_at: null, position: 1, weekdays, identity: null, history: [{ from: starts_on, weekdays, paused: false }] }],
    item_logs: Array.from({ length: days }, (_, n) => n).filter((n) => n % falla !== falla - 1).map((n) => ({ ...fila, id: `l${n}`, item_id: 'caminar', local_date: suma(starts_on, n), level: 'full', value: null })),
    commitments: [{ ...fila, id: '0b6f2f8e-1f2a-4c3d-8e4f-0123456789ab', starts_on, days, time_zone: 'America/Bogota', habits: [{ id: 'caminar', title: 'Caminar', weekdays }], quit_asked_at: null, closed_at: null }],
  });
}
test('terminar 90 días hace crecer a Brote, da sus premios una vez y se puede presumir', async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await reloj(context);
  await ganado(page, 90);
  await expect(page.getByRole('heading', { level: 1, name: 'Terminado. 90 días' })).toBeVisible();
  await expect(page.getByRole('status', { name: 'Al volver te espera' })).toContainText('Corona de oro');
  await sinFallas(page, 'final ganado');
  await boton(page, /^Volver a/).tap();
  const hoja = page.getByRole('dialog', { name: 'Brote creció' });
  await expect(hoja).toBeVisible();
  await expect(hoja.locator('.prize-stage [data-grown="3"]')).toBeVisible();
  for (const premio of ['Corona de oro', 'Alas doradas', 'Trofeo']) await expect(hoja.getByText(premio)).toBeVisible();
  await page.waitForTimeout(900);
  await sinFallas(page, 'celebración');
  await hoja.getByRole('button', { name: 'Ponérselo' }).tap();
  await expect.poll(async () => (await guardado<{ companion: { wearing: object } }>(page, 'profiles'))[0]?.companion.wearing).toEqual({ head: 'gold', neck: 'wings', side: 'trophy' });
  const baja = page.waitForEvent('download');
  await hoja.getByRole('button', { name: 'Compartir' }).tap();
  expect((await baja).suggestedFilename()).toMatch(/-reto-90\.png$/);
  await hoja.getByRole('button', { name: 'Listo' }).tap();
  await expect(hoja).toBeHidden();
  await expect(page.locator('.scene [data-grown="3"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('.scene [data-grown="3"]')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden(); // se celebra una sola vez
  await sinFallas(page, 'Hoy con Brote grande');
  await barra(page, 'Más').tap();
  await boton(page, /^Brote/).tap();
  await expect(boton(page, /^Trofeo/)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('list', { name: 'Solo en el Modo Estricto' })).toContainText('Laurel dorado');
});
test('por debajo del 85 % no hay premio ni crece, y se dice cuánto faltó', async ({ page, context }) => {
  await reloj(context);
  await ganado(page, 90, 6); // 75 de 90
  await expect(page.getByRole('heading', { level: 1, name: 'Terminado. 90 días' })).toBeVisible();
  await expect(page.getByText('Sin premio esta vez: se cumplió el 83 % de los días y hacía falta el 85 %.')).toBeVisible();
  await expect(page.getByText('Al volver te espera')).toHaveCount(0);
  await sinFallas(page, 'final sin premio');
  await boton(page, /^Volver a/).tap();
  await expect(page.locator('.scene .brote')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('.scene [data-grown]')).toHaveCount(0);
});
test('7 días dan su accesorio sin cambiar el tamaño, y cerrar la hoja no pierde nada', async ({ page, context }) => {
  await reloj(context);
  await ganado(page, 7);
  await boton(page, /^Volver a/).tap();
  const hoja = page.getByRole('dialog', { name: 'Premio nuevo' });
  await expect(hoja.getByText('Cinta de reto')).toBeVisible();
  await expect(hoja.locator('.prize-stage .brote')).toBeVisible();
  await expect(hoja.locator('[data-grown]')).toHaveCount(0); // el tamaño no cambia
  await hoja.getByRole('button', { name: 'Cerrar' }).tap();
  await barra(page, 'Más').tap();
  await boton(page, /^Brote/).tap();
  await expect(boton(page, /^Cinta de reto/)).toBeVisible(); // cerrar no pierde nada
});

for (const ancho of [360, 430]) {
  test(`el final ganado y su celebración caben con letra al doble (${ancho})`, async ({ page, context }) => {
    await reloj(context);
    await letraGrande(page, ancho);
    await ganado(page, 60);
    await sinCortes(page, 'final');
    await boton(page, /^Volver a/).tap();
    await expect(page.getByRole('button', { name: 'Ponérselo' })).toBeVisible();
    await page.waitForTimeout(1200);
    await sinCortes(page, 'celebración');
  });
}

for (const ancho of [360, 430]) {
  test(`con letra al doble nada se corta (${ancho})`, async ({ page, context }) => {
    test.slow();
    await reloj(context);
    await letraGrande(page, ancho);
    await lleno(page);
    await abre(page);
    await sinCortes(page, 'duración');
    await boton(page, 'Continuar').tap();
    await sinCortes(page, 'qué entra');
    await boton(page, 'Continuar').tap();
    await page.getByRole('group', { name: 'Cómo se marca: Caminar' }).getByRole('button', { name: 'Con código' }).tap();
    await marca(page, 'Con testigo').tap();
    await sinCortes(page, 'más exigente');
    await boton(page, 'Continuar').tap();
    await sinCortes(page, 'firma');
    await sostener(page, 3200);
    await pasaA(page, '2026-12-27T09:00:00-05:00');
    await sinCortes(page, 'Hoy');
    for (const cual of ['Enfoque', 'Registro', 'Más']) {
      await barra(page, cual).tap();
      await quieta(page);
      await sinCortes(page, cual);
    }
    await boton(page, /^Tu compromiso/).tap();
    await sinCortes(page, 'Compromiso');
  });
}

/** La cámara del teléfono, con esta imagen. */
const camara = async (page: Page, name: string, image: Buffer, mimeType = 'image/png') => {
  const abre = page.waitForEvent('filechooser');
  await marca(page, name).tap();
  await (await abre).setFiles({ name: 'foto.png', mimeType, buffer: image });
};
const guardaCodigo = async (page: Page, name: string) => {
  const baja = page.waitForEvent('download');
  await boton(page, `Guardar código de ${name}`).tap();
  return readFileSync(await (await baja).path());
};

test('lo que pide prueba solo se marca con su foto o su código', async ({ page, context }) => {
  await reloj(context);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); }); // sin menú de compartir se descarga
  await lleno(page);
  await abre(page);
  await boton(page, 'Continuar').tap();
  await boton(page, 'Continuar').tap();
  await page.getByRole('group', { name: 'Cómo se marca: Caminar' }).getByRole('button', { name: 'Con código' }).tap();
  await page.getByRole('group', { name: 'Cómo se marca: Leer 15 minutos' }).getByRole('button', { name: 'Con foto' }).tap();
  await page.getByRole('group', { name: 'Cómo se marca: Dibujar' }).getByRole('button', { name: 'Con código' }).tap();
  await expect(page.getByText('nadie la revisa')).toBeVisible();
  await sinFallas(page, 'pruebas');
  await boton(page, 'Continuar').tap();
  await expect(page.getByText('Lo que pide prueba se marca solo con su foto')).toBeVisible();
  await sostener(page, 3200);
  await expect(page.getByRole('heading', { name: /días, desde mañana/ })).toBeVisible();
  await quieta(page);
  const caminar = await guardaCodigo(page, 'Caminar'), dibujar = await guardaCodigo(page, 'Dibujar');

  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await expect(page.getByText('Pide su código')).toBeVisible();
  await camara(page, 'Caminar', dibujar);
  await expect(page.getByText('Ese código no es el de Caminar.')).toBeVisible();
  await camara(page, 'Caminar', await page.screenshot());
  await expect(page.getByText('No se ve un código en la foto.')).toBeVisible();
  await expect(marca(page, 'Caminar')).not.toBeChecked();
  await camara(page, 'Caminar', caminar);
  await expect(marca(page, 'Caminar')).toBeChecked();
  await camara(page, 'Leer 15 minutos', await page.screenshot());
  await expect(page.getByText('Día cumplido. 2 de 2.')).toBeVisible();

  await pasaA(page, '2026-12-27T09:00:00-05:00');
  await barra(page, 'Registro').tap();
  await expect(page.getByRole('img', { name: 'Prueba de Leer 15 minutos' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Prueba de Caminar' })).toHaveCount(0); // la del código no se guarda
  await sinFallas(page, 'registro con foto');
});

test('un día de emergencia cada 14: ese día cuenta la versión corta', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await boton(page, 'Usar mi día de emergencia').tap();
  await expect(page.getByText('El siguiente sería el 9 de enero')).toBeVisible();
  await boton(page, 'Usarlo hoy').tap();
  await expect(page.getByText('Hoy cuenta la versión corta.')).toBeVisible();
  await sinFallas(page, 'emergencia');
  await marca(page, 'Caminar').tap();
  await expect(boton(page, 'No usarlo')).toHaveCount(0); // ya se gastó
  await marca(page, 'Leer 15 minutos').tap();
  await expect(page.getByText('Día cumplido. 2 de 2.')).toBeVisible();
  await pasaA(page, '2026-12-27T09:00:00-05:00');
  await expect(page.getByText('El próximo día de emergencia es el 9 de enero')).toBeVisible();
  await barra(page, 'Registro').tap();
  await expect(page.getByText('Cumplido. 2 de 2. Fue tu día de emergencia.')).toBeVisible();
  await expect(page.getByText('Versión corta')).toHaveCount(2);
});

test('de noche se deja listo mañana, y un día fallado se le cuenta al testigo', async ({ page, context }) => {
  await reloj(context);
  await page.addInitScript(() => { navigator.share = (d) => { document.title = d?.text ?? ''; return Promise.resolve(); }; });
  await lleno(page);
  await abre(page);
  await boton(page, 'Continuar').tap();
  await boton(page, 'Continuar').tap();
  await marca(page, 'Con testigo').tap();
  await page.getByLabel('Tu mensaje').fill('Ayer no caminé. Pregúntame hoy.');
  await sinFallas(page, 'testigo');
  await boton(page, 'Continuar').tap();
  await sostener(page, 3200);
  await expect(page.getByRole('heading', { name: /días, desde mañana/ })).toBeVisible();

  await pasaA(page, '2026-12-26T21:20:00-05:00');
  await expect(page.getByText(/Pendiente: Caminar y Leer 15 minutos/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Deja listo mañana' })).toBeVisible();
  await sinFallas(page, 'noche');
  await marca(page, 'Caminar').tap();
  await marca(page, 'Leer 15 minutos').tap();
  await expect(page.getByRole('heading', { name: 'Programado para hoy' })).toBeVisible();
  await expect(page.getByText('0 de 2', { exact: true })).toBeVisible(); // dejarlo listo no es hacerlo

  await pasaA(page, '2026-12-27T09:00:00-05:00');
  await expect(page.getByText('Ayer no caminé. Pregúntame hoy.')).toBeVisible();
  await expect(marca(page, 'Caminar')).toBeVisible(); // el día de hoy sigue a la mano
  await sinFallas(page, 'contárselo');
  await boton(page, 'Enviar mensaje').tap();
  await expect(boton(page, 'Enviar mensaje')).toHaveCount(0);
  expect(await page.title()).toContain('Ayer no caminé');
  await page.reload();
  await expect(boton(page, 'Enviar mensaje')).toHaveCount(0);
});

test('salirse de Enfoque se responde con la propia regla, una sola vez por sesión', async ({ page, context }) => {
  await reloj(context);
  await lleno(page);
  await firmar(page);
  await pasaA(page, '2026-12-26T09:00:00-05:00');
  await barra(page, 'Enfoque').tap();
  await marca(page, 'Sin salir de la app').tap();
  await boton(page, 'Empezar').tap();
  await expect(page.getByRole('timer')).toBeVisible();
  await saleYVuelve(page, 16);
  const aviso = page.getByRole('dialog', { name: 'Saliste de la sesión' });
  await expect(aviso).toBeVisible();
  await sinFallas(page, 'saliste');
  await boton(page, 'Volver al enfoque').tap();
  await expect(aviso).toHaveCount(0);
  await barra(page, 'Hoy').tap();
  await barra(page, 'Enfoque').tap();
  await expect(page.getByRole('timer')).toBeVisible();
  await expect(aviso).toHaveCount(0);
});
