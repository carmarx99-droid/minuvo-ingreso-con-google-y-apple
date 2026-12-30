import { expect, test, type Page } from '@playwright/test';
import { ambiente, agregar, boton, energia, guardado, irA, irACrecer, irAEnfoque, irAHoy, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';

test.beforeEach(({ context }) => reloj(context));

const pestanas = (page: Page) => page.getByRole('navigation').getByRole('button');
async function enCrecer(page: Page, nivel: 'Esencial' | 'Completa' = 'Esencial') {
  await primeraAccion(page);
  if (nivel !== 'Esencial') await irA(page, nivel);
  await irACrecer(page);
}
const ejemplos = (page: Page) => boton(page, '¿Sin ideas? Mira ejemplos').tap();
const crear = (page: Page) => boton(page, /^Crear un camino/).tap();
/** Las tres preguntas, de principio a fin. */
async function siembra(page: Page, meta: string, dias: string, paso: string) {
  await page.getByLabel(/^¿Qué (más )?quieres lograr\?$/).fill(meta);
  await boton(page, 'Seguir').tap();
  await boton(page, dias).tap();
  await page.getByLabel('¿Cuál es tu primer paso?').fill(paso);
  await boton(page, 'Sembrar mi meta').tap();
  await expect(page.getByRole('status').getByText('Meta sembrada')).toBeVisible();
}
const pasos = async (page: Page) => (await guardado<{ step_id: string; local_date: string; deleted_at: string | null }>(page, 'path_steps')).filter((s) => s.deleted_at === null);
const dia = (n: number) => `2026-12-${n}T10:00:00-05:00`;

test.describe('la pestaña', () => {
  test('en Esencial trae los caminos; en Completa suma repaso y postales; en Mínima no está', async ({ page }) => {
    await enCrecer(page);
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await expect(page.getByRole('heading', { name: 'Tus caminos' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Repaso' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Postales de viaje' })).toHaveCount(0);
    await irA(page, 'Completa');
    await irACrecer(page);
    await expect(page.getByRole('heading', { name: 'Repaso' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Postales de viaje' })).toBeVisible();
    await irAHoy(page);
    await expect(page.getByText('Misiones de hoy')).toHaveCount(0); // Hoy sigue igual
    await expect(page.getByText(/postal/i)).toHaveCount(0);
    await irA(page, 'Mínima');
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await boton(page, 'Completa').tap();
    await irA(page, /^Elegir uno por uno/);
    for (const m of ['Tus caminos', 'Tu resumen', 'Repaso', 'Postales de viaje']) await page.getByRole('checkbox', { name: m }).tap();
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Progreso', 'Más']);
  });
});

test.describe('caminos', () => {
  test('un paso al día; faltar tres días no lo reinicia', async ({ page }) => {
    await enCrecer(page);
    await ejemplos(page);
    await boton(page, /^Constancia sin culpa/).tap();
    await boton(page, 'Empezar este camino').tap();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Elegir uno' })).toBeVisible();
    await expect(page.locator('main .btn[data-kind=primary]')).toHaveCount(1); // sembrar otro espera plegado
    await boton(page, 'Hice mi paso').tap();
    await expect(page.getByText('Mañana sigue: cuándo y dónde')).toBeVisible();
    await expect(boton(page, 'Hice mi paso')).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, 'Hice mi paso')).toBeVisible();
    await boton(page, 'Hice mi paso').tap();
    await pasaA(page, dia(29)); // cuatro días después
    await irACrecer(page);
    await expect(boton(page, /^Constancia sin culpa Día 2 de 7/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cuándo y dónde' })).toBeVisible();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Hacer otro hoy').tap(); // quien quiera seguir, puede
    await expect(page.getByRole('heading', { name: 'La versión mínima' })).toBeVisible();
    expect((await pasos(page)).map((s) => s.local_date).sort()).toEqual(['2026-12-25', '2026-12-29']);
  });

  test('editar textos, orden y duración conserva los pasos hechos', async ({ page }) => {
    await enCrecer(page);
    await ejemplos(page);
    await boton(page, /^Recuperar la atención/).tap();
    await boton(page, 'Empezar este camino').tap();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Editar').tap();
    await page.getByLabel('Nombre').fill('Menos teléfono');
    await page.getByLabel('Día 1', { exact: true }).fill('Mirar cuándo lo tomo');
    await boton(page, 'Detalles del día 2').tap();
    await expect(page.getByLabel('Qué hacer (opcional)')).toHaveValue(/^Deja el teléfono en otra habitación/);
    await page.getByLabel('Qué hacer (opcional)').fill('Lo dejo en la cocina al cenar');
    await boton(page, 'Lila').tap();
    await boton(page, 'Subir el día 2').tap(); // el hecho queda de segundo
    await boton(page, 'Quitar el día 7').tap();
    await boton(page, 'Agregar un día').tap();
    await page.getByLabel('Día 7', { exact: true }).fill('Un paseo sin él');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Menos teléfono' })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: 'Mirar cuándo lo tomo' })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: 'Poner distancia' })).not.toBeChecked();
    await expect(page.getByText('1 de 7 pasos')).toBeVisible();
    await expect(page.getByText('Un paseo sin él')).toBeVisible();
    await boton(page, 'Poner distancia').tap();
    await expect(page.getByText('Lo dejo en la cocina al cenar')).toBeVisible();
    await page.reload();
    await irACrecer(page);
    await expect(boton(page, /^Menos teléfono 1 de 7 pasos/)).toBeVisible();
    await ejemplos(page);
    await expect(boton(page, /^Recuperar la atención/)).toHaveCount(0); // el ejemplo es el mismo, cambiado
  });

  test('se crea uno propio de 30 días con un solo texto, y luego se puede variar', async ({ page }) => {
    await enCrecer(page);
    await crear(page);
    await boton(page, 'Guardar y empezar').tap();
    await expect(page.getByText('Escribe un nombre.')).toBeVisible();
    await expect(page.getByText('Escribe qué harás.')).toBeVisible();
    await page.getByLabel('Nombre').fill('Caminar cada día');
    await page.getByLabel('¿Qué harás cada día?').fill('Caminar 10 minutos');
    expect(await page.getByLabel('Cuántos días').locator('option').count()).toBe(60);
    await page.getByLabel('Cuántos días').selectOption('30');
    await boton(page, 'Guardar y empezar').tap();
    await expect(boton(page, /^Caminar cada día Día 1 de 30/)).toBeVisible();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, /^Caminar cada día/).tap();
    await expect(page.locator('.trail .stone')).toHaveCount(30);
    await expect(page.getByRole('heading', { name: 'Los pasos' })).toHaveCount(0); // treinta filas iguales no dicen nada
    await boton(page, 'Editar').tap();
    await page.getByLabel('Cuántos días').selectOption('3');
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('1 de 3 pasos')).toBeVisible();
    await boton(page, 'Editar').tap();
    await boton(page, 'Cada día distinto').tap();
    await page.getByLabel('Día 3', { exact: true }).fill('Caminar con alguien');
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Caminar con alguien')).toBeVisible();
    await expect(page.getByText('1 de 3 pasos')).toBeVisible();
  });

  test('se termina, se repite, se deja para después y se quita, siempre con vuelta atrás', async ({ page }) => {
    await enCrecer(page);
    await crear(page);
    await page.getByLabel('Nombre').fill('Corto');
    await page.getByLabel('¿Qué harás cada día?').fill('Respirar');
    await page.getByLabel('Cuántos días').selectOption('2');
    await boton(page, 'Guardar y empezar').tap();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Hacer otro hoy').tap();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Corto').tap(); // su flor, en el jardín
    await boton(page, 'Ver el camino').tap();
    await expect(page.getByRole('heading', { name: 'Camino terminado' })).toBeVisible();
    await boton(page, 'Empezar de nuevo').tap();
    await expect(page.getByText('0 de 2 pasos')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(page.getByRole('heading', { name: 'Camino terminado' })).toBeVisible();
    await boton(page, 'Empezar de nuevo').tap();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Dejar para después').tap();
    await expect(boton(page, 'Empezar este camino')).toBeVisible();
    await expect(page.getByText('1 de 2 pasos')).toBeVisible(); // guarda lo que llevaba
    await boton(page, 'Editar').tap();
    await boton(page, 'Quitar').tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Crecer' })).toBeVisible();
    await expect(boton(page, /^Corto/)).toHaveCount(1); // la flor de la primera vez no se toca
    await expect(boton(page, 'Corto')).toHaveCount(1);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Corto.*1 de 2 pasos$/)).toBeVisible();
    // Un ejemplo quitado no vuelve solo.
    await ejemplos(page);
    await boton(page, /^Volver a un idioma/).tap();
    await boton(page, 'Editar').tap();
    await boton(page, 'Quitar').tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Crecer' })).toBeVisible();
    await page.reload();
    await irACrecer(page);
    await ejemplos(page);
    await expect(boton(page, /^Constancia sin culpa/)).toBeVisible();
    await expect(boton(page, /^Volver a un idioma/)).toHaveCount(0);
  });
});

