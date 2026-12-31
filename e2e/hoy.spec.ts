import { expect, test, type Page } from '@playwright/test';

import { abreCierre, ambiente, animo, agregar, boton, energia, brote, escribeLaMia, irA, irAHoy, irAProgreso, pasaA, primeraAccion, reloj, sinRed, letraGrande, sinCortes, sinFallas } from './ayuda.ts';

test.beforeEach(({ context }) => reloj(context));

const VACIO = 'Dos minutos para ti';
const vacio = (page: Page) => page.getByRole('heading', { name: VACIO });

test.describe('primer uso', () => {
  test('primera acción hecha en 2 toques, sin cuenta, y queda guardada', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(() => {
      const w = window as unknown as { toques: number };
      w.toques = 0;
      addEventListener('click', () => w.toques++, true);
    });
    await expect(vacio(page)).toBeVisible();
    await boton(page, 'Empezar (2 min)').tap();
    await expect(page.getByRole('timer')).toHaveText(/^(2:00|1:5\d)$/);
    await expect(page.getByRole('heading', { name: 'Estira los brazos y respira tres veces' })).toBeVisible();
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { toques: number }).toques)).toBe(2);
    await expect(page.getByRole('status').getByText('Hecho. ¿Lo repetimos cada día?')).toBeVisible();
    // Aunque no responda, lo hecho ya cuenta.
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'Estirar 5 minutos' })).toBeChecked();
  });

  test('al llegar ya hay una sola idea, con exactamente tres opciones; al tocar una categoría cambia y «Otra idea» rota dentro de ella', async ({ page }) => {
    await page.goto('./');
    const principal = page.getByRole('main');
    await expect(principal.locator('.chips').getByRole('button')).toHaveText(['Mover el cuerpo', 'Bajar el ruido', 'Avanzar en algo', 'Poner orden', 'Crear', 'Conectar']);
    const idea = page.locator('.first-idea');
    await expect(idea.getByRole('heading')).toHaveText('Estira los brazos y respira tres veces');
    await expect(boton(page, 'Mover el cuerpo')).toHaveAttribute('aria-pressed', 'true');
    await boton(page, 'Poner orden').tap();
    await expect(idea.getByRole('button')).toHaveText(['Empezar (2 min)', 'Otra idea', 'Escribir la mía']);
    await expect(idea.getByRole('heading')).toHaveCount(1);
    const vistas: string[] = [];
    for (let i = 0; i < 3; i++) {
      vistas.push((await idea.getByRole('heading').textContent())!);
      await boton(page, 'Otra idea').tap();
      await expect(idea.getByRole('heading')).not.toHaveText(vistas[i]!);
    }
    expect(new Set(vistas).size).toBe(3);
    await expect(idea.getByRole('heading')).toHaveText(vistas[0]!); // dio la vuelta sin salir de la categoría
    // Al ir a otra y volver, sigue donde estaba.
    await boton(page, 'Otra idea').tap();
    await boton(page, 'Crear').tap();
    await boton(page, 'Poner orden').tap();
    await expect(idea.getByRole('heading')).toHaveText(vistas[1]!);
    await expect(boton(page, 'Poner orden')).toHaveAttribute('aria-pressed', 'true');
    await expect(vacio(page)).toBeVisible(); // nada se guardó todavía
  });

  test('puede empezar escribiendo la suya', async ({ page }) => {
    await page.goto('./');
    await escribeLaMia(page, 'Leer un cuento', async () => { await expect(page.getByLabel('Su versión de dos minutos')).toHaveValue('Lee una página'); });
    await expect(page.getByRole('heading', { name: 'Lee una página' })).toBeVisible();
  });

  test('con lo primero creado, esa pantalla no vuelve nunca, ni al quitarlo todo', async ({ page }) => {
    await page.goto('./');
    await escribeLaMia(page, 'Leer un cuento');
    await boton(page, /^Editar: /).tap();
    await boton(page, /^Quitar/).tap();
    await expect(page.getByRole('heading', { name: 'Nada para hoy' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Nada para hoy' })).toBeVisible();
    await expect(vacio(page)).toHaveCount(0);
  });

  test('si deja la sesión a medias, queda en su Hoy normal con la acción esperando', async ({ page }) => {
    await page.goto('./');
    await boton(page, 'Bajar el ruido').tap();
    await boton(page, 'Empezar (2 min)').tap();
    await boton(page, 'Terminar').tap();
    await boton(page, 'Todavía no está hecho').tap();
    await expect(page.getByRole('heading', { name: 'Cierra los ojos y respira lento diez veces' })).toBeVisible();
    await expect(vacio(page)).toHaveCount(0);
  });
});

test.describe('sin conexión', () => {
  test('abre, guarda y conserva todo sin red, incluso tras cerrar', async ({ page, context }) => {
    await page.goto('./');
    await sinRed(page);
    await page.reload();
    await boton(page, 'Poner orden').tap();
    await boton(page, 'Empezar (2 min)').tap();
    await boton(page, 'Hecho').tap();
    await boton(page, 'Sí, repetir').tap();
    await agregar(page, 'Llamar a mamá');
    await page.close();

    const otra = await context.newPage();
    await otra.goto('./');
    await expect(otra.getByRole('heading', { name: 'Te queda: Llamar a mamá' })).toBeVisible();
    await boton(otra, 'Hacerlo ahora').tap();
    await expect(otra.getByRole('heading', { name: 'Abre la conversación y escribe el saludo' })).toBeVisible();
  });

  test('si el navegador no deja guardar, lo dice en vez de quedarse en blanco', async ({ page }) => {
    await page.addInitScript(() => {
      IDBFactory.prototype.open = () => { throw new DOMException('bloqueado', 'SecurityError'); };
    });
    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'No se puede guardar en este navegador' })).toBeVisible();
    await expect(boton(page, 'Intentar de nuevo')).toBeVisible();
  });

  test('no pide nada a internet al usarla', async ({ page }) => {
    const fuera: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) fuera.push(r.url()); });
    await primeraAccion(page);
    expect(fuera).toEqual([]);
  });

  test('el hosting manda los encabezados correctos y nada queda bloqueado', async ({ page, request }) => {
    const cabeceras = async (ruta: string) => (await request.get(ruta)).headers();
    expect((await cabeceras('manifest.webmanifest'))['content-type']).toBe('application/manifest+json');
    expect((await cabeceras('sw.js'))['cache-control']).toBe('no-cache');
    const problemas: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problemas.push(m.text()); });
    page.on('pageerror', (e) => problemas.push(e.message));
    await primeraAccion(page);
    const js = await page.locator('script[type=module]').getAttribute('src');
    expect((await cabeceras(js ?? ''))['cache-control']).toContain('immutable');
    expect((await cabeceras('./'))['content-security-policy']).toContain("default-src 'self'");
    expect(problemas).toEqual([]);
  });

  test('el estado de la app dice si abre sin internet', async ({ page }) => {
    await page.goto('./');
    await sinRed(page);
    await page.reload();
    await irA(page, 'Estado de la app');
    await expect(page.getByRole('listitem').filter({ hasText: 'Abre sin internet' })).toContainText('Sí');
    await expect(page.getByRole('listitem').filter({ hasText: 'Versión' })).toContainText(/\d+\.\d+\.\d+, del \d+ de/);
  });

  test('se puede instalar', async ({ page, request }) => {
    await page.goto('./');
    const href = await page.locator('link[rel=manifest]').getAttribute('href');
    const manifest = await (await request.get(href ?? '')).json() as { name: string; display: string; icons: { src: string }[] };
    expect(manifest.display).toBe('standalone');
    expect(manifest.name).toBe(await page.title());
    for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  });
});

