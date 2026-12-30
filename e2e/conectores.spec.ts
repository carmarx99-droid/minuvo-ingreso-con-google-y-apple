import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { APP_NAME } from '../src/config/brand.ts';
import { abreCierre, animo, agregar, boton, guardado, irA, irACrecer, irAHoy, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';
import { alDia, correoNuevo, creaCuenta, entra, entraDeNuevo, NUBE, telefono } from './nube.ts';
import { historial, llenar } from './progreso-datos.ts';

const APP = APP_NAME.toLowerCase();
const DATOS = historial('2026-11-20');
const main = (page: Page) => page.getByRole('main');
const hoja = (page: Page) => page.getByRole('dialog');
const vivas = async <T extends { deleted_at: string | null }>(page: Page, tabla: string) => (await guardado<T>(page, tabla)).filter((x) => x.deleted_at === null);
/** Lo que quedó copiado. */
const copiado = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
const permisos = (context: BrowserContext) => context.grantPermissions(['clipboard-read', 'clipboard-write']);
async function baja(page: Page, control: string | RegExp): Promise<{ nombre: string; texto: string }> {
  const espera = page.waitForEvent('download');
  await boton(page, control).tap();
  const archivo = await espera;
  return { nombre: archivo.suggestedFilename(), texto: readFileSync(await archivo.path(), 'utf8') };
}
async function completa(page: Page, datos?: Record<string, object[]>) {
  await primeraAccion(page);
  await irA(page, 'Completa');
  await expect(page.getByText('Ahora está en Completa')).toBeVisible();
  if (datos) await llenar(page, datos);
}
async function conector(page: Page, fila: RegExp) {
  await irA(page, /^Conectores/);
  await boton(page, fila).tap();
}

test.describe('sin cuenta', () => {
  test.beforeEach(async ({ context }) => { await reloj(context); await permisos(context); });

  test('Hoy queda exactamente igual, y con Conectores apagado no hay rastro', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    const antes = await page.locator('body').innerText();
    await boton(page, 'Más').tap();
    await expect(page.getByText('Conectores')).toHaveCount(0); // Esencial no lo trae
    await boton(page, /^Elegir uno por uno/).tap();
    await page.getByRole('checkbox', { name: 'Conectores' }).tap();
    await irAHoy(page);
    await expect(main(page)).toBeVisible();
    expect(await page.locator('body').innerText()).toBe(antes);
    await irA(page, /^Conectores/);
    await expect(page.getByText('Nada sale de tu teléfono hasta que enciendas o uses uno', { exact: false })).toBeVisible();
    for (const fila of [/^Calendario automático.*Apagado$/, /^Webhook.*Apagado$/]) await expect(boton(page, fila)).toBeVisible();
    // Los cinco están siempre. Con Repaso apagado, traer tarjetas de Anki lo enciende para que se vean.
    await expect(page.getByRole('navigation').getByRole('button', { name: /^Crecer/ })).toBeVisible();
    await boton(page, /^Anki/).tap();
    await page.locator('input[type=file]').setInputFiles({ name: 'mazo.txt', mimeType: 'text/plain', buffer: Buffer.from('house\tcasa\nsun\tsol') });
    await boton(page, 'Agregar 2').tap();
    await expect(page.getByText(/2 tarjetas/).first()).toBeVisible();
    await irACrecer(page);
    await expect(page.getByRole('heading', { name: 'Repaso' })).toBeVisible();
  });

  test('sin encender nada, no sale nada del teléfono', async ({ page }) => {
    const afuera: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) afuera.push(r.url()); });
    await completa(page);
    for (const fila of [/^Atajos/, /^Notion/, /^Anki/, /^Calendario automático/, /^Webhook/]) {
      await conector(page, fila);
      await expect(main(page)).toBeVisible();
    }
    await expect(page.getByText('Este conector necesita una cuenta', { exact: false })).toBeVisible();
    await expect(boton(page, 'Entrar a mi cuenta')).toBeVisible();
    await irAHoy(page);
    await page.clock.runFor(70_000);
    expect(afuera).toEqual([]);
    expect(await guardado(page, 'hooks')).toEqual([]);
  });

  test('una fecha y una tarea se llevan al calendario, sin internet', async ({ page }) => {
    await completa(page);
    await sinRed(page);
    await irA(page, /^Calendario/);
    await boton(page, 'Agregar a este día').tap();
    await hoja(page).getByLabel('Nombre').fill('Cumpleaños de Sofía, en casa');
    await hoja(page).getByLabel('Hora (opcional)').fill('18:30');
    await hoja(page).getByRole('checkbox').tap();
    await expect(boton(page, 'Agregar a mi calendario')).toHaveCount(0); // primero se guarda
    await boton(page, 'Guardar').tap();
    await expect(hoja(page)).toBeHidden();
    await boton(page, /^Cumpleaños de Sofía, en casa\s*cada año/i).first().tap();
    const { nombre, texto } = await baja(page, 'Agregar a mi calendario');
    expect(nombre).toBe('cumpleanos-de-sofia-en-casa.ics');
    for (const linea of ['SUMMARY:Cumpleaños de Sofía\\, en casa', 'DTSTART;TZID=America/Bogota:20261225T183000', 'RRULE:FREQ=YEARLY', 'BEGIN:VTIMEZONE']) expect(texto).toContain(linea);
    await expect(page.getByText('Archivo listo. Ábrelo para agregarlo')).toBeVisible();
    await boton(page, 'Cerrar').tap();

    await boton(page, 'Agregar a este día').tap();
    await hoja(page).getByText('Una tarea', { exact: true }).tap();
    await hoja(page).getByLabel('Nombre').fill('Enviar el informe');
    await boton(page, 'Guardar').tap();
    await boton(page, /^Enviar el informe/).tap();
    const tarea = await baja(page, 'Agregar a mi calendario');
    expect(tarea.texto).toContain('DTSTART;VALUE=DATE:20261225');
    expect(tarea.texto).not.toMatch(/RRULE|TZID/);
  });

  test('la revisión y el cierre se copian y se descargan en Markdown, sin internet', async ({ page }) => {
    await completa(page, DATOS);
    await sinRed(page);
    await irA(page, /^Revisión semanal/);
    await expect(boton(page, 'Copiar como Markdown')).toHaveCount(0); // hasta terminarla
    await boton(page, 'Empezar').tap();
    const respuestas = ['Leí tres días.\nY dormí mejor.', 'El # del martes', 'Acostarme antes'];
    for (let i = 0; ; i++) {
      await main(page).getByRole('textbox').fill(respuestas[i] ?? 'Otra');
      const ultima = await boton(page, 'Terminar').isVisible();
      await boton(page, ultima ? 'Terminar' : 'Siguiente').tap();
      if (ultima) break;
    }
    await boton(page, 'Copiar como Markdown').tap();
    await expect(page.getByText('Copiado. Pégalo en Notion u Obsidian')).toBeVisible();
    const semana = await copiado(page);
    expect(semana).toMatch(/^# Revisión semanal, del 14 al 20 de diciembre de 2026\n\n## En números\n\n- \*\*Cosas hechas:\*\* \d+ en \d días/);
    for (const parte of ['- **Ánimo:** ', '- **Energía:** ', '\n\nEl # del martes\n', 'Leí tres días.  \nY dormí mejor.']) expect(semana).toContain(parte);
    const archivo = await baja(page, 'Descargar archivo .md');
    expect(archivo).toEqual({ nombre: `${APP}-semana-2026-12-14.md`, texto: semana });

    // De noche, el cierre ya guardado lo ofrece en una línea más.
    await pasaA(page, '2026-12-25T21:00:00-05:00');
    await boton(page, /^Cierre del día/).tap();
    await expect(boton(page, 'Exportar')).toHaveCount(0);
    await animo(page, 4);
    await page.getByLabel('Cosa buena 1').fill('Salí a caminar');
    await boton(page, 'Cerrar el día').tap();
    await boton(page, 'Exportar').tap();
    await hoja(page).getByRole('button', { name: 'Copiar como Markdown' }).tap();
    const dia = await copiado(page);
    expect(dia).toMatch(/^# Viernes, 25 de diciembre de 2026\n\n## /);
    expect(dia).toContain('- Salí a caminar');
    expect(dia).toContain('- **Ánimo:** Bien');
  });

  test('en Conectores se elige cualquier semana o día anterior', async ({ page }) => {
    await completa(page, DATOS);
    await conector(page, /^Notion/);
    const texto = main(page).locator('pre');
    await expect(texto).toContainText('# Revisión semanal, del 21 al 27 de diciembre de 2026');
    await page.getByLabel('Cuál').selectOption('2026-12-07');
    await expect(texto).toContainText('del 7 al 13 de diciembre de 2026');
    await main(page).getByText('Día', { exact: true }).tap();
    await expect(texto).toContainText(/^# \S+, \d+ de diciembre de 2026/);
    await boton(page, 'Copiar como Markdown').tap();
    await expect(page.getByText('Copiado. Pégalo en Notion u Obsidian')).toBeVisible();
    expect((await copiado(page)).trimEnd()).toBe(await texto.innerText());
  });

  test('Anki entra y sale, sin internet, sin repetir y con Deshacer', async ({ page }) => {
    await completa(page);
    await sinRed(page);
    await irACrecer(page);
    await boton(page, /^Traer tarjetas/).tap();
    const abre = (name: string, texto: string | Buffer) => page.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(texto) });
    await abre('nada.txt', 'esto no es un mazo\n');
    await expect(page.getByRole('alert')).toContainText('No encontramos tarjetas');
    await abre('mazo.txt', '#separator:tab\n#html:true\n#tags column:3\nto get over\t<b>superar</b>\tverbos::phrasal_verbs\nhard-working\ttrabajador\t\nsolo un lado\t\t\n');
    await expect(page.getByText('2 tarjetas listas. 1 línea se saltó por no tener dos lados')).toBeVisible();
    await expect(page.getByText('phrasal verbs')).toBeVisible();
    await page.getByLabel('Tema para las que no traen uno (opcional)').fill('Inglés');
    await boton(page, 'Agregar 2').tap();
    await expect(boton(page, 'Exportar 2 tarjetas')).toBeVisible();
    const tarjetas = await vivas<{ front: string; back: string; topic: string; deleted_at: null }>(page, 'cards');
    expect(tarjetas.map((c) => [c.front, c.back, c.topic]).sort()).toEqual([['hard-working', 'trabajador', 'Inglés'], ['to get over', 'superar', 'phrasal verbs']]);

    // Un CSV de Excel en español: punto y coma, y tildes de Windows. Lo repetido no entra dos veces.
    await abre('excel.csv', Buffer.from('to get over;otra vez\r\nmañana;"morning; tomorrow"\r\n', 'latin1'));
    await boton(page, 'Agregar 2').tap();
    await expect(boton(page, 'Exportar 3 tarjetas')).toBeVisible();
    const { nombre, texto } = await baja(page, 'Exportar 3 tarjetas');
    expect(nombre).toBe(`${APP}-anki-2026-12-25.txt`);
    expect(texto.split('\n').slice(0, 3)).toEqual(['#separator:tab', '#html:false', '#tags column:3']);
    expect(texto.split('\n').slice(3).sort()).toEqual(['', 'hard-working\ttrabajador\tInglés', 'mañana\tmorning; tomorrow\t', 'to get over\tsuperar\tphrasal_verbs']);
    await abre('igual.txt', 'uno = one\n');
    await boton(page, 'Agregar 1').tap();
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, 'Exportar 3 tarjetas')).toBeVisible();
    await page.goBack();
    await boton(page, /^Todas las tarjetas|^Tus tarjetas|^Tarjetas/).tap();
    await boton(page, 'Importar o exportar con Anki').tap();
    await expect(page.getByRole('heading', { name: 'Anki', level: 1 })).toBeVisible();
  });

  test('un mazo grande entra sin trabar la app', async ({ page }) => {
    await completa(page);
    await conector(page, /^Anki/);
    await page.locator('input[type=file]').setInputFiles({ name: 'g.txt', mimeType: 'text/plain', buffer: Buffer.from(Array.from({ length: 5200 }, (_, i) => `palabra ${i}\tword ${i}`).join('\n')) });
    await expect(page.getByText(/^5000 tarjetas listas/)).toBeVisible();
    await boton(page, 'Agregar 5000').tap();
    await expect(boton(page, 'Exportar 5000 tarjetas')).toBeVisible({ timeout: 25_000 });
  });

  test('accesibilidad y letra al 200 %', async ({ page }) => {
    test.slow();
    await letraGrande(page, 360);
    await completa(page, DATOS);
    await irA(page, /^Conectores/);
    await sinFallas(page, 'conectores');
    await sinCortes(page, 'conectores');
    for (const fila of [/^Atajos/, /^Notion/, /^Anki/, /^Calendario automático/, /^Webhook/]) {
      await conector(page, fila);
      await page.waitForTimeout(300);
      await sinFallas(page, String(fila));
      await sinCortes(page, String(fila));
    }
  });
});