test('la flor guarda foto, fecha y nota; todo sigue ahí al volver', async ({ page }) => {
  await enCrecer(page);
  await crear(page);
  await page.getByLabel('Nombre').fill('Corto');
  await page.getByLabel('¿Qué harás cada día?').fill('Respirar');
  await page.getByLabel('Cuántos días').selectOption('1');
  await boton(page, 'Guardar y empezar').tap();
  await expect(page.getByText('Cuando termines un camino, su flor queda plantada aquí.')).toBeVisible();
  await boton(page, 'Hice mi paso').tap();
  await expect(page.getByText('1 flor', { exact: true })).toBeVisible();
  await boton(page, 'Corto').tap();
  const hoja = page.getByRole('dialog', { name: 'Corto' });
  await expect(hoja.getByText(/^Lo lograste el \d+ de \S+ de 20\d\d$/)).toBeVisible();
  const foto = hoja.locator('input[type=file]');
  await foto.setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('no es una foto') });
  await expect(hoja.getByText(/^No pudimos abrir esa imagen/)).toBeVisible();
  await foto.setInputFiles('public/icons/icon-192.png');
  const imagen = hoja.getByRole('img', { name: 'Tu foto de Corto' });
  await expect(imagen).toBeVisible();
  expect(await imagen.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(192);
  await boton(page, 'Escribir una nota').tap();
  await page.getByLabel('Nombre de la flor').fill('Respiré');
  await page.getByLabel('Tu nota').fill('Con calma');
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog', { name: 'Respiré' }).getByText('Con calma')).toBeVisible();
  await page.reload();
  await irACrecer(page);
  await boton(page, 'Respiré').tap();
  await expect(page.getByRole('img', { name: 'Tu foto de Respiré' })).toBeVisible();
  await expect(page.getByText('Con calma')).toBeVisible();
  await boton(page, 'Quitar foto').tap();
  await expect(page.getByRole('img', { name: 'Tu foto de Respiré' })).toHaveCount(0);
  await boton(page, 'Deshacer').tap();
  await expect(page.getByRole('img', { name: 'Tu foto de Respiré' })).toBeVisible();
});