test.describe('Brote', () => {
  test('viene encendido y sereno; solo texto en un toque, y se recuerda', async ({ page }) => {
    await primeraAccion(page);
    await expect(brote(page)).toBeVisible();
    await expect(brote(page)).toHaveAttribute('data-mood', 'happy');
    await irA(page, /^Apariencia/);
    await boton(page, /^Solo texto/).tap();
    await irAHoy(page);
    await expect(brote(page)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await expect(brote(page)).toHaveCount(0);
    await irA(page, /^Apariencia/);
    await boton(page, /^Con Brote/).tap();
    await irAHoy(page);
    await expect(brote(page)).toBeVisible();
  });
  test('la primera acción le trae algo; se viste, cambia de color y de nombre, y queda guardado', async ({ page, context }) => {
    await primeraAccion(page);
    await boton(page, /^Tengo algo nuevo/).tap();
    const hoja = page.getByRole('dialog', { name: 'Brote' });
    const bufanda = hoja.getByRole('button', { name: /^Bufanda/ });
    await expect(bufanda).toContainText('Nuevo');
    await bufanda.tap();
    await expect(bufanda).toHaveAttribute('aria-pressed', 'true');
    await expect(hoja.getByText('3 días activos, seguidos o no. Llevas 1')).toBeVisible();
    // Los nueve de los retos van aparte, siempre a la vista.
    const retos = hoja.getByRole('list', { name: 'Solo en el Modo Estricto' }).getByRole('listitem');
    await expect(retos).toHaveCount(9);
    await expect(hoja.getByRole('listitem')).toHaveCount(3 + 9);
    await boton(page, 'Ver 7 más').tap();
    await expect(hoja.getByRole('listitem')).toHaveCount(10 + 9);
    await expect(hoja.getByText('Capa')).toHaveCount(0); // sorpresa
    await boton(page, 'Lila').tap();
    await page.getByLabel('Nombre').fill('Pepe');
    await page.getByRole('dialog', { name: 'Pepe' }).getByRole('button', { name: 'Cerrar' }).tap();
    await expect(boton(page, /^Tengo algo nuevo/)).toHaveCount(0);
    await sinRed(page);
    await page.close();
    const otra = await context.newPage();
    await otra.goto('./');
    await expect(boton(otra, 'Saludar a Pepe')).toBeVisible();
    await expect(brote(otra)).toHaveAttribute('data-tint', 'lilac');
    await expect(brote(otra)).toHaveAttribute('data-wearing', 'scarf');
    // La misma en toda la app, con su nombre debajo.
    for (const donde of ['Enfoque', 'Crecer', 'Más']) {
      await irA(otra, donde);
      const suya = otra.locator('main .brote').first();
      await expect(suya, donde).toHaveAttribute('data-tint', 'lilac');
      await expect(suya, donde).toHaveAttribute('data-wearing', 'scarf');
      await expect(otra.locator('main').getByText('Pepe', { exact: true }).first(), donde).toBeVisible();
    }
    await irAHoy(otra);
    await irA(otra, 'Más');
    await otra.getByRole('main').getByRole('button', { name: /^Pepe/ }).tap();
    await otra.getByRole('dialog').getByRole('button', { name: /^Bufanda/ }).tap();
    await boton(otra, 'Cerrar').tap();
    await irAHoy(otra);
    await expect(brote(otra)).not.toHaveAttribute('data-wearing');
  });

  test('si deshace la única acción antes de recibirlo, el regalo espera', async ({ page }) => {
    await page.goto('./');
    await escribeLaMia(page, 'Leer un cuento');
    await boton(page, 'Hecho').tap();
    await expect(boton(page, /^Tengo algo nuevo/)).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Tengo algo nuevo/)).toHaveCount(0);
  });

  test('con «Solo texto» no hay avisos ni guardarropa', async ({ page }) => {
    await primeraAccion(page);
    await irA(page, /^Brote/);
    await boton(page, 'Cerrar').tap();
    await boton(page, /^Apariencia/).tap();
    await boton(page, /^Solo texto/).tap();
    await boton(page, 'Más').first().tap();
    await expect(boton(page, /^Brote/)).toHaveCount(0);
    await irAHoy(page);
    await expect(boton(page, /^Tengo algo nuevo/)).toHaveCount(0);
  });

  test('se puede apagar antes de la primera acción', async ({ page }) => {
    await page.goto('./');
    await irA(page, /^Apariencia/);
    await boton(page, /^Solo texto/).tap();
    await irAHoy(page);
    await expect(page.getByRole('heading', { name: VACIO })).toBeVisible();
    await expect(brote(page)).toHaveCount(0);
  });
});

