import { expect, test, type Page } from '@playwright/test';
import { ambiente, agregar, boton, guardado, irA, irAHoy, irAProgreso, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';
import { historial, llenar } from './progreso-datos.ts';

test.beforeEach(({ context }) => reloj(context));

const pestanas = (page: Page) => page.getByRole('navigation').getByRole('button');
const titulo = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const MODULOS = ['Tu año en píxeles', 'Qué va con tus días buenos', 'Tu ritmo por día', 'En quién te estás convirtiendo'];

async function enProgreso(page: Page, nivel: 'Esencial' | 'Completa' = 'Completa', datos?: Record<string, object[]>) {
  await primeraAccion(page);
  if (nivel !== 'Esencial') {
    await irA(page, nivel);
    await expect(page.getByText(`Ahora está en ${nivel}`)).toBeVisible();
  }
  if (datos) await llenar(page, datos);
  await irAProgreso(page);
}
/** Las cuentas se hacen aparte, recorriendo los datos, para compararlas con lo que muestra la pantalla. */
const DATOS = historial('2026-01-20');
const promedio = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
const coma = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '');
const semana = (f: { local_date: string }) => f.local_date >= '2026-12-21';

test.describe('tu año con 10 minutos', () => {
  test('Leer e Idioma son guías que se pueden cambiar', async ({ page }) => {
    await enProgreso(page, 'Esencial');
    const plazo = (n: number) => page.locator('.sim-spans li').nth(n);
    await expect(titulo(page, 'Tu año con 10 minutos')).toBeVisible();
    await boton(page, 'Leer').tap();
    await expect(plazo(2)).toContainText('2.920');
    await expect(page.getByText('Al cabo del año, unos 11 libros y 61 horas de lectura.')).toBeVisible();
    const minutos = page.getByLabel('Minutos al día');
    expect([await minutos.getAttribute('min'), await minutos.getAttribute('max')]).toEqual(['2', '60']);
    await minutos.fill('60');
    await expect(titulo(page, 'Tu año con 60 minutos')).toBeVisible();
    await expect(plazo(0)).toContainText('1.440');
    await minutos.fill('10');
    await boton(page, 'Cambiar cómo se cuenta').tap();
    await page.getByLabel('Cuántas').fill('4');
    await expect(plazo(2)).toContainText('1.460');
    await expect(page.getByText('Estimado con 4 páginas cada 10 minutos y libros de 250.')).toBeVisible();
    await page.getByLabel('Cámbiale el nombre a tu gusto').fill('Leer la Biblia');
    await expect(boton(page, 'Empezar: leer la Biblia 10 min al día')).toBeVisible();
    await boton(page, 'Volver a la guía').tap();
    await expect(page.getByLabel('Cámbiale el nombre a tu gusto')).toHaveValue('Leer');
    await expect(plazo(2)).toContainText('2.920');
  });

  test('primero lo propio, con su medida, se recuerda y se vuelve un hábito', async ({ page }) => {
    await enProgreso(page, 'Esencial');
    const plazo = (n: number) => page.locator('.sim-spans li').nth(n);
    await expect(plazo(2)).toContainText('horas');
    await expect(boton(page, /^Empezar:/)).toHaveCount(0); // falta decir qué
    await page.getByLabel('¿Qué te gustaría hacer un rato cada día?').fill('Tocar guitarra');
    await page.getByLabel('Minutos al día').fill('22');
    await expect(page.getByText('Al cabo del año, 134 horas de tocar guitarra.')).toBeVisible();
    await boton(page, 'Contarlo a mi manera').tap();
    await page.getByLabel('De qué').fill('canciones');
    await page.getByLabel('Cada cuántos minutos').fill('30');
    await expect(plazo(2)).toContainText('268');
    await expect(plazo(2)).toContainText('canciones');
    await boton(page, 'Listo').tap();
    await boton(page, 'Idioma').tap();
    await boton(page, 'Lo mío').tap();
    await expect(plazo(2)).toContainText('268'); // probar una guía no borra lo suyo
    await page.reload();
    await irAProgreso(page);
    await expect(page.getByLabel('¿Qué te gustaría hacer un rato cada día?')).toHaveValue('Tocar guitarra');
    await boton(page, 'Empezar: tocar guitarra 22 min al día').tap();
    await expect(page.getByLabel('¿Qué quieres hacer?')).toHaveValue('Tocar guitarra 22 min');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(await guardado(page, 'items')).toEqual(expect.arrayContaining([expect.objectContaining({ title: 'Tocar guitarra 22 min', kind: 'habit' })]));
  });
});