test.describe('sembrar una meta', () => {
  test('tres preguntas con lo de la persona, un paso al día y lo que sigue se cambia', async ({ page }) => {
    await enCrecer(page);
    await expect(boton(page, 'Seguir')).toHaveCount(0);
    await boton(page, 'Hablar inglés sin pena').tap(); // un ejemplo llena el campo, y se puede cambiar
    await expect(page.getByLabel('¿Qué quieres lograr?')).toHaveValue('Hablar inglés sin pena');
    await page.getByLabel('¿Qué quieres lograr?').fill('Hablar inglés con mi jefe');
    await boton(page, 'Seguir').tap();
    await boton(page, '7').tap();
    await expect(boton(page, 'Sembrar mi meta')).toHaveCount(0); // el primer paso lo dice la persona
    await boton(page, 'Di tres palabras en voz alta').tap();
    await boton(page, 'Sembrar mi meta').tap();
    await expect(boton(page, /^Hablar inglés con mi jefe Día 1 de 7/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Di tres palabras en voz alta' })).toBeVisible();
    await expect(page.locator('.trail .stone')).toHaveCount(7);
    await expect(page.locator('.trail-pet')).toHaveCount(1);
    await boton(page, 'Hice mi paso').tap();
    await expect(page.locator('.trail .stone[data-on]')).toHaveCount(1);
    await boton(page, 'Cambiar lo que sigue').tap();
    await page.getByLabel('¿Qué sigue ahora?').fill('Grabarme un minuto');
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Mañana sigue: grabarme un minuto')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(page.getByText('Mañana sigue: di tres palabras en voz alta')).toBeVisible();
    await pasaA(page, dia(29));
    await irACrecer(page);
    await expect(page.getByText('Aquí te esperaba, justo donde lo dejaste.')).toBeVisible();
    await expect(boton(page, /^Hablar inglés con mi jefe Día 2 de 7/)).toBeVisible();
    // Con Plus se puede llevar otro a la vez.
    await boton(page, '¿Qué más quieres lograr?').tap();
    await siembra(page, 'Dormir mejor', '14', 'Dejar el teléfono lejos');
    await expect(boton(page, /^Dormir mejor/)).toBeVisible();
    await expect(boton(page, /^Hablar inglés con mi jefe/)).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Dormir mejor/)).toHaveCount(0);
  });
});