test.describe('el día', () => {
  test('muestra 1, 3 o 5 acciones según la energía', async ({ page }) => {
    await page.goto('./');
    await escribeLaMia(page, 'Uno');
    for (const x of ['Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis']) await agregar(page, x);
    const visibles = async () => 1 + (await page.getByRole('main').getByRole('checkbox').count());
    expect(await visibles()).toBe(1);
    await energia(page, 'Media');
    await expect.poll(visibles).toBe(3);
    await expect(page.getByRole('heading', { name: '¿Cómo andas de energía?' })).toBeVisible(); // sigue a la vista
    await energia(page, 'Alta');
    await expect.poll(visibles).toBe(5);
    await expect(boton(page, 'Ver 1 pendiente más')).toBeVisible();
  });

  test('marcar y deshacer', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer un cuento');
    await boton(page, 'Hacerlo ahora').tap();
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('checkbox', { name: 'Leer un cuento' })).toBeChecked();
    await boton(page, 'Deshacer').tap();
    await expect(page.getByRole('heading', { name: 'Lee una página' })).toBeVisible();
  });

  test('descansar no borra nada y se puede volver', async ({ page }) => {
    await page.goto('./');
    await escribeLaMia(page, 'Leer un cuento');
    await boton(page, 'Hoy descanso').tap();
    await expect(page.getByRole('heading', { name: 'Hoy descansas' })).toBeFocused();
    await boton(page, 'Volver a mi día').tap();
    await expect(page.getByRole('heading', { name: 'Lee una página' })).toBeVisible();
  });

  test('mañana vuelve el hábito, sin reproches', async ({ page }) => {
    await page.clock.setSystemTime(new Date('2026-12-25T23:58:00-05:00'));
    await primeraAccion(page);
    await page.clock.runFor(4 * 60_000); // cruza la medianoche con la app abierta
    await expect(page.getByText('Para el viernes, 25 de diciembre.')).toBeVisible(); // ofrece cerrar ese día, sin tapar la acción
    await expect(page.getByRole('heading', { name: 'Cierra los ojos y respira lento diez veces' })).toBeVisible();
    await pasaA(page, '2027-01-02T09:00:00-05:00');
    await expect(page.getByText(/^Qué bueno verte\./)).toBeVisible();
    await boton(page, 'Hecho').tap();
    await expect(boton(page, /para ponerme$/)).toBeVisible(); // bufanda y la capa por volver
    await expect(page.getByText(/fallaste|perdiste|racha|vencid/i)).toHaveCount(0);
  });
});