test.describe('enlaces', () => {
  test.beforeEach(async ({ context }) => { await reloj(context); await permisos(context); });

  test('anotar deja el texto escrito y no guarda hasta confirmar', async ({ page }) => {
    await primeraAccion(page);
    await page.goto('./?action=add&text=Llamar%20al%20banco');
    await expect(hoja(page).getByLabel('Anota algo para después')).toHaveValue('Llamar al banco');
    expect(new URL(page.url()).search).toBe('');
    expect(await vivas(page, 'notes')).toEqual([]);
    await boton(page, 'Anotar').tap();
    await expect(hoja(page).getByText('Llamar al banco')).toBeVisible();
    await page.reload(); // recargar no lo repite
    await expect(main(page)).toBeVisible();
    await expect(hoja(page)).toHaveCount(0);
    expect(await vivas(page, 'notes')).toMatchObject([{ text: 'Llamar al banco' }]);
  });

  test('enfoque queda listo sin empezar, y con una sesión corriendo la respeta', async ({ page }) => {
    await primeraAccion(page);
    await page.goto('./?action=focus&minutes=50');
    await expect(page.locator('.clock')).toHaveText('50:00');
    await expect(boton(page, 'Empezar')).toBeVisible();
    expect(await guardado(page, 'focus_sessions')).toEqual([]);
    await boton(page, 'Empezar').tap();
    await page.goto('./?action=focus&minutes=10');
    await expect(page.locator('.clock')).toHaveText(/^4\d:|^50:/);
  });

  test('solo 2 minutos abre la versión corta, también con el día resuelto y de noche', async ({ page, context }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await expect(page.getByRole('heading', { name: 'Te queda: Leer 15 minutos' })).toBeVisible();
    await page.goto('./?action=quick2');
    await expect(boton(page, 'Iniciar 2 min')).toBeVisible();
    await expect(page.getByText(/Leer 15 minutos/).first()).toBeVisible();
    await expect(boton(page, 'Solo 2 min')).toHaveCount(0);
    await pasaA(page, '2026-12-26T21:30:00-05:00');
    await expect(boton(page, /^Cierre del día/)).toBeVisible(); // de noche también está el cierre…
    await page.goto('./?action=quick2');
    await expect(boton(page, 'Hecho')).toBeVisible(); // …pero el enlace pidió una acción
    await boton(page, 'Hecho').tap();
    await expect(page.getByText('Hecho', { exact: true }).first()).toBeVisible();
    expect((await vivas<{ level: string; local_date: string; deleted_at: null }>(page, 'item_logs')).filter((l) => l.local_date === '2026-12-26')).toMatchObject([{ level: 'micro' }]);
    await context.close();
  });

  test('sirven sin internet, y lo que no se reconoce abre la app normal', async ({ page }) => {
    await primeraAccion(page);
    await sinRed(page);
    await page.goto('./?action=add&text=Sin%20red');
    await expect(hoja(page).getByRole('textbox')).toHaveValue('Sin red');
    await page.goto('./?action=borrar&text=x');
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await expect(hoja(page)).toHaveCount(0);
    expect(new URL(page.url()).search).toBe('');
  });

  test('sirve antes de la primera acción, y sin temporizador lo dice', async ({ page }) => {
    await page.goto('./?action=add&text=Una%20idea');
    await expect(hoja(page).getByRole('textbox')).toHaveValue('Una idea');
    await boton(page, 'Cerrar').tap();
    await expect(boton(page, 'Bajar el ruido')).toBeVisible();
    await irA(page, /^Elegir uno por uno/);
    await page.getByRole('checkbox', { name: 'Temporizador' }).tap();
    await expect(page.getByRole('checkbox', { name: 'Temporizador' })).not.toBeChecked();
    await page.goto('./?action=focus');
    await expect(page.getByText(/El temporizador está apagado/)).toBeVisible();
  });

  test('se copian con un toque y vuelven a abrir lo mismo', async ({ page }) => {
    await completa(page);
    await conector(page, /^Atajos/);
    await boton(page, /^Enfoque de 25 minutos/).tap();
    await expect(page.getByText('Enlace copiado')).toBeVisible();
    const enlace = await copiado(page);
    expect(enlace).toBe('http://localhost:4173/?action=focus&minutes=25');
    await page.goto(enlace);
    await expect(page.locator('.clock')).toHaveText('25:00');
  });

  test('en Safari del iPhone, sin cuenta, avisa antes de guardar donde no se verá', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: false, configurable: true }); });
    await primeraAccion(page);
    await page.goto('./?action=add&text=Llamar%20al%20banco');
    await expect(hoja(page).getByRole('heading', { name: 'Estás en Safari' })).toBeVisible();
    await sinFallas(page, 'aviso de Safari');
    await boton(page, 'Copiar el texto').tap();
    expect(await copiado(page)).toBe('Llamar al banco');
    expect(await vivas(page, 'notes')).toEqual([]);
    await boton(page, 'Seguir en Safari').tap();
    await expect(hoja(page).getByRole('textbox')).toHaveValue('Llamar al banco');
    await page.goto('./?action=add&text=Otra'); // ya eligió: no pregunta más
    await expect(hoja(page).getByRole('textbox')).toHaveValue('Otra');
  });

  test('el ícono instalado en Android trae los tres accesos', async ({ page }) => {
    const manifest = await (await page.request.get('./manifest.webmanifest')).json() as { shortcuts: { name: string; url: string }[] };
    expect(manifest.shortcuts).toEqual([
      { name: 'Anotar una idea', url: './?action=add&text=' }, { name: 'Enfoque de 25 minutos', url: './?action=focus&minutes=25' }, { name: 'Solo 2 minutos', url: './?action=quick2' },
    ]);
  });
});