test.describe('en la versión gratis', () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test('hay un camino a la vez; terminarlo o dejarlo para después abre lugar', async ({ page }) => {
    await primeraAccion(page);
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irACrecer(page);
    await expect(page.getByRole('heading', { name: 'Repaso' })).toHaveCount(0);
    await siembra(page, 'Correr 5 km', '7', 'Trotar hasta la esquina');
    await expect(page.getByLabel(/quieres lograr/)).toHaveCount(0);
    await expect(boton(page, /^Crear un camino/)).toHaveCount(0);
    // Un ejemplo se puede mirar, pero espera su turno.
    await ejemplos(page);
    await boton(page, /^Constancia sin culpa/).tap();
    await expect(page.getByText(/^Gratis llevas un camino a la vez/)).toBeVisible();
    await expect(boton(page, 'Empezar este camino')).toHaveCount(0);
    await page.goBack();
    await boton(page, 'Hice mi paso').tap();
    await boton(page, /^Correr 5 km/).tap();
    await boton(page, 'Dejar para después').tap();
    await page.goBack();
    await expect(page.getByLabel('¿Qué quieres lograr?')).toBeVisible();
    await expect(boton(page, /^Correr 5 km 1 de 7 pasos/)).toBeVisible(); // no se pierde
    await boton(page, /^Correr 5 km 1 de 7/).tap();
    await boton(page, 'Empezar este camino').tap();
    await page.goBack();
    await boton(page, /^Llevar varios caminos a la vez/).tap();
    await expect(page.getByRole('heading', { level: 1, name: 'Plus' })).toBeVisible();
  });
});