test.describe('la pestaña', () => {
  test('en Esencial trae la semana y el año; en Completa, los cinco; en Mínima no está', async ({ page }) => {
    await enProgreso(page, 'Esencial');
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await expect(boton(page, /^Tu semana en un minuto/)).toBeVisible();
    await expect(titulo(page, MODULOS[0]!)).toBeVisible();
    for (const m of MODULOS.slice(1)) await expect(titulo(page, m)).toHaveCount(0);
    await irA(page, 'Completa');
    await irAProgreso(page);
    for (const m of MODULOS) await expect(titulo(page, m)).toBeVisible();
    await irA(page, 'Mínima');
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await boton(page, 'Completa').tap();
    await irA(page, /^Elegir uno por uno/);
    for (const m of ['Tu semana en un minuto', 'Tu año con 10 minutos', ...MODULOS]) await page.getByRole('checkbox', { name: m }).tap();
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Más']);
  });
  test('Hoy sigue igual con todo encendido', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    await expect(page.getByRole('heading', { name: 'Te queda: Leer 15 minutos' })).toBeVisible();
    const antes = await page.getByRole('main').innerText();
    await irA(page, /^Elegir uno por uno/);
    for (const m of MODULOS.slice(1)) await page.getByRole('checkbox', { name: m }).tap();
    await irAHoy(page);
    expect(await page.getByRole('main').innerText()).toBe(antes);
  });
  test('el primer día ya tiene color y no afirma nada que no sepa', async ({ page }) => {
    await enProgreso(page);
    await expect(page.locator('.year-grid rect[data-level="5"]')).toHaveCount(1);
    await expect(page.getByText('1 día con algo hecho')).toBeVisible();
    await expect(page.getByText(/^Con él, 0 de 14\. Sin él, 0 de 14\.$/)).toBeVisible();
    await expect(page.getByText('Aparece mañana, con tu primer día completo.')).toBeVisible();
    await expect(page.getByText(/más fuerte|de ánimo$/)).toHaveCount(0);
    await boton(page, 'Ánimo').tap();
    await expect(page.getByText('Todavía sin color')).toBeVisible();
  });
});