test('un archivo que no es una copia de esta app se rechaza sin cambiar nada', async ({ page }) => {
  await page.goto('./');
  await irA(page, /^Copia de seguridad/);
  for (const texto of ['{"otra":"cosa"}', '[]', 'hola', '{"kind":"backup","format":1,"rows":{}}']) {
    await page.locator('input[type=file]').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(texto) });
    await expect(page.getByRole('alert')).toContainText('no es una copia válida');
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: VACIO })).toBeVisible();
});

test.describe('accesibilidad', () => {
  test.slow(); // recorre toda la app en una sola prueba
  /** Recorre las pantallas y deja que `revisa` mire cada una. */
  async function recorre(page: Page, revisa: (donde: string) => Promise<void>) {
    await page.goto('./');
    await revisa('primera acción');
    await boton(page, 'Avanzar en algo').tap();
    await revisa('propuesta');
    await boton(page, 'Empezar (2 min)').tap();
    await boton(page, 'Hecho').tap();
    await boton(page, 'Sí, repetir').tap();
    await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
    await revisa('listo');
    await boton(page, /^Tengo algo nuevo/).tap();
    await boton(page, 'Ver 7 más').tap();
    await boton(page, /^Bufanda/).tap();
    await revisa('guardarropa');
    await boton(page, 'Cerrar').tap();
    for (const x of ['Leer un cuento largo antes de dormir', 'Tres', 'Cuatro', 'Cinco', 'Seis']) await agregar(page, x);
    await boton(page, 'Hacerlo ahora').tap();
    await energia(page, 'Media');
    await expect(page.getByRole('heading', { name: 'También puedes' })).toBeVisible();
    await revisa('hoy');
    await boton(page, /^Editar: /).tap();
    await boton(page, 'Más opciones').tap();
    await revisa('editor');
    await boton(page, 'Cerrar').tap();
    await boton(page, /^Elegir la misión/).tap();
    await revisa('elegir misión');
    await page.getByLabel('¿Qué es lo más importante hoy?').fill('Terminar el borrador');
    await boton(page, 'Guardar misión').tap();
    await boton(page, /^Pendientes e ideas/).tap();
    await page.getByLabel('Anota algo para después').fill('Una idea bastante larga para el taller de enero');
    await boton(page, 'Anotar').tap();
    await boton(page, /^Una idea/).tap();
    await revisa('pendientes');
    await boton(page, 'Cerrar').tap();
    await irA(page, 'Completa');
    await revisa('más');
    for (const [fila, donde] of [[/^Elegir uno/, 'módulos'], [/^Apariencia/, 'apariencia'], [/^Copia de/, 'copia'], [/^Estado/, 'estado']] as const) {
      await boton(page, fila).tap();
      await expect(page.locator('.pushed')).toBeVisible();
      await revisa(donde);
      await page.goBack();
    }
    await boton(page, /^Hábitos y sistemas/).tap();
    await revisa('hábitos');
    await boton(page, 'Nuevo sistema').tap();
    await revisa('sistema');
    await boton(page, 'Cerrar').tap();
    await pasaA(page, '2026-12-26T20:00:00-05:00');
    await revisa('noche');
    await abreCierre(page);
    await animo(page, 4);
    await revisa('cierre');
    await boton(page, 'Cerrar el día').tap();
    await expect(page.getByRole('heading', { name: 'Día cerrado' })).toBeVisible();
    await revisa('día cerrado');
  }

  for (const [nombre, palette, tone] of [['de día', 'morning', 'light'], ['oscuro', 'plum', 'dark']] as const) {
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

test('la mascota piensa algo distinto en la mañana, al mediodía y en la noche, y se queja si la tocan mucho', async ({ page }) => {
  await primeraAccion(page);
  await boton(page, /^Tengo algo nuevo/).tap();
  await boton(page, 'Cerrar').tap();
  const idea = page.locator('.bubble[data-thought]');
  const vistas = new Set<string>();
  for (const hora of ['08:00', '13:00', '16:00', '21:00']) {
    await pasaA(page, `2026-12-26T${hora}:00-05:00`);
    await expect(idea).toBeVisible();
    vistas.add((await idea.textContent())!);
  }
  expect(vistas.size).toBe(3); // la una y las cuatro son el mismo momento
  const toca = page.locator('.companion-figure .pet'), queja = page.locator('.pet-says');
  for (let i = 0; i < 4; i++) await toca.tap();
  await expect(queja).toBeEmpty();
  await toca.tap();
  await expect(queja).toHaveText('¡Ya!');
  await expect(idea).toHaveCount(0);
});

test('un aviso sin botón se va al cambiar de pestaña, para no tapar la siguiente', async ({ page }) => {
  await primeraAccion(page);
  await expect(page.locator('.toast')).toBeVisible();
  await irAProgreso(page);
  await expect(page.locator('.toast')).toHaveCount(0);
});