test.describe('repaso', () => {
  test('sin tarjetas, una de muestra se voltea al tocarla', async ({ page }) => {
    await enCrecer(page, 'Completa');
    const muestra = page.locator('.sample-card');
    const frente = await muestra.innerText();
    await muestra.tap();
    await expect(muestra).not.toHaveText(frente);
    expect(await guardado(page, 'cards')).toEqual([]); // es solo una muestra
  });

  const lineas = 'I changed my mind = Cambié de opinión\nIt depends = Depende\nAs far as I know\tQue yo sepa\nsuelta';
  async function conTarjetas(page: Page) {
    await enCrecer(page, 'Completa');
    await boton(page, 'Agregar tarjetas').tap();
    await boton(page, 'Pegar varias').tap();
    await page.getByLabel('Una tarjeta por línea').fill(lineas);
    await expect(page.getByText('3 tarjetas listas. 1 línea sin los dos lados')).toBeVisible();
    await page.getByLabel('Tema (opcional)').fill('Francés');
    await page.getByRole('dialog').getByRole('button', { name: 'Agregar', exact: true }).tap();
    await expect(page.getByRole('status').getByText('3 tarjetas agregadas')).toBeVisible();
  }
  const responde = async (page: Page, como: RegExp) => {
    await boton(page, 'Ver respuesta').tap();
    await boton(page, como).tap();
  };

  test('se pegan varias, no se repiten, se agregan de a una y se deshace', async ({ page }) => {
    await conTarjetas(page);
    const agrega = page.getByRole('dialog').getByRole('button', { name: 'Agregar', exact: true });
    await page.getByLabel('Una tarjeta por línea').fill('it depends = depende');
    await agrega.tap();
    await expect(page.getByRole('status').getByText('Ya las tenías')).toBeVisible();
    await boton(page, 'Una').tap();
    await agrega.tap();
    await expect(page.getByText('Escribe los dos lados.')).toBeVisible();
    await page.getByLabel('Frente').fill('H2O');
    await page.getByLabel('Reverso').fill('Agua');
    await boton(page, 'Francés').tap(); // tocar el tema elegido lo quita
    await agrega.tap();
    await expect(page.getByLabel('Frente')).toBeFocused(); // lista para la siguiente
    await expect(page.getByLabel('Frente')).toHaveValue('');
    await boton(page, 'Deshacer').tap();
    await boton(page, 'Cerrar').tap();
    await expect(boton(page, 'Tus tarjetas 3')).toBeVisible();
    await boton(page, /^Tus tarjetas/).tap();
    await expect(page.getByRole('heading', { name: 'Francés' })).toBeVisible();
    await boton(page, /^It depends/).tap();
    await page.getByLabel('Reverso').fill('Eso depende');
    await boton(page, 'Guardar').tap();
    await expect(boton(page, /^It depends Eso depende/)).toBeVisible();
    await boton(page, /^It depends/).tap();
    await boton(page, 'Quitar').tap();
    await expect(boton(page, /^It depends/)).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^It depends/)).toBeVisible();
  });

  test('las tres respuestas deciden cuándo vuelve, y salir a la mitad no pierde nada', async ({ page }) => {
    await conTarjetas(page);
    await boton(page, 'Cerrar').tap();
    await boton(page, '3 tarjetas para hoy 1 min').tap();
    await expect(page.getByText('Quedan 3')).toBeVisible();
    await expect(page.getByText('Cambié de opinión')).toHaveCount(0); // primero se intenta
    await boton(page, 'Ver respuesta').tap();
    await expect(page.getByText('Cambié de opinión')).toBeVisible();
    await expect(page.getByRole('group', { name: '¿Cómo te fue?' }).getByRole('button')).toHaveText(['No la supeotra vez hoy', 'Me costómañana', 'La supemañana']);
    await boton(page, /^No la supe/).tap();
    await expect(page.locator('.flash-front')).toHaveText('It depends');
    await expect(page.getByText('Quedan 3')).toBeVisible(); // vuelve al final
    await responde(page, /^La supe/);
    await expect(page.getByText('Quedan 2')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(page.getByText('Quedan 3')).toBeVisible();
    await expect(page.locator('.flash-front')).toHaveText('It depends');
    await responde(page, /^La supe/);
    await expect(page.getByText('Quedan 2')).toBeVisible();
    await page.reload(); // sale a la mitad
    await irACrecer(page);
    await boton(page, /^2 tarjetas para hoy/).tap();
    await expect(page.locator('.flash-front')).toHaveText('As far as I know');
    await responde(page, /^Me costó/);
    await expect(page.locator('.flash-front')).toHaveText('I changed my mind');
    await responde(page, /^La supe/);
    await expect(page.getByText('Repaso listo')).toBeFocused();
    await boton(page, 'Listo').tap();
    await expect(page.getByText('La próxima llega mañana')).toBeVisible();
    await pasaA(page, dia(26));
    await irACrecer(page);
    await boton(page, /^3 tarjetas para hoy/).tap();
    await boton(page, 'Ver respuesta').tap();
    await expect(boton(page, /^La supe/)).toHaveText(/en 3 días$/); // la que supo se aleja
  });

  test('hay tandas de 20 y se puede seguir', async ({ page }) => {
    await enCrecer(page, 'Completa');
    await boton(page, 'Agregar tarjetas').tap();
    await boton(page, 'Pegar varias').tap();
    await page.getByLabel('Una tarjeta por línea').fill(Array.from({ length: 23 }, (_, i) => `frente ${i} = reverso ${i}`).join('\n'));
    await page.getByRole('dialog').getByRole('button', { name: 'Agregar', exact: true }).tap();
    await boton(page, 'Cerrar').tap();
    await boton(page, /^20 tarjetas para hoy/).tap();
    for (let i = 20; i > 0; i--) {
      await expect(page.getByText(i === 1 ? 'Queda 1' : `Quedan ${i}`, { exact: true })).toBeVisible();
      await responde(page, /^La supe/);
    }
    await boton(page, 'Repasar 3 más').tap();
    await expect(page.getByText('Quedan 3')).toBeVisible();
  });
});