test.describe('tu semana en un minuto', () => {
  const lamina = (page: Page) => page.locator('.slide').filter({ visible: true });
  const cual = (page: Page) => page.locator('.story [role=status]');

  test('cada número sale de lo guardado', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await expect(boton(page, /^Tu semana en un minuto Esta semana, hasta hoy/)).toBeVisible();
    await boton(page, /^Tu semana en un minuto/).tap();
    await expect(titulo(page, 'Del 21 al 27 de diciembre')).toBeVisible();
    const marcas = DATOS.item_logs.filter(semana);
    const animo = DATOS.day_states.filter(semana).map((d) => d.mood);
    const slide = (id: string) => page.locator(`[data-slide=${id}]`);
    await expect(slide('all')).toContainText(`${marcas.length} cosas hechas`);
    await expect(slide('all')).toContainText(`En ${new Set(marcas.map((m) => m.local_date)).size} días`);
    const veces = DATOS.items.map((h) => [h.title, marcas.filter((m) => m.item_id === h.id).length] as const).sort((a, b) => b[1] - a[1]);
    await expect(slide('top')).toContainText(veces[0]![0]);
    await expect(slide('top').locator('.letters i[data-on]')).toHaveCount(veces[0]![1]);
    await expect(slide('focus')).toContainText('3 h de enfoque'); // 25 + 50 + 15 + 90
    await expect(slide('focus')).toContainText('En 4 sesiones');
    await expect(slide('focus').locator('.plant[data-dry]')).toHaveCount(1);
    await expect(slide('grow')).toContainText('3 pasos en tus caminos');
    await expect(slide('grow')).toContainText('18 repasos de tarjetas');
    await expect(slide('mood')).toContainText(`Ánimo: ${['mal', 'bajo', 'normal', 'bien', 'muy bien'][Math.round(promedio(animo)) - 1]}`);
    await expect(slide('mood')).toContainText(`Energía: ${coma(promedio(DATOS.day_states.filter(semana).map((d) => d.closing_energy)))} de 5`);
    await expect(slide('good').getByRole('listitem')).toHaveCount(4);
  });
  test('se pasa con el botón o con el dedo, y Listo vuelve a Progreso', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await boton(page, /^Tu semana en un minuto/).tap();
    await expect(cual(page)).toHaveText(/^1 de 7/);
    await expect(boton(page, 'Anterior')).toHaveCount(0);
    await boton(page, 'Siguiente').tap();
    await expect(cual(page)).toHaveText(/^2 de 7/);
    await expect.poll(() => page.locator('.story-track').evaluate((e) => e.scrollLeft / e.clientWidth)).toBe(1);
    await page.locator('.story-track').evaluate((e) => e.scrollTo({ left: e.clientWidth * 4 })); // lo que hace el dedo
    await expect(cual(page)).toHaveText(/^5 de 7: ánimo/);
    await boton(page, 'Anterior').tap();
    await expect(cual(page)).toHaveText(/^4 de 7/);
    for (const n of [5, 6, 7]) {
      await boton(page, 'Siguiente').tap();
      await expect(cual(page)).toHaveText(new RegExp(`^${n} de 7`));
    }
    await boton(page, 'Listo').tap();
    await expect(titulo(page, 'Progreso')).toBeVisible();
    await expect(lamina(page)).toHaveCount(0);
  });
  test('ajustar abre el hábito que pidió demasiado', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await boton(page, /^Tu semana en un minuto/).tap();
    const texto = await page.locator('[data-slide=end] p').innerText();
    expect(texto).toContain('pidió más de lo que la semana daba');
    for (let i = 0; i < 6; i++) await boton(page, 'Siguiente').tap();
    await boton(page, 'Ajustar').tap();
    await expect(page.getByLabel('¿Qué quieres hacer?')).toHaveValue(/«(.+)»/.exec(texto)![1]!);
  });
  test('el lunes repasa la semana que terminó; las flechas llevan a otras', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await pasaA(page, '2026-12-28T10:00:00-05:00');
    await irAProgreso(page);
    await boton(page, /^Tu semana en un minuto Del 21 al 27 de diciembre/).tap();
    await boton(page, 'Semana siguiente').tap();
    await expect(titulo(page, 'Del 28 de diciembre al 3 de enero')).toBeVisible();
    await expect(titulo(page, 'Esta semana empieza cuando quieras')).toBeVisible();
    await expect(boton(page, 'Semana siguiente')).toBeDisabled();
    await boton(page, 'Semana anterior').tap();
    await boton(page, 'Semana anterior').tap();
    await expect(titulo(page, 'Del 14 al 20 de diciembre')).toBeVisible();
    const marcas = DATOS.item_logs.filter((m) => m.local_date >= '2026-12-14' && m.local_date <= '2026-12-20');
    await expect(page.locator('[data-slide=all]')).toContainText(`${marcas.length} cosas hechas`);
  });
  test('lo que está apagado no aparece', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await irA(page, /^Elegir uno por uno/);
    for (const m of ['Cierre del día', 'Tus caminos', 'Repaso', 'Temporizador', 'Rutinas guiadas']) await page.getByRole('checkbox', { name: m }).tap();
    await irAProgreso(page);
    await boton(page, /^Tu semana en un minuto/).tap();
    await expect(page.locator('.slide')).toHaveCount(4); // todo, lo que más, respirar y el final
    await expect(page.getByRole('main').getByText(/ánimo|enfoque$|caminos/i)).toHaveCount(0);
  });
});

