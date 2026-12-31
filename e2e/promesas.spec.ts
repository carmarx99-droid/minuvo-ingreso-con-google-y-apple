import { expect, test, type Page } from '@playwright/test';
import { BUILT, FREE, type BuiltId } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { abreCierre, agregar, animo, boton, irA, irAEnfoque, irAHoy, pasaA, primeraAccion, quieta, reloj, sinCortes, sinFallas } from './ayuda.ts';

/** Lo que dicen el paywall, Más > Plus y la página de venta, contra lo que se puede usar. */
const DE_PLUS = BUILT.filter((m) => !FREE.has(m.id)).map((m) => m.id);
const nombre = (id: BuiltId) => es.modules[id][0];
const titulo = (page: Page) => page.getByRole('banner').getByRole('heading', { level: 1 });

test.beforeEach(({ context }) => reloj(context));
test.setTimeout(120_000); // recorren la app entera

test.describe('en la versión gratis', () => {
  test('todo lo que dice «Gratis» funciona sin cuenta', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await agregar(page, 'dentista viernes 3pm');
    // Hoy: frase, misión, pendientes y versión de dos minutos.
    await pasaA(page, '2026-12-26T10:00:00-05:00');
    await expect(page.locator('.coach')).toBeVisible();
    await boton(page, /^Elegir la misión/).tap();
    await page.getByLabel('¿Qué es lo más importante hoy?').fill('Terminar el borrador');
    await boton(page, 'Guardar misión').tap();
    await expect(page.getByText('Terminar el borrador').first()).toBeVisible();
    await boton(page, /^Pendientes e ideas/).tap();
    await page.getByLabel('Anota algo para después').fill('Una idea suelta');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog').getByText('Una idea suelta')).toBeVisible();
    await boton(page, 'Cerrar').tap();
    // Temporizador con sonidos y Boca abajo.
    await irAEnfoque(page);
    for (const sonido of ['Lluvia', 'Olas', 'Río']) await expect(boton(page, sonido)).toBeEnabled();
    await boton(page, 'Modo caja / Boca abajo').tap();
    await expect(boton(page, '10 min')).toBeVisible();
    await boton(page, 'Modo caja / Boca abajo').tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByRole('timer')).toBeVisible();
    await boton(page, 'Terminar').tap();
    await boton(page, 'Todavía no está hecho').tap(); // era para la misión
    // Respira.
    await boton(page, /^Respira/).tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByText('Inhala')).toBeVisible();
    await boton(page, 'Terminar').tap();
    await boton(page, 'Listo').tap();
    // Un camino con su propia meta.
    await page.getByRole('navigation').getByRole('button', { name: 'Crecer' }).tap();
    await page.getByLabel('¿Qué quieres lograr?').fill('Terminar mi libro');
    await boton(page, 'Seguir').tap();
    await boton(page, '21').tap();
    await page.getByLabel('¿Cuál es tu primer paso?').fill('Escribir una frase');
    await boton(page, 'Sembrar mi meta').tap();
    await expect(boton(page, /^Terminar mi libro Día 1 de 21/)).toBeVisible();
    // Ambientes y paisajes, cuenta y copia.
    await irA(page, /^Apariencia/);
    for (const [ambiente] of Object.values(es.look.ambients)) await page.getByRole('radio', { name: new RegExp(`^${ambiente}`) }).or(boton(page, new RegExp(`^${ambiente}`))).first().tap();
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'ink');
    for (const paisaje of Object.values(es.look.scenes)) await page.getByRole('radio', { name: new RegExp(`^${paisaje}`) }).or(boton(page, new RegExp(`^${paisaje}`))).first().tap();
    await irAHoy(page);
    await expect(page.locator('.scene')).toHaveAttribute('data-scene', 'forest');
    await irA(page, /^Cuenta/);
    await expect(titulo(page)).toHaveText('Cuenta');
    await irA(page, /^Copia de seguridad/);
    await expect(titulo(page)).toHaveText('Copia de seguridad');
    // De noche, el cierre.
    await pasaA(page, '2026-12-26T20:30:00-05:00');
    await abreCierre(page);
    await animo(page, 4);
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('heading', { name: 'Día cerrado' })).toBeVisible();
  });

  test('lo de Plus está dicho en todas partes igual, y cada nombre lleva a los planes', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, 'Completa');
    await expect(page.getByText('En la versión gratis se ve igual que Esencial. Con Plus se abre todo lo demás.')).toBeVisible();
    await sinFallas(page, 'Más, gratis');
    await irA(page, /^Plus/);
    await boton(page, 'Ver todo lo que abre').tap();
    const abre = page.getByRole('main').getByRole('listitem');
    for (const id of DE_PLUS) await expect(abre.filter({ hasText: nombre(id) }).first()).toBeVisible();
    for (const id of FREE) await expect(page.getByText(nombre(id), { exact: true })).toHaveCount(0);
    for (const id of DE_PLUS) {
      await irA(page, /^Elegir uno por uno/);
      await boton(page, new RegExp(`^${nombre(id)}.*Plus$`)).tap();
      await expect(titulo(page), nombre(id)).toHaveText('Plus');
      await quieta(page);
      await page.goBack();
      await quieta(page);
    }
  });

  test('el Modo Estricto se prueba 7 días, una sola vez; los retos largos llevan a los planes', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, /^Modo Estricto 7 días gratis/);
    // Los largos se miran: se ve lo que dan, y de ahí a los planes.
    await boton(page, '90 días').tap();
    await expect(page.getByText('Brote crece a su tamaño máximo')).toBeVisible();
    await expect(page.getByText('al menos el 85 % de los días cumplidos')).toBeVisible(); // antes de empezar
    await expect(boton(page, 'Continuar')).toHaveCount(0);
    await boton(page, 'Ver Plus').tap();
    await expect(titulo(page)).toHaveText('Plus');
    await expect(page.getByRole('heading', { name: 'Retos que hacen crecer a tu Brote' })).toBeVisible();
    await expect(page.getByText('al menos el 85 % de los días cumplidos')).toBeVisible();
    await page.goBack();
    await quieta(page);
    for (let i = 0; i < 3; i++) await boton(page, 'Continuar').tap();
    const firma = boton(page, /Mantén presionado/);
    await firma.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await firma.focus();
    await page.keyboard.down('Enter');
    await page.clock.runFor(3200);
    await page.keyboard.up('Enter');
    await expect(page.getByRole('heading', { name: '7 días, desde mañana' })).toBeVisible();
    await pasaA(page, '2027-01-02T09:00:00-05:00');
    await expect(page.getByRole('heading', { level: 1, name: 'Terminado. 7 días' })).toBeVisible();
    await expect(page.getByText('Fue tu prueba gratis.')).toBeVisible();
    await sinFallas(page, 'fin de la prueba');
    await boton(page, 'Ver Plus').tap();
    await expect(titulo(page)).toHaveText('Plus');
    await irA(page, /^Modo Estricto Plus/);
    await expect(page.getByText('Ya usaste tu prueba gratis.')).toBeVisible();
    await expect(boton(page, 'Continuar')).toHaveCount(0);
  });
});