test.describe('postales', () => {
  const mision = (page: Page) => page.getByRole('list', { name: 'Misiones de hoy' }).getByRole('listitem');

  test('las misiones salen solo de módulos encendidos y viven en Crecer', async ({ page }) => {
    await enCrecer(page, 'Completa');
    await expect(mision(page)).toHaveCount(3);
    await irA(page, /^Elegir uno por uno/);
    for (const m of ['Misión del día', 'Cierre del día', 'Temporizador', 'Respira', 'Rutinas guiadas', 'Tus caminos', 'Repaso']) await page.getByRole('checkbox', { name: m }).tap();
    await irACrecer(page);
    await expect(mision(page)).toHaveCount(1);
    await expect(mision(page)).toHaveText(/^Haz una cosa de tu día/);
  });

  test('al completarlas llega una postal, una por día, y queda en el álbum', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await irA(page, 'Completa');
    await irA(page, /^Elegir uno por uno/);
    // Deja dos misiones posibles: las cosas del día y respirar.
    for (const m of ['Misión del día', 'Cierre del día', 'Temporizador', 'Rutinas guiadas', 'Tus caminos', 'Repaso']) await page.getByRole('checkbox', { name: m }).tap();
    await pasaA(page, dia(26));
    await irACrecer(page);
    await expect(mision(page)).toHaveText([/^Haz 2 cosas de tu día0 de 2/, /^Respira un minuto/]);
    await expect(page.getByText('Tu primera postal')).toBeVisible();
    await boton(page, /^Haz 2 cosas/).tap(); // lleva a donde se cumple
    await expect(page.getByRole('heading', { level: 1, name: 'Hoy' })).toBeVisible();
    await energia(page, 'Media');
    await boton(page, 'Hecho').tap();
    await boton(page, 'Hecho').tap();
    await irACrecer(page);
    await expect(mision(page).first()).toHaveText(/Hecha$/);
    await expect(page.getByText(/te trajo una postal/)).toHaveCount(0);
    await boton(page, /^Respira un minuto/).tap();
    await boton(page, 'Empezar').tap();
    await page.clock.runFor(61_000);
    await boton(page, 'Listo').tap();
    await expect(pestanas(page).nth(2)).toHaveText('Crecer, hay una postal nueva'); // sin interrumpir
    await irACrecer(page);
    await expect(page.getByText('Brote salió de viaje y te trajo una postal')).toBeVisible();
    await expect(page.getByText('Misiones completas. La postal de hoy ya está aquí.')).toBeVisible();
    await boton(page, 'Ver postal').tap();
    await expect(page.getByRole('dialog').getByText('Llegó el sábado, 26 de diciembre')).toBeVisible();
    await boton(page, 'Guardar postal').tap();
    await expect(page.getByText('Brote salió de viaje y te trajo una postal')).toHaveCount(0);
    await expect(pestanas(page).nth(2)).toHaveText('Crecer');
    await expect(page.locator('.album-card')).toHaveCount(1);
    // Deshacer una acción no quita la postal, y repetirla no trae otra.
    await irAHoy(page);
    await page.getByRole('checkbox', { checked: true }).first().tap();
    await boton(page, 'Hecho').tap();
    await page.waitForTimeout(300);
    expect((await guardado(page, 'postcards')).length).toBe(1);
  });

  test('en un día de descanso no hay misiones, y sin mascota el aviso no la nombra', async ({ page }) => {
    await enCrecer(page, 'Completa');
    await irA(page, /^Apariencia/);
    await boton(page, /^Solo texto/).tap();
    await pasaA(page, dia(26));
    await boton(page, 'Hoy descanso').tap();
    await irACrecer(page);
    await expect(page.getByText('Hoy descansas. Mañana hay misiones nuevas.')).toBeVisible();
    await expect(mision(page)).toHaveCount(0);
    await irA(page, 'Mínima');
    await boton(page, /^Elegir uno por uno/).tap();
    await page.getByRole('checkbox', { name: 'Postales de viaje' }).tap();
    await irAHoy(page);
    await boton(page, 'Volver a mi día').tap();
    await boton(page, 'Hecho').tap();
    await irACrecer(page);
    await expect(page.getByText('Llegó una postal nueva')).toBeVisible();
    await expect(page.getByText(/Brote/)).toHaveCount(0);
  });
});