test.describe('tu año en píxeles', () => {
  /** Toca la casilla de un día, por su lugar en el dibujo. */
  async function toca(page: Page, dia: string) {
    const caja = (await page.locator('.year-grid svg').boundingBox())!;
    const [, mes, n] = dia.split('-').map(Number) as [number, number, number];
    await page.touchscreen.tap(caja.x + ((n - 0.6) / 31) * caja.width, caja.y + ((mes - 0.5) / 12) * caja.height);
  }
  const dice = (page: Page) => page.locator('.year-day [role=status]');

  test('hay un color por cada cierre y tocar un día dice cuál fue', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await expect(page.locator('.year-grid rect[data-level]:not([data-level="0"])')).toHaveCount(DATOS.day_states.length);
    for (const nivel of [1, 2, 3, 4, 5]) await expect(page.locator(`.year-grid rect[data-level="${nivel}"]`)).toHaveCount(DATOS.day_states.filter((d) => d.mood === nivel).length);
    await expect(dice(page)).toContainText(`${DATOS.day_states.length} días con ánimo anotado`);
    for (const d of [DATOS.day_states[3]!, DATOS.day_states[150]!, DATOS.day_states.at(-1)!]) {
      await toca(page, d.local_date);
      await expect(dice(page)).toContainText(['Mal', 'Bajo', 'Normal', 'Bien', 'Muy bien'][d.mood - 1]!);
      await expect(dice(page)).toContainText(new RegExp(`${Number(d.local_date.slice(8))} de `));
    }
    await expect(page.getByText('Dormí ocho horas')).toBeVisible(); // lo bueno de ese día vuelve con él
    await boton(page, 'Día anterior').tap();
    await expect(dice(page)).toContainText('23 de diciembre');
    await boton(page, 'Día siguiente').tap();
    await boton(page, 'Día siguiente').tap();
    await expect(dice(page)).toContainText('Sin cierre');
    await expect(boton(page, 'Día siguiente')).toBeDisabled(); // mañana no ha llegado
  });
  test('cada hábito tiene su año, y los meses dicen lo mismo en texto', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await boton(page, 'Cumplimiento').tap();
    const conAlgo = new Set(DATOS.item_logs.map((m) => m.local_date)).size;
    await expect(dice(page)).toContainText(`${conAlgo} días con algo hecho`);
    await page.getByLabel('Qué hábito').selectOption('Dibujar');
    const marcas = DATOS.item_logs.filter((m) => m.item_id === 'dibujar');
    await expect(page.locator('.year-grid rect[data-level="5"]')).toHaveCount(marcas.length);
    await toca(page, '2026-12-20'); // domingo
    await expect(dice(page)).toContainText('No tocaba');
    await boton(page, 'Leerlo por meses').tap();
    const noviembre = marcas.filter((m) => m.local_date.startsWith('2026-11')).length;
    await expect(boton(page, new RegExp(`^Noviembre ${noviembre} de \\d+ días`))).toBeVisible();
    await boton(page, /^Noviembre/).tap();
    await expect(page.locator('.days-text dd', { hasText: /^Hecho$/ })).toHaveCount(noviembre);
    await expect(page.locator('.days-text > div')).toHaveCount(30);
    await boton(page, 'Ánimo').tap();
    const animo = DATOS.day_states.filter((d) => d.local_date.startsWith('2026-11')).map((d) => d.mood);
    await expect(boton(page, new RegExp(`^Noviembre ${animo.length} días, ${['mal', 'bajo', 'normal', 'bien', 'muy bien'][Math.round(promedio(animo)) - 1]}`))).toBeVisible();
  });
  test('un toque de lado recorre los días y hacia abajo mueve la página', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    expect(await page.locator('.year-grid svg').evaluate((e) => getComputedStyle(e).touchAction)).toBe('pan-y');
    const caja = (await page.locator('.year-grid svg').boundingBox())!;
    const y = caja.y + (10.5 / 12) * caja.height; // noviembre
    await page.mouse.move(caja.x + 5, y);
    await page.mouse.down();
    await page.mouse.move(caja.x + (14.4 / 31) * caja.width, y, { steps: 6 });
    await expect(dice(page)).toContainText('15 de noviembre');
    await page.mouse.up();
  });
  test('con más de un año, se puede volver al anterior', async ({ page }) => {
    const largo = historial('2025-10-10');
    await enProgreso(page, 'Completa', largo);
    await boton(page, 'Año anterior').tap();
    await expect(titulo(page, '2025')).toBeVisible();
    await expect(dice(page)).toContainText(`${largo.day_states.filter((d) => d.local_date < '2026-01-01').length} días con ánimo anotado`);
    await expect(boton(page, 'Año anterior')).toBeDisabled();
    await boton(page, 'Día anterior').tap();
    await expect(dice(page)).toContainText('31 de diciembre');
  });
});