test.describe('con Plus', () => {
  test.use({ storageState: 'node_modules/.cache/plus.json' });
  test('el Modo Estricto abre los retos de 7, 30, 60 y 90 días, y cada uno dice lo que da', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, /^Modo Estricto/);
    for (const [dias, premio] of [['7 días', 'Cinta de reto'], ['30 días', 'Farol'], ['60 días', 'Telescopio'], ['90 días', 'Corona de oro']] as const) {
      await boton(page, dias).tap();
      await expect(boton(page, dias)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('status', { name: 'Lo que te espera al terminarlo' })).toContainText(premio);
      await expect(boton(page, 'Continuar')).toBeVisible();
    }
    await expect(page.getByText('Prueba gratis. Una sola vez.')).toHaveCount(0);
  });
  test('cada módulo prometido se abre', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, 'Completa');
    const pestana = async (n: string) => { await page.getByRole('navigation').getByRole('button', { name: n }).tap(); await quieta(page); };
    const main = page.getByRole('main');
    const abre: Record<string, () => Promise<void>> = {
      routines: async () => { await irAEnfoque(page); await boton(page, /^Rutinas guiadas/).tap(); await expect(titulo(page)).toHaveText('Rutinas guiadas'); await expect(boton(page, 'Nueva rutina')).toBeVisible(); await page.goBack(); },
      greenhouse: async () => { await irAEnfoque(page); await boton(page, /^Tu invernadero/).tap(); await expect(titulo(page)).toHaveText('Tu invernadero'); await page.goBack(); },
      connectors: async () => {
        for (const c of [es.connectors.feed, es.connectors.shortcuts, es.connectors.markdown, es.connectors.anki, es.connectors.webhook]) {
          await irA(page, /^Conectores/);
          await main.getByRole('button', { name: new RegExp(`^${c.title}`) }).tap();
          await expect(titulo(page)).toHaveText(c.title);
          await page.goBack();
        }
      },
      systems: async () => { await irA(page, /sistemas/); await expect(boton(page, /sistema/i).first()).toBeVisible(); },
    };
    for (const id of ['calendar', 'goals', 'weekly'] as const) abre[id] = async () => { await irA(page, new RegExp(`^${nombre(id)}`)); await expect(titulo(page)).toHaveText(nombre(id)); };
    for (const id of ['review', 'postcards'] as const) abre[id] = async () => { await pestana('Crecer'); await expect(main.getByText(nombre(id)).first()).toBeVisible(); };
    for (const id of ['week', 'pixels', 'simulator', 'patterns', 'rhythm', 'identity'] as const) abre[id] = async () => { await pestana('Progreso'); await expect(main.getByText(nombre(id)).first()).toBeVisible(); };
    expect(Object.keys(abre).sort()).toEqual([...DE_PLUS].sort());
    for (const id of DE_PLUS) await test.step(nombre(id), abre[id]!);
  });
});

test('entrar no muestra planes, y Más > Plus dice todo lo que abre', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage();
  await page.goto('./');
  await boton(page, 'Probar sin cuenta').tap();
  await expect(page.locator('.entry')).toHaveCount(0);
  await expect(page.getByRole('radio')).toHaveCount(0);
  await irA(page, /^Plus/);
  // Primero su semana y dos beneficios; la lista completa, a un toque.
  await expect(page.getByRole('heading', { name: es.plan.week })).toBeVisible();
  for (const [beneficio] of [es.plan.best.goals, es.plan.best.rooms]) await expect(page.getByText(beneficio, { exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: es.plan.groups[0]![0] })).toHaveCount(0);
  await boton(page, es.plan.fullList).tap();
  for (const [grupo, filas] of es.plan.groups) {
    const lista = page.getByRole('list', { name: grupo });
    for (const [texto] of filas) await expect(lista.getByText(texto, { exact: true })).toBeVisible();
  }
  await sinCortes(page, 'Plus');
});
