import { expect, test, type Page } from '@playwright/test';
import { boton, guardado, letraGrande, pasaA, quieta, reloj, sinCortes, sinFallas } from './ayuda.ts';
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
  await boton(page, 'Continuar').tap();
  await boton(page, 'Continuar').tap();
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
  await expect(boton(page, /^7 días/)).toHaveCount(0); // con Plus no hay prueba
  await boton(page, /^60 días/).tap();
  await boton(page, 'Continuar').tap();
  await marca(page, 'Ordenar el escritorio').tap(); // fuera
  await expect(page.getByText('quedan en pausa hasta el final')).toBeVisible();
  await sinFallas(page, 'qué entra');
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
  await pasaA(page, '2027-01-25T00:00:30-05:00');
  await expect(page.getByRole('heading', { level: 1, name: 'Terminado. 30 días' })).toBeVisible();
  await expect(page.locator('main')).toContainText('Cumplidos');
  await boton(page, 'Firmar otro reto').tap();
  await expect(page.getByRole('heading', { name: 'Duración' })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-strict');
});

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