test.describe('con cuenta', () => {
  const HOOK = () => `https://hook.ejemplo.com/${correoNuevo().slice(0, 8)}`;
  const recibido = async (url: string) => (await (await fetch(`${NUBE}/_hooks?to=${encodeURIComponent(url)}`)).json()) as Record<string, unknown>[];
  /** Espera a que el aviso esté en la cola y deja pasar los segundos del Deshacer. */
  const pasan = async (page: Page) => {
    await expect.poll(async () => (await guardado(page, 'hooks')).length).toBe(1);
    await page.waitForTimeout(300);
    await page.clock.runFor(10_000);
  };
  const feed = async (url: string) => { const r = await fetch(url); return [r.status, await r.text()] as [number, string]; };

  test('el calendario automático trae lo que cambia, se regenera y se apaga', async ({ browser }) => {
    const page = await telefono(browser);
    await permisos(page.context());
    await page.context().route('**/functions/v1/connect', (r) => r.fulfill({ json: { result: 'ok', doors: {} } })); // como mientras no haya claves de Google ni de Microsoft
    await completa(page);
    const correo = correoNuevo();
    await creaCuenta(page, correo);
    await irA(page, /^Calendario/);
    await boton(page, 'Agregar a este día').tap();
    await hoja(page).getByLabel('Nombre').fill('Examen final');
    await hoja(page).getByLabel('Hora (opcional)').fill('15:00');
    await boton(page, 'Guardar').tap();
    await expect(hoja(page)).toBeHidden();

    await conector(page, /^Calendario automático/);
    // Un solo toque: crea la llave y abre Google con la suscripción ya puesta.
    await page.context().route(/calendar\.google\.com/, (r) => r.fulfill({ body: 'Google' }));
    const abre = page.context().waitForEvent('page');
    await boton(page, 'Conectar con Google').tap();
    const google = await abre;
    await google.waitForURL(/calendar\.google\.com/);
    expect(new URL(google.url()).searchParams.get('cid')).toMatch(/^webcal:\/\/localhost:54321\/functions\/v1\/calendar\/[0-9a-f]{64}\.ics$/);
    await google.close();
    await expect(page.getByRole('link', { name: 'Conectar con mi iPhone' })).toHaveAttribute('href', /^webcal:/);
    await expect(page.getByRole('link', { name: 'Conectar con Outlook' })).toHaveAttribute('href', /^https:\/\/outlook\.live\.com\//);
    await sinFallas(page, 'calendario conectado');
    await boton(page, 'Más opciones').tap();
    await sinFallas(page, 'calendario encendido');
    await boton(page, 'Copiar enlace').tap();
    const enlace = await copiado(page);
    expect(enlace).toMatch(/^http:\/\/localhost:54321\/functions\/v1\/calendar\/[0-9a-f]{64}\.ics$/);
    await expect.poll(async () => (await feed(enlace))[1]).toContain('SUMMARY:Examen final');
    expect((await feed(enlace))[1]).toContain('DTSTART;TZID=America/Bogota:20261225T150000');
    for (const app of ['Google', 'Outlook', 'iPhone']) {
      await main(page).getByText(app, { exact: true }).tap();
      await expect(main(page).locator('.steps li')).toHaveCount(3);
    }

    // Otro teléfono de la misma persona ve el mismo enlace.
    const otro = await telefono(browser);
    await entraDeNuevo(otro, correo);
    await conector(otro, /^Calendario automático.*Encendido$/);
    await boton(otro, 'Más opciones').tap();
    await expect(otro.locator('.code')).toHaveText(enlace);

    await boton(page, 'Regenerar enlace').tap();
    await expect(hoja(page).getByText('El enlace de ahora deja de funcionar en todas partes', { exact: false })).toBeVisible();
    await hoja(page).getByRole('button', { name: 'Regenerar enlace' }).tap();
    await expect(page.getByText('Enlace nuevo listo')).toBeVisible();
    const nuevo = await page.locator('.code').innerText();
    expect(nuevo).not.toBe(enlace);
    expect((await feed(enlace))[0]).toBe(404);
    expect((await feed(nuevo))[0]).toBe(200);
    await boton(page, 'Apagar').tap();
    await hoja(page).getByRole('button', { name: 'Apagar' }).tap();
    await expect(boton(page, 'Conectar con Google')).toBeVisible();
    expect((await feed(nuevo))[0]).toBe(404);
  });

  /** Lo que hay de verdad en Google, Outlook y Notion (los de mentira de la nube local) con ese texto. */
  const alla = async (texto: string) => {
    const todo = (await (await fetch(`${NUBE}/_links`)).json()) as { google: { summary: string }[]; outlook: { subject: string }[]; notion: { title: string; body: string }[] };
    return { google: todo.google.filter((e) => e.summary.includes(texto)).length, outlook: todo.outlook.filter((e) => e.subject.includes(texto)).length, notion: todo.notion.filter((p) => p.body.includes(texto)) };
  };
  /** Las páginas de permiso de cada servicio: un botón para aceptar y otro para cancelar. */
  const permiso = (context: BrowserContext) => context.route(/accounts\.google\.com|login\.microsoftonline\.com|api\.notion\.com/, (r) => {
    const q = new URL(r.request().url()).searchParams;
    const vuelve = `${q.get('redirect_uri')}?state=${q.get('state')}`;
    return r.fulfill({ contentType: 'text/html', body: `<a href="${vuelve}&code=codigo-bueno">Permitir</a> <a href="${vuelve}&error=access_denied">Cancelar</a>` });
  });
  async function permite(page: Page, control: string, respuesta: 'Permitir' | 'Cancelar') {
    const abre = page.context().waitForEvent('page');
    await boton(page, control).tap();
    const otra = await abre;
    const cierra = otra.waitForEvent('close');
    await otra.getByRole('link', { name: respuesta }).tap();
    if (respuesta === 'Permitir') return cierra; // dice «Listo» y se cierra sola
    await expect(otra.getByRole('heading', { name: 'No se conectó' })).toBeVisible();
    await sinFallas(otra, 'permiso cancelado');
    await otra.close();
  }

  test('Google y Outlook se conectan con un toque y dar permiso, y siguen los cambios solos', async ({ browser }) => {
    test.slow(); // dos teléfonos y dos servicios: sin fallar, ya gasta casi los 30 segundos de las demás
    const page = await telefono(browser);
    await permiso(page.context());
    await completa(page);
    const correo = correoNuevo();
    await creaCuenta(page, correo);
    const examen = `Examen ${correo.slice(0, 8)}`;
    await irA(page, /^Calendario/);
    await boton(page, 'Agregar a este día').tap();
    await hoja(page).getByLabel('Nombre').fill(examen);
    await boton(page, 'Guardar').tap();
    await expect(hoja(page)).toBeHidden();

    await conector(page, /^Calendario automático/);
    await sinFallas(page, 'calendario por conectar');
    await permite(page, 'Conectar con Google', 'Cancelar');
    expect((await alla(examen)).google).toBe(0);
    await permite(page, 'Conectar con Google', 'Permitir');
    await expect(page.getByText('Google conectado. Tus fechas ya van en camino')).toBeVisible();
    await expect(boton(page, /^Google Calendar.*Conectado$/)).toBeVisible();
    await expect(boton(page, 'Conectar con Google')).toHaveCount(0);
    await expect.poll(async () => (await alla(examen)).google).toBe(1);
    await permite(page, 'Conectar con Outlook', 'Permitir');
    await expect(boton(page, /^Outlook.*Conectado$/)).toBeVisible();
    await expect.poll(async () => (await alla(examen)).outlook).toBe(1);
    await sinFallas(page, 'calendarios conectados');
    await expect(boton(page, 'Conectar con mi iPhone')).toBeVisible(); // lo demás sigue ahí

    // Un cambio sale solo a los dos, sin tocar nada más.
    await irA(page, /^Calendario/);
    await boton(page, new RegExp(`^${examen}`)).first().tap();
    await hoja(page).getByLabel('Nombre').fill(`${examen} final`);
    await boton(page, 'Guardar').tap();
    await expect.poll(async () => { const { google, outlook } = await alla(`${examen} final`); return [google, outlook]; }, { timeout: 15_000 }).toEqual([1, 1]);

    // Otro teléfono de la misma persona los ve conectados, y desconectar borra el calendario de allá.
    const otro = await telefono(browser);
    await entraDeNuevo(otro, correo);
    await conector(otro, /^Calendario automático.*Encendido$/);
    await boton(otro, /^Google Calendar.*Conectado$/).tap();
    await expect(hoja(otro).getByText('Se borra de Google el calendario', { exact: false })).toBeVisible();
    await sinFallas(otro, 'desconectar');
    await boton(otro, 'Desconectar').tap();
    await expect(boton(otro, 'Conectar con Google')).toBeVisible();
    expect(await alla(examen)).toMatchObject({ google: 0, outlook: 1 });
  });

  test('Notion se conecta con un toque, y la revisión semanal llega sola', async ({ browser }) => {
    const page = await telefono(browser);
    await permiso(page.context());
    await completa(page, DATOS);
    await creaCuenta(page, correoNuevo());
    await conector(page, /^Notion/);
    await expect(boton(page, 'Enviar a Notion')).toHaveCount(0);
    await sinFallas(page, 'Notion por conectar');
    await permite(page, 'Conectar con Notion', 'Permitir');
    await expect(page.getByText('Notion conectado')).toBeVisible();
    await sinFallas(page, 'Notion conectado');
    await boton(page, 'Enviar a Notion').tap();
    await expect(page.getByText('Listo. Ya está en Notion')).toBeVisible();

    const frase = `Leí tres días ${correoNuevo().slice(0, 8)}`;
    await irA(page, /^Revisión semanal/);
    await boton(page, 'Empezar').tap();
    for (;;) {
      await main(page).getByRole('textbox').fill(frase);
      const ultima = await boton(page, 'Terminar').isVisible();
      await boton(page, ultima ? 'Terminar' : 'Siguiente').tap();
      if (ultima) break;
    }
    await expect(boton(page, 'Enviar a Notion')).toBeVisible();
    await page.clock.runFor(4000);
    await expect.poll(async () => (await alla(frase)).notion.map((p) => p.title)).toEqual(['Revisión semanal, del 14 al 20 de diciembre de 2026']);
    expect((await alla(frase)).notion[0]!.body).not.toMatch(/^# /); // el título ya es el nombre de la página
  });

  test('el webhook se prueba, avisa lo hecho, respeta Deshacer y espera sin internet', async ({ browser }) => {
    const page = await telefono(browser);
    await completa(page);
    await irAHoy(page);
    await agregar(page, 'Leer 15 minutos');
    await creaCuenta(page, correoNuevo());
    await conector(page, /^Webhook/);
    await page.getByLabel('Dirección del webhook').fill('http://hook.ejemplo.com/a');
    await boton(page, 'Guardar y encender').tap();
    await expect(page.getByRole('alert')).toHaveText('Tiene que ser una dirección pública que empiece por https://');
    const url = HOOK();
    await page.getByLabel('Dirección del webhook').fill(url);
    await boton(page, 'Guardar y encender').tap();
    await expect(page.getByText('Webhook encendido')).toBeVisible();
    await sinFallas(page, 'webhook encendido');
    await boton(page, 'Enviar prueba').tap();
    await expect(page.getByText('La prueba llegó')).toBeVisible();
    expect(await recibido(url)).toMatchObject([{ event: 'test', date: '2026-12-25' }]);

    // Marca y deshace: no sale nada. Marca y espera: sale una vez.
    await irAHoy(page);
    await boton(page, 'Hacerlo ahora').tap();
    await boton(page, 'Hecho').tap();
    await boton(page, 'Deshacer').tap();
    await page.clock.runFor(10_000);
    await page.waitForTimeout(300);
    expect(await recibido(url)).toHaveLength(1);
    await boton(page, 'Hecho').tap();
    await pasan(page);
    await expect.poll(async () => (await recibido(url)).length).toBe(2);
    expect((await recibido(url))[1]).toEqual({ app: APP_NAME, id: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown, event: 'action_done', name: 'Leer 15 minutos', date: '2026-12-25', text: 'Hecho: Leer 15 minutos' });

    // Sin internet la app sigue igual y no se queja; al volver, sale.
    await sinRed(page);
    await agregar(page, 'Ordenar el escritorio');
    await boton(page, 'Hacerlo ahora').tap();
    await boton(page, 'Hecho').tap();
    await pasan(page);
    await page.clock.runFor(60_000);
    await expect(page.getByRole('alert')).toHaveCount(0);
    await expect(page.getByText(/error|falló|no llegó/i)).toHaveCount(0);
    expect(await guardado(page, 'hooks')).toHaveLength(1);
    await page.context().setOffline(false);
    await expect.poll(async () => (await recibido(url)).length).toBe(3);
    await conector(page, /^Webhook.*Encendido$/);
    await expect(page.getByText('El último aviso llegó')).toBeVisible();

    await page.getByLabel('Dirección del webhook').fill(`${url}/falla`);
    await boton(page, 'Guardar y encender').tap();
    await expect(page.getByText('Todavía no ha salido ningún aviso')).toBeVisible();
    await boton(page, 'Enviar prueba').tap();
    await expect(page.getByRole('alert')).toHaveText('No llegó: el servicio respondió 500. Revisa la dirección.');
    await boton(page, 'Quitar').tap();
    await expect(page.getByLabel('Dirección del webhook')).toHaveValue('');
    await expect(boton(page, 'Enviar prueba')).toHaveCount(0);
  });

  test('los cinco se abren sin internet, y lo que la necesita lo dice sin romperse', async ({ browser }) => {
    const page = await telefono(browser);
    await completa(page);
    await creaCuenta(page, correoNuevo());
    await conector(page, /^Webhook/);
    await page.getByLabel('Dirección del webhook').fill(HOOK());
    await boton(page, 'Guardar y encender').tap();
    await expect(page.getByText('Webhook encendido')).toBeVisible();
    await sinRed(page);
    await boton(page, 'Enviar prueba').tap();
    await expect(page.getByRole('alert')).toHaveText('Sin conexión. Intenta otra vez cuando tengas internet.');
    await conector(page, /^Calendario automático/);
    await boton(page, 'Conectar con Google').tap();
    await expect(page.getByRole('alert')).toHaveText('Sin conexión. Intenta otra vez cuando tengas internet.');
    for (const fila of [/^Atajos/, /^Notion/, /^Anki/]) {
      await conector(page, fila);
      await expect(main(page)).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
    }
  });

  test('el cierre avisa sin decir nada privado, y al cerrar sesión se olvida todo', async ({ browser }) => {
    const page = await telefono(browser);
    await completa(page);
    await creaCuenta(page, correoNuevo());
    await conector(page, /^Webhook/);
    const url = HOOK();
    await page.getByLabel('Dirección del webhook').fill(url);
    await boton(page, 'Guardar y encender').tap();
    await expect(page.getByText('Webhook encendido')).toBeVisible();
    await pasaA(page, '2026-12-26T21:00:00-05:00');
    await abreCierre(page);
    await page.getByLabel('Cosa buena 1').fill('algo muy privado');
    await animo(page, 2);
    await boton(page, 'Cerrar el día').tap();
    await pasan(page);
    await expect.poll(() => recibido(url)).toEqual([{ app: APP_NAME, id: expect.stringMatching(/^[0-9a-f-]{36}$/) as unknown, event: 'closing_saved', date: '2026-12-26', text: 'Cierre del día guardado' }]);
    await irA(page, /^Cuenta/);
    await boton(page, 'Cerrar sesión').tap();
    await boton(page, 'Dejar mis datos en este teléfono').tap();
    await expect(boton(page, 'Continuar con correo')).toBeVisible();
    await irA(page, /^Conectores Plus/); // sin sesión no hay plan: queda con su candado, sin error
    await expect(page.getByRole('heading', { name: 'Plus', level: 1 })).toBeVisible();
    expect((await guardado<{ key: string }>(page, 'meta')).map((m) => m.key)).not.toContain('connectors');
  });

  test('desde el aviso de Safari entra a su cuenta y la nota llega a la app', async ({ browser }) => {
    const app = await telefono(browser);
    const correo = correoNuevo();
    await completa(app);
    await creaCuenta(app, correo);
    const safari = await telefono(browser);
    await safari.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: false, configurable: true }); });
    await safari.goto('./?action=add&text=Desde%20Siri');
    await boton(safari, 'Entrar a mi cuenta').tap();
    await entra(safari, correo);
    await alDia(safari);
    await safari.getByRole('banner').getByRole('button').first().tap();
    await expect(hoja(safari).getByRole('textbox')).toHaveValue('Desde Siri');
    await boton(safari, 'Anotar').tap();
    await expect.poll(async () => { await app.clock.runFor(61_000); return (await vivas<{ text: string; deleted_at: null }>(app, 'notes')).map((x) => x.text); }).toEqual(['Desde Siri']);
  });
});