test('todo Crecer funciona sin conexión y viaja en la copia', async ({ page, browser, baseURL }) => {
  await enCrecer(page, 'Completa');
  await sinRed(page);
  await page.reload();
  await irACrecer(page);
  await ejemplos(page);
  await boton(page, /^Preparar una etapa nueva/).tap();
  await boton(page, 'Empezar este camino').tap();
  await boton(page, 'Hice mi paso').tap();
  await boton(page, 'Editar').tap();
  await page.getByLabel('Nombre').fill('Mudanza');
  await boton(page, 'Guardar').tap();
  await page.goBack();
  await boton(page, 'Agregar tarjetas').tap();
  await page.getByLabel('Frente').fill('H2O');
  await page.getByLabel('Reverso').fill('Agua');
  await page.getByRole('dialog').getByRole('button', { name: 'Agregar', exact: true }).tap();
  await boton(page, 'Cerrar').tap();
  await irA(page, /^Copia de seguridad/);
  const descarga = page.waitForEvent('download');
  await boton(page, 'Guardar una copia').tap();
  const archivo = await (await descarga).path();

  const otro = await browser.newContext({ viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', ...(baseURL ? { baseURL } : {}) });
  await reloj(otro, '2026-12-25T10:30:00-05:00');
  const nuevo = await otro.newPage();
  await nuevo.goto('./');
  await irA(nuevo, /^Copia de seguridad/);
  await nuevo.locator('input[type=file]').setInputFiles(archivo);
  await expect(nuevo.getByText(/^Listo: /)).toBeVisible(); // al terminar, la app vuelve sola a Hoy
  await irACrecer(nuevo);
  // Otro teléfono tiene otra identidad: el camino y su paso hecho deben seguir juntos.
  await expect(boton(nuevo, /^Mudanza 1 de 7 pasos/)).toBeVisible();
  await ejemplos(nuevo);
  await expect(boton(nuevo, /^Preparar una etapa nueva/)).toHaveCount(0);
  await expect(boton(nuevo, 'Tus tarjetas 1')).toBeVisible();
  await otro.close();
});

test.describe('accesibilidad', () => {
  test.slow(); // recorre toda la pestaña en una sola prueba
  async function recorre(page: Page, revisa: (donde: string) => Promise<void>) {
    await enCrecer(page, 'Completa');
    await revisa('crecer vacío');
    await page.locator('.sample-card').tap();
    await page.getByLabel('¿Qué quieres lograr?').fill('Aprender a tocar el violonchelo');
    await boton(page, 'Seguir').tap();
    await boton(page, '14').tap();
    await revisa('sembrando, con ideas');
    await page.getByLabel('¿Cuál es tu primer paso?').fill('Escuchar una canción');
    await revisa('lista para sembrar');
    await ejemplos(page);
    await revisa('ejemplos abiertos');
    await boton(page, /^Recuperar la atención/).tap();
    await expect(page.locator('.pushed')).toBeVisible();
    await revisa('camino sin empezar');
    await boton(page, 'Empezar este camino').tap();
    await revisa('camino');
    await boton(page, 'Hice mi paso').tap();
    await boton(page, 'Cambiar lo que sigue').tap();
    await revisa('cambiar lo que sigue');
    await boton(page, 'Poner distancia').tap();
    await revisa('paso hecho');
    await boton(page, 'Editar').tap();
    await boton(page, 'Detalles del día 1').tap();
    await revisa('editor de camino');
    await boton(page, 'Cerrar').tap();
    await page.goBack();
    await crear(page);
    await revisa('camino nuevo');
    await boton(page, 'Cerrar').tap();
    await boton(page, 'Agregar tarjetas').tap();
    await revisa('una tarjeta');
    await boton(page, 'Pegar varias').tap();
    await page.getByLabel('Una tarjeta por línea').fill('Desoxirribonucleico = Un ácido que guarda información\nit depends = depende');
    await page.getByLabel('Tema (opcional)').fill('Ciencias');
    await revisa('varias tarjetas');
    await page.getByRole('dialog').getByRole('button', { name: 'Agregar', exact: true }).tap();
    await boton(page, 'Cerrar').tap();
    await boton(page, /^Tus tarjetas/).tap();
    await expect(page.locator('.pushed')).toBeVisible();
    await revisa('tarjetas');
    await page.goBack();
    await boton(page, /para hoy/).tap();
    await revisa('repaso');
    await boton(page, 'Ver respuesta').tap();
    await revisa('respuesta');
    await boton(page, /^La supe/).tap();
    await boton(page, 'Ver respuesta').tap();
    await boton(page, /^La supe/).tap();
    await revisa('repaso listo');
    await boton(page, 'Listo').tap();
    // Tres postales guardadas y una nueva, para ver el álbum.
    await page.evaluate(() => new Promise<void>((ok) => {
      const r = indexedDB.open('app');
      r.onsuccess = () => {
        const tx = r.result.transaction('postcards', 'readwrite');
        ['waterfall', 'forest', 'volcano', 'desert'].forEach((postcard, i) => tx.objectStore('postcards').put({
          id: postcard, user_id: 'u', postcard, dates: [`2026-12-1${i}`], seen: i < 3, created_at: '2026-12-10T10:00:00Z', updated_at: '2026-12-10T10:00:00Z', deleted_at: null, rev: 0,
        }));
        tx.oncomplete = () => { r.result.close(); ok(); };
      };
    }));
    await page.reload();
    await irACrecer(page);
    await expect(boton(page, 'Ver postal')).toBeVisible();
    await revisa('crecer lleno');
    await boton(page, 'Ver postal').tap();
    await revisa('postal');
    await boton(page, 'Guardar postal').tap();
    await boton(page, 'Ver las 4').tap();
    await expect(page.locator('.pushed')).toBeVisible();
    await revisa('álbum');
    await irAEnfoque(page);
  }
  for (const [nombre, palette, tone] of [['de día', 'morning', 'light'], ['oscuro', 'night', 'dark']] as const) {
    test(`cero fallas de axe y ningún control bajo 44 px (${nombre})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await ambiente(page, palette, tone);
      await recorre(page, async (donde) => {
        await expect(page.locator('html')).toHaveAttribute('data-palette', palette);
        await sinFallas(page, donde);
      });
    });
  }
  for (const width of [320, 430]) {
    test(`nada se corta con el texto al 200 % en ${width} px`, async ({ page }) => {
      await letraGrande(page, width);
      await recorre(page, (donde) => sinCortes(page, donde));
    });
  }
});