test.describe('qué va con tus días buenos', () => {
  test('cuenta la relación que sí existe, con números que se pueden comprobar', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    const hechas = new Set(DATOS.item_logs.filter((m) => m.item_id === 'caminar').map((m) => m.local_date));
    const cierres = DATOS.day_states.filter((d) => hechas.has(d.local_date) || !d.rested);
    const con = cierres.filter((d) => hechas.has(d.local_date)).map((d) => d.mood);
    const sin = cierres.filter((d) => !hechas.has(d.local_date)).map((d) => d.mood);
    const tarjeta = page.locator('.finding');
    await expect(tarjeta).toHaveCount(1);
    await expect(tarjeta.getByRole('heading')).toHaveText('Caminar');
    await expect(tarjeta).toContainText(`+${coma(promedio(con) - promedio(sin))} de ánimo`);
    await expect(tarjeta).toContainText(`${coma(promedio(con))} con el hábito, ${coma(promedio(sin))} sin él`);
    await expect(tarjeta).toContainText(`${con.length} días con y ${sin.length} sin.`);
    await expect(page.getByText('Van juntos; no prueba que uno cause el otro.')).toBeVisible();
    await expect(page.getByText(/^Sin relación clara con tu ánimo:/)).toBeVisible();
  });
  test('con tres semanas todavía calla y dice cuánto falta', async ({ page }) => {
    await enProgreso(page, 'Completa', historial('2026-12-04'));
    await expect(page.locator('.finding')).toHaveCount(0);
    await expect(page.getByText(/Hacen falta 14 de cada lado/)).toBeVisible();
    await expect(page.getByRole('list', { name: 'Reuniendo días' }).getByText(/^Con él, \d+ de 14\. Sin él, \d+ de 14\.$/)).toHaveCount(3);
    await boton(page, 'Ver 1 más').tap();
    await expect(page.getByRole('list', { name: 'Reuniendo días' }).getByRole('listitem')).toHaveCount(4);
  });
  test('sin el cierre del día no hay ánimo que comparar: se puede encender ahí mismo', async ({ page }) => {
    await enProgreso(page);
    await irA(page, /^Elegir uno por uno/);
    await page.getByRole('checkbox', { name: 'Cierre del día' }).tap();
    await irAProgreso(page);
    await boton(page, 'Encender el cierre del día').tap();
    await expect(boton(page, 'Encender el cierre del día')).toHaveCount(0);
    await expect(page.getByRole('list', { name: 'Reuniendo días' })).toBeVisible();
  });
});

test.describe('tu ritmo por día', () => {
  test('nombra el día más fuerte desde la cuarta semana', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    await expect(page.getByText(/^Tu día más fuerte es el martes\./)).toBeVisible();
    await expect(page.locator('.rhythm > li')).toHaveCount(7);
    await expect(page.locator('.rhythm > li[data-best]')).toHaveText(/^Martes\s*9\d\s%$/);
  });
  test('antes solo muestra las barras y dice cuánto falta', async ({ page }) => {
    await enProgreso(page, 'Completa', historial('2026-12-04')); // hace 21 días
    await expect(page.getByText('Faltan 7 días para poder nombrar tu día más fuerte.')).toBeVisible();
    await expect(page.locator('.rhythm > li[data-best]')).toHaveCount(0);
  });
});

test.describe('en quién te estás convirtiendo', () => {
  const votos = (page: Page) => page.locator('.votes .row');
  test('la persona la escribe o parte de una idea, y sus votos ya hechos cuentan', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    const de = (id: string) => DATOS.item_logs.filter((m) => m.item_id === id).length;
    await expect(boton(page, new RegExp(`^Alguien que lee .*${de('leer')} votos$`))).toBeVisible();
    await boton(page, 'Agregar otra').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Escríbelo en pocas palabras.')).toBeVisible();
    await expect(page.getByText('Elige al menos un hábito.')).toBeVisible();
    await boton(page, 'Alguien que aprende un poco cada día').tap();
    await expect(page.getByLabel('¿Quién quieres ser?')).toHaveValue('alguien que aprende un poco cada día');
    await page.getByLabel('¿Quién quieres ser?').fill('que crea algo cada día.');
    await page.getByRole('dialog').getByRole('checkbox', { name: 'Dibujar' }).tap();
    await page.getByRole('dialog').getByRole('checkbox', { name: 'Ordenar el escritorio' }).tap();
    await boton(page, 'Guardar').tap();
    await expect(boton(page, new RegExp(`^Alguien que crea algo cada día .*${de('dibujar') + de('ordenar')} votos$`))).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(votos(page)).toHaveCount(3); // dos y «Agregar otra»
  });
  test('quitar un hábito no quita sus votos; quitar la identidad se deshace', async ({ page }) => {
    await enProgreso(page, 'Completa', DATOS);
    const leer = DATOS.item_logs.filter((m) => m.item_id === 'leer').length;
    await irA(page, /^Hábitos y sistemas/);
    await boton(page, /^Leer 15 minutos/).tap();
    await boton(page, 'Quitar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
    await irAProgreso(page);
    await expect(boton(page, new RegExp(`^Alguien que lee Ya no tiene hábitos, y sus votos siguen aquí ${leer} votos$`))).toBeVisible();
    await boton(page, /^Alguien que lee/).tap();
    await page.getByRole('dialog').getByRole('button', { name: 'Quitar', exact: true }).tap();
    await expect(boton(page, /^Alguien que lee/)).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Alguien que lee/)).toBeVisible();
    expect((await guardado<{ id: string; identity: string | null }>(page, 'items')).find((i) => i.id === 'leer')?.identity).toBe('alguien que lee');
  });
});

test('sin internet y al volver a abrir, todo sigue ahí', async ({ page }) => {
  await enProgreso(page, 'Completa', DATOS);
  await sinRed(page);
  await page.reload();
  await irAProgreso(page);
  await expect(page.locator('.finding')).toHaveCount(1);
  await boton(page, /^Tu semana en un minuto/).tap();
  await boton(page, 'Siguiente').tap();
  await expect(page.locator('.story [role=status]')).toHaveText(/^2 de 7/);
});

test.describe('se puede usar', () => {
  /** Pasa por cada pantalla y la revisa. */
  async function recorre(page: Page, revisa: (donde: string) => Promise<void>) {
    await enProgreso(page);
    await revisa('primer día');
    await llenar(page, historial('2025-10-10'));
    await irAProgreso(page);
    await boton(page, 'Día anterior').tap();
    await boton(page, 'Día anterior').tap();
    await revisa('progreso lleno');
    await boton(page, 'Cumplimiento').tap();
    await boton(page, 'Leerlo por meses').tap();
    await boton(page, /^Noviembre/).tap();
    await revisa('un mes en texto');
    await boton(page, /^Tu semana en un minuto/).tap();
    await expect(page.locator('.pushed')).toBeVisible();
    await revisa('semana');
    for (let n = 2; n <= 7; n++) {
      await boton(page, 'Siguiente').tap();
      await page.waitForTimeout(450);
      await revisa(`lámina ${n}`);
    }
    await boton(page, 'Listo').tap();
    await boton(page, /^Alguien que lee/).tap();
    await revisa('editar identidad');
    await boton(page, 'Cerrar').tap();
    await boton(page, 'Agregar otra').tap();
    await revisa('identidad nueva');
    await boton(page, 'Cerrar').tap();
    await llenar(page, historial('2026-12-10'));
    await irAProgreso(page);
    await revisa('dos semanas');
  }
  for (const [nombre, palette, tone] of [['de día', 'morning', 'light'], ['oscuro', 'forest', 'dark']] as const) {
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
  test('el año completo cabe en 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await enProgreso(page, 'Completa', DATOS);
    const caja = (await page.locator('.year-grid svg').boundingBox())!;
    expect(caja.x + caja.width).toBeLessThanOrEqual(320 - 20);
    expect(caja.width / 31).toBeGreaterThan(7);
    await sinCortes(page, 'progreso');
  });
});
