import { expect, test, type Page } from '@playwright/test';
import { ambiente, agregar, boton, guardado, irA, irAHoy, irAProgreso, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';
import { historial, llenar } from './progreso-datos.ts';

test.beforeEach(({ context }) => reloj(context)); // viernes 25 de diciembre de 2026, a las 10

const DATOS = historial('2026-10-20');
const main = (page: Page) => page.getByRole('main');
const titulo = (page: Page, name: string | RegExp) => page.getByRole('heading', { name, exact: typeof name === 'string' });
const dia = (n: number, hora = '10:00') => `2026-12-${n}T${hora}:00-05:00`;
const vivas = async <T extends { deleted_at: string | null }>(page: Page, tabla: string) => (await guardado<T>(page, tabla)).filter((x) => x.deleted_at === null);

async function completa(page: Page, datos?: Record<string, object[]>) {
  await primeraAccion(page);
  await irA(page, 'Completa');
  await expect(page.getByText('Ahora está en Completa')).toBeVisible();
  if (datos) await llenar(page, datos);
}
const casilla = (page: Page, texto: RegExp) => page.getByRole('group', { name: 'Días del mes' }).getByRole('button', { name: texto });
async function nuevaFecha(page: Page, nombre: string, extra?: (hoja: ReturnType<Page['getByRole']>) => Promise<void>) {
  await boton(page, 'Agregar a este día').tap();
  const hoja = page.getByRole('dialog');
  await hoja.getByLabel('Nombre').fill(nombre);
  await extra?.(hoja);
  await boton(page, 'Guardar').tap();
  await expect(hoja).toBeHidden();
}

test.describe('niveles', () => {
  test('solo en Completa, o encendidos uno por uno', async ({ page }) => {
    await primeraAccion(page);
    await boton(page, 'Más').tap();
    const filas = ['Calendario', 'Metas', 'Revisión semanal'];
    for (const f of filas) await expect(page.getByText(f, { exact: true })).toHaveCount(0);
    await boton(page, 'Completa').tap();
    for (const f of filas) await expect(page.getByText(f, { exact: true })).toBeVisible();
    await expect(boton(page, /^Elegir uno por uno 23 de 23/)).toBeVisible();
    await boton(page, 'Mínima').tap();
    for (const f of filas) await expect(page.getByText(f, { exact: true })).toHaveCount(0);
    await boton(page, /^Elegir uno por uno/).tap();
    await page.getByRole('checkbox', { name: 'Metas' }).tap();
    await page.goBack();
    await expect(boton(page, /^Metas/)).toBeVisible();
    await expect(page.getByText('Calendario', { exact: true })).toHaveCount(0);
  });
  test('Hoy sigue igual con los tres encendidos', async ({ page }) => {
    await primeraAccion(page);
    await agregar(page, 'Leer 15 minutos');
    const antes = await page.locator('body').innerText();
    await irA(page, /^Elegir uno por uno/);
    for (const m of ['Calendario', 'Metas', 'Revisión semanal']) await page.getByRole('checkbox', { name: m }).tap();
    await irAHoy(page);
    await expect(main(page)).toBeVisible();
    expect(await page.locator('body').innerText()).toBe(antes);
  });
  test('una fecha de hoy agrega una sola línea, y la acción se ve sin deslizar', async ({ page }) => {
    await completa(page, { ...DATOS, item_logs: DATOS.item_logs.filter((l) => l.local_date < '2026-12-25') });
    await irA(page, /^Calendario/);
    await nuevaFecha(page, 'Presentación del proyecto final', (h) => h.getByLabel('Hora (opcional)').fill('15:00'));
    await irAHoy(page);
    await expect(page.getByRole('banner').getByText('Presentación del proyecto final, 15:00')).toBeVisible();
    for (const b of ['Hecho', 'Iniciar 2 min', /^Elegir la misión/]) {
      const caja = (await boton(page, b).boundingBox())!;
      expect(caja.y + caja.height).toBeLessThan(932 - 83);
    }
    await pasaA(page, dia(26));
    await expect(page.getByText(/Presentación del proyecto/)).toHaveCount(0);
  });
});

const tarea = (title: string, due_on: string | null) => ({
  id: title, user_id: 'u', created_at: '2026-12-20T12:00:00.000Z', updated_at: '2026-12-20T12:00:00.000Z', deleted_at: null, rev: 0, kind: 'task', title, micro_action: 'Da el primer paso',
  system_id: null, micro_seconds: 120, energy_level: 'medium', target_value: null, unit: null, paused_at: null, identity: null, weekdays: null, due_on, position: 9,
});
test.describe('la semana', () => {
  test('una tarea pasa de un día a otro en un toque, y se deshace', async ({ page }) => {
    await completa(page, { items: [tarea('Enviar la propuesta', '2026-12-25'), tarea('Comprar los regalos', '2026-12-22'), tarea('Suelta', null)] });
    await irA(page, /^Calendario/);
    await boton(page, 'Semana').tap();
    await expect(page.getByRole('heading', { name: 'Del 21 al 27 de diciembre' })).toBeVisible();
    const dia = (n: string) => page.locator('.week-day').filter({ has: page.getByRole('heading', { name: n }) });
    await expect(dia('viernes 25').getByRole('listitem')).toHaveCount(2); // lo que quedó de antes se ve hoy, una vez
    await expect(dia('martes 22').getByRole('listitem')).toHaveCount(0);
    await boton(page, 'Pasar a mañana: Enviar la propuesta').tap();
    await expect(dia('sábado 26')).toContainText('Enviar la propuesta');
    await expect(page.getByRole('status').getByText('Quedó para mañana')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(dia('viernes 25')).toContainText('Enviar la propuesta');
    await boton(page, 'Suelta').tap();
    await boton(page, 'domingo 27').tap();
    await expect(dia('domingo 27')).toContainText('Suelta');
    await sinFallas(page, 'semana');
    await boton(page, 'Comprar los regalos De otro día').tap();
    await boton(page, 'En una semana').tap();
    await boton(page, 'Semana siguiente').tap();
    await expect(dia('viernes 1')).toContainText('Comprar los regalos');
    await boton(page, 'Ir a esta semana').tap();
    await expect(page.getByRole('heading', { name: 'Del 21 al 27 de diciembre' })).toBeVisible();
    await irAHoy(page);
    await expect(page.getByText('Del 21 al 27')).toHaveCount(0); // Hoy sigue igual de limpio
  });
});

test.describe('calendario', () => {
  test('una fecha aparece en su día, en las próximas y en la fila de Más; se edita y se quita', async ({ page }) => {
    await completa(page);
    await irA(page, /^Calendario/);
    await expect(titulo(page, /^diciembre de 2026$/i)).toBeVisible();
    await expect(casilla(page, /^viernes 25, hoy/)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText(/ponlo aquí y verás cuánto falta/)).toBeVisible();
    await casilla(page, /^martes 29/).tap();
    await boton(page, 'Agregar a este día').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Escribe un nombre.')).toBeVisible();
    await expect(page.getByLabel('Día', { exact: true })).toHaveValue('2026-12-29');
    await page.getByLabel('Nombre').fill('Entrevista');
    await page.getByLabel('Hora (opcional)').fill('09:30');
    await boton(page, 'Guardar').tap();
    await expect(casilla(page, /^martes 29, 1 fecha/)).toBeVisible();
    await expect(page.getByRole('region', { name: 'martes, 29 de diciembre' }).getByRole('button', { name: /^Entrevista 09:30/ })).toBeVisible();
    await expect(boton(page, /^Entrevista 29 de diciembre En 4 días/)).toBeVisible();
    await page.goBack();
    await expect(boton(page, /^Calendario Entrevista, en 4 días/)).toBeVisible();
    await boton(page, /^Calendario/).tap();
    await boton(page, /^Entrevista/).tap();
    await page.getByLabel('Día', { exact: true }).fill('2027-01-08');
    await boton(page, 'Guardar').tap();
    await expect(boton(page, /^Entrevista 8 de enero de 2027 En 14 días/)).toBeVisible();
    await boton(page, /^Entrevista/).tap();
    await boton(page, 'Quitar').tap();
    await expect(boton(page, /^Entrevista/)).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Entrevista/)).toBeVisible();
  });
  test('lo que se repite vuelve cada año; las flechas cambian de mes', async ({ page }) => {
    await completa(page);
    await irA(page, /^Calendario/);
    await boton(page, 'Mes siguiente').tap();
    await expect(titulo(page, /^enero de 2027$/i)).toBeVisible();
    await casilla(page, /^domingo 10/).tap();
    await nuevaFecha(page, 'Aniversario', (h) => h.getByRole('checkbox', { name: 'Se repite cada año' }).tap());
    for (let i = 0; i < 12; i++) await boton(page, 'Mes siguiente').tap();
    await expect(titulo(page, /^enero de 2028$/i)).toBeVisible();
    await expect(casilla(page, /^lunes 10, 1 fecha/)).toBeVisible();
    await boton(page, 'Ir a hoy').tap();
    await expect(casilla(page, /^viernes 25, hoy/)).toHaveAttribute('aria-pressed', 'true');
    await expect(boton(page, 'Ir a hoy')).toHaveCount(0);
  });
  test('una tarea con fecha llega sola a Hoy ese día, no antes', async ({ page }) => {
    await completa(page);
    await irA(page, /^Calendario/);
    await casilla(page, /^domingo 27/).tap();
    await nuevaFecha(page, 'Pagar la luz', (h) => h.getByRole('button', { name: 'Una tarea' }).tap());
    await expect(casilla(page, /^domingo 27, 1 tarea/)).toBeVisible();
    await irAHoy(page);
    await expect(main(page).getByText(/Pagar la luz/)).toHaveCount(0);
    await irA(page, /^Hábitos y sistemas/);
    await expect(boton(page, /^Pagar la luz Para el 27 de diciembre/)).toBeVisible();
    await pasaA(page, dia(27));
    await expect(main(page).locator('.focus').getByText(/Pagar la luz/)).toBeVisible(); // es la primera que se ofrece
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('checkbox', { name: 'Pagar la luz' })).toBeChecked();
  });
  test('una tarea para hoy no se esconde aunque el día ya cuente', async ({ page }) => {
    await completa(page);
    await irA(page, /^Calendario/);
    await nuevaFecha(page, 'Pagar la luz', (h) => h.getByRole('button', { name: 'Una tarea' }).tap());
    await irAHoy(page); // ya hizo una cosa, y sin esto diría «Listo por hoy»
    await expect(main(page).locator('.focus').getByText(/Pagar la luz/)).toBeVisible();
    await boton(page, 'Hecho').tap();
    await expect(titulo(page, 'Listo por hoy')).toBeVisible();
  });
  test('la fecha de una tarea también se pone y se quita al editarla', async ({ page }) => {
    await completa(page);
    await irAHoy(page);
    await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
    await page.getByLabel('¿Qué quieres hacer?').fill('Enviar la carta');
    await boton(page, 'Cambiar algo').tap(); // ya la entendió como tarea
    await page.getByLabel('Para cuándo (opcional)').fill('2026-12-30');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(main(page).getByText(/Enviar la carta/)).toHaveCount(0);
    await irA(page, /^Calendario/);
    await casilla(page, /^miércoles 30, 1 tarea/).tap();
    await boton(page, /^Enviar la carta/).tap();
    await boton(page, 'Más opciones').tap();
    await page.getByLabel('Para cuándo (opcional)').fill('');
    await boton(page, 'Guardar').tap();
    await expect(casilla(page, /^miércoles 30$/)).toBeVisible();
    await irAHoy(page);
    await boton(page, 'Seguir un poco').tap();
    await expect(main(page).getByText(/Enviar la carta/).first()).toBeVisible();
  });
  test('un día pasado se puede completar, y cuenta en Progreso', async ({ page }) => {
    await completa(page, DATOS);
    await irA(page, /^Calendario/);
    const falta = (d: string) => DATOS.items.filter((h) => h.weekdays.includes(new Date(`${d}T00:00:00Z`).getUTCDay()) && !DATOS.item_logs.some((l) => l.item_id === h.id && l.local_date === d));
    const [olvidado] = falta('2026-12-23');
    await casilla(page, /^miércoles 23/).tap();
    await expect(page.getByText('¿Olvidaste marcar algo? Tócalo y queda en su día.')).toBeVisible();
    await page.getByRole('checkbox', { name: olvidado!.title }).tap();
    await expect(page.getByRole('checkbox', { name: olvidado!.title })).toBeChecked();
    expect((await vivas<{ item_id: string; local_date: string; deleted_at: null }>(page, 'item_logs')).filter((l) => l.local_date === '2026-12-23' && l.item_id === olvidado!.id)).toHaveLength(1);
    await irAProgreso(page);
    await boton(page, /^Tu semana en un minuto/).tap();
    const antes = DATOS.item_logs.filter((l) => l.local_date >= '2026-12-21').length;
    await expect(page.locator('[data-slide=all]')).toContainText(`${antes + 1} cosas hechas`);
  });
  test('un día que no ha llegado no se puede marcar', async ({ page }) => {
    await completa(page, DATOS);
    await irA(page, /^Calendario/);
    await casilla(page, /^lunes 28/).tap();
    await expect(page.getByText('Tocan: Caminar, Leer 15 minutos, Dibujar, Ordenar el escritorio.')).toBeVisible();
    await expect(main(page).getByRole('checkbox')).toHaveCount(0);
  });
});

test.describe('metas', () => {
  test('parte de una idea, suma a mano y con un hábito, y la persona dice cuándo llegó', async ({ page }) => {
    await completa(page, DATOS);
    await irA(page, /^Metas/);
    await boton(page, 'Nueva meta').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Escribe tu meta.')).toBeVisible();
    await expect(page.getByText('Escribe un número mayor que cero.')).toBeVisible();
    await boton(page, 'Hacer ejercicio 50 veces').tap();
    await page.getByLabel('Número').fill('5');
    await page.getByLabel('Por qué te importa (opcional)').fill('Para subir las escaleras sin cansarme');
    await page.getByLabel('Suma con un hábito').selectOption('Dibujar');
    await page.getByLabel('Para cuándo (opcional)').fill('2027-01-22');
    await boton(page, 'Guardar').tap();
    const hoy = DATOS.item_logs.filter((l) => l.item_id === 'dibujar' && l.local_date === '2026-12-25').length;
    await expect(titulo(page, `${hoy} de 5 veces`)).toBeVisible();
    await expect(page.getByText(`Faltan 28 días. Con ${Math.ceil((5 - hoy) / 4)} por semana llegas a tiempo.`)).toBeVisible();
    await expect(page.getByText('Para subir las escaleras sin cansarme')).toBeVisible();
    await boton(page, 'Sumar').tap();
    await expect(titulo(page, `${hoy + 1} de 5 veces`)).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(titulo(page, `${hoy} de 5 veces`)).toBeVisible();
    await page.getByLabel('Cuánto').fill('2,5'.replace(',', '.'));
    await boton(page, 'Sumar').tap();
    await expect(titulo(page, `${String(hoy + 2.5).replace('.', ',')} de 5 veces`)).toBeVisible();
    await page.getByLabel('Cuánto').fill('10');
    await boton(page, 'Restar').tap();
    await expect(titulo(page, '0 de 5 veces')).toBeVisible(); // nunca queda en negativo
    await boton(page, 'Deshacer').tap();
    await boton(page, 'Sumar').tap();
    await expect(titulo(page, 'Llegaste')).toBeVisible();
    expect((await vivas<{ achieved_on: string | null; deleted_at: null }>(page, 'goals'))[0]?.achieved_on).toBeNull(); // no se marca sola
    await boton(page, 'La logré').tap();
    await expect(page.getByText('Lograda el 25 de diciembre')).toBeVisible();
    await page.goBack();
    await expect(titulo(page, 'Logradas')).toBeVisible();
    await boton(page, /^Hacer ejercicio 50 veces/).tap();
    await boton(page, 'Seguir con ella').tap();
    await expect(titulo(page, 'Llegaste')).toBeVisible();
  });
  test('contar desde siempre incluye lo ya hecho; editar no pierde el avance', async ({ page }) => {
    await completa(page, DATOS);
    await irA(page, /^Metas/);
    await boton(page, 'Nueva meta').tap();
    await page.getByLabel('¿A dónde quieres llegar?').fill('Leer cien veces');
    await page.getByLabel('Número').fill('100');
    await page.getByLabel('Suma con un hábito').selectOption('Leer 15 minutos');
    await boton(page, 'También lo ya hecho').tap();
    await boton(page, 'Guardar').tap();
    const veces = DATOS.item_logs.filter((l) => l.item_id === 'leer').length;
    await expect(titulo(page, `${veces} de 100`)).toBeVisible();
    await boton(page, 'Editar').tap();
    await expect(boton(page, 'También lo ya hecho')).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('¿A dónde quieres llegar?').fill('Leer ochenta veces');
    await page.getByLabel('Número').fill('80');
    await boton(page, 'Guardar').tap();
    await expect(titulo(page, `${veces} de 80`)).toBeVisible();
    await expect(titulo(page, 'Leer ochenta veces')).toBeVisible();
  });
  test('por pasos: agregar, marcar, corregir y quitar; borrar la meta se deshace', async ({ page }) => {
    await completa(page);
    await irA(page, /^Metas/);
    await expect(page.getByText(/A dónde quieres llegar, por qué te importa/)).toBeVisible();
    await boton(page, 'Nueva meta').tap();
    await boton(page, 'Terminar un proyecto').tap();
    await boton(page, 'Guardar').tap();
    await expect(titulo(page, 'Agrega un paso para ver tu avance.')).toBeVisible();
    for (const paso of ['Hacer el plan', 'Primer borador', 'Entregar']) {
      await page.getByLabel('Agregar un paso').fill(paso);
      await page.getByLabel('Agregar un paso').press('Enter');
      await expect(page.getByRole('checkbox', { name: paso })).toBeVisible();
    }
    await page.getByRole('checkbox', { name: 'Hacer el plan' }).tap();
    await expect(titulo(page, '1 de 3 pasos')).toBeVisible();
    await main(page).getByRole('button', { name: 'Primer borador' }).tap();
    await page.getByLabel('Nombre del paso').fill('Primer borrador');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('checkbox', { name: 'Primer borrador' })).toBeVisible();
    await main(page).getByRole('button', { name: 'Entregar' }).tap();
    await boton(page, 'Quitar').tap();
    await expect(titulo(page, '1 de 2 pasos')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(titulo(page, '1 de 3 pasos')).toBeVisible();
    await page.goBack();
    await expect(boton(page, /^Terminar un proyecto 1 de 3 pasos Sigue: primer borrador/)).toBeVisible();
    await boton(page, /^Terminar un proyecto/).tap();
    await boton(page, 'Editar').tap();
    await boton(page, 'Quitar').tap();
    await expect(boton(page, /^Terminar un proyecto/)).toHaveCount(0);
    await expect(titulo(page, 'Metas')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Terminar un proyecto/)).toBeVisible();
  });
});

test.describe('revisión semanal', () => {
  const punto = (page: Page) => page.getByRole('navigation').getByRole('button', { name: /^Más/ }).locator('.tab-badge');
  const responde = async (page: Page, texto: string) => { await page.getByRole('textbox').fill(texto); };

  test('los números ya vienen puestos, una pregunta a la vez, y la promesa vuelve a la semana siguiente', async ({ page }) => {
    await completa(page, DATOS);
    await expect(punto(page)).toHaveCount(0);
    await pasaA(page, dia(27)); // domingo
    await expect(punto(page)).toHaveCount(1);
    await irA(page, /^Revisión semanal Lista/);
    await expect(titulo(page, 'Del 21 al 27 de diciembre')).toBeVisible();
    const marcas = DATOS.item_logs.filter((l) => l.local_date >= '2026-12-21');
    await expect(page.getByText(`${marcas.length} en ${new Set(marcas.map((l) => l.local_date)).size} días`)).toBeVisible();
    await expect(page.getByText('3 h', { exact: true })).toBeVisible();
    await boton(page, 'Empezar').tap();
    await expect(page.getByText('Pregunta 1 de 4')).toBeVisible();
    await expect(page.getByText('Almuerzo con mi hermana')).toBeVisible(); // lo bueno de la semana, como ayuda
    await expect(page.getByRole('textbox')).toHaveCount(1);
    await responde(page, 'Terminé el capítulo');
    await page.waitForTimeout(200);
    await page.reload(); // se cerró a la mitad
    await irA(page, /^Revisión semanal/);
    await boton(page, 'Seguir').tap();
    await expect(page.getByText('Pregunta 2 de 4')).toBeVisible();
    await boton(page, 'Anterior').tap();
    await expect(page.getByRole('textbox')).toHaveValue('Terminé el capítulo');
    for (let i = 0; i < 3; i++) await boton(page, 'Siguiente').tap();
    await responde(page, 'Dejar el teléfono fuera del cuarto');
    await boton(page, 'Terminar').tap();
    await expect(page.getByText('Revisión guardada')).toBeVisible();
    await expect(page.getByText('Dejar el teléfono fuera del cuarto')).toBeVisible();
    await expect(page.getByText('¿Qué aprendiste de ti?')).toHaveCount(0); // sin respuesta, no se muestra
    await expect(punto(page)).toHaveCount(0);
    await page.goBack();
    await expect(boton(page, /^Revisión semanal Domingo/)).toBeVisible();

    await pasaA(page, '2027-01-03T10:00:00-05:00');
    await irA(page, /^Revisión semanal/);
    await expect(titulo(page, 'Del 28 de diciembre al 3 de enero')).toBeVisible();
    await expect(titulo(page, 'Lo que te propusiste')).toBeVisible();
    await expect(page.getByText('Dejar el teléfono fuera del cuarto')).toBeVisible();
    await boton(page, /^Del 21 al 27 de diciembre/).tap();
    await expect(page.getByText('Terminé el capítulo')).toBeVisible();
  });
  test('el día y las preguntas son de cada quien', async ({ page }) => {
    await completa(page, DATOS);
    await irA(page, /^Revisión semanal/);
    await expect(titulo(page, 'Del 14 al 20 de diciembre')).toBeVisible(); // la de esta semana es el domingo
    await boton(page, 'Cambiar día y preguntas').tap();
    await page.getByLabel('Qué día la haces').selectOption('Viernes');
    await boton(page, 'Quitar la pregunta 3').tap();
    await boton(page, 'Quitar la pregunta 2').tap();
    await page.getByLabel('Pregunta 1', { exact: true }).fill('¿Qué disfruté?');
    await boton(page, 'Agregar pregunta').tap();
    await page.getByLabel('Pregunta 3', { exact: true }).fill('¿A quién quiero ver?');
    await boton(page, 'Subir la pregunta 3').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.goBack();
    await boton(page, /^Revisión semanal/).tap();
    await expect(titulo(page, 'Del 21 al 27 de diciembre')).toBeVisible(); // hoy es viernes
    await expect(punto(page)).toHaveCount(1);
    await boton(page, 'Empezar').tap();
    await expect(page.getByLabel('¿Qué disfruté?')).toBeVisible();
    await boton(page, 'Siguiente').tap();
    await expect(page.getByLabel('¿A quién quiero ver?')).toBeVisible();
    await boton(page, 'Siguiente').tap();
    await boton(page, 'Terminar').tap();
    await expect(page.getByText('Escribe al menos una respuesta, aunque sea corta.')).toBeVisible();
    await responde(page, 'Descansar');
    await boton(page, 'Terminar').tap();
    await expect(page.getByText('Descansar')).toBeVisible();
    await boton(page, 'Cambiar día y preguntas').tap();
    await boton(page, 'Volver a las de siempre').tap();
    await boton(page, 'Guardar').tap();
    expect((await guardado<{ review_questions: unknown; review_day: number }>(page, 'profiles'))[0]).toMatchObject({ review_questions: null, review_day: 5 });
  });
});

test('sin internet todo se guarda y sigue ahí al volver a abrir', async ({ page }) => {
  await completa(page);
  await sinRed(page);
  await page.reload();
  await irA(page, /^Calendario/);
  await nuevaFecha(page, 'Viaje');
  await page.goBack();
  await boton(page, /^Metas/).tap();
  await boton(page, 'Nueva meta').tap();
  await boton(page, 'Leer 12 libros').tap();
  await boton(page, 'Guardar').tap();
  await boton(page, 'Sumar').tap();
  await expect(titulo(page, '1 de 12 libros')).toBeVisible();
  await page.waitForTimeout(200);
  await page.reload();
  await expect(page.getByRole('banner').getByText('Viaje')).toBeVisible();
  await irA(page, /^Metas/);
  await expect(boton(page, /^Leer 12 libros 1 de 12 libros/)).toBeVisible();
});

test.describe('se puede usar', () => {
  /** Pasa por cada pantalla y la revisa. */
  async function recorre(page: Page, revisa: (donde: string) => Promise<void>) {
    await completa(page, DATOS);
    await irA(page, /^Metas/);
    await revisa('metas vacías');
    await boton(page, 'Nueva meta').tap();
    await revisa('meta nueva');
    await boton(page, 'Leer 12 libros').tap();
    await page.getByLabel('Suma con un hábito').selectOption('Ordenar el escritorio');
    await page.getByLabel('Por qué te importa (opcional)').fill('Porque cada libro me deja una conversación nueva con alguien que quiero');
    await page.getByLabel('Para cuándo (opcional)').fill('2027-06-30');
    await revisa('meta con hábito');
    await boton(page, 'Guardar').tap();
    await expect(titulo(page, /de 12 libros$/)).toBeVisible();
    await page.getByLabel('Agregar un paso').fill('Elegir los tres primeros');
    await boton(page, 'Agregar').tap();
    await main(page).getByRole('button', { name: 'Elegir los tres primeros' }).tap();
    await revisa('una meta');
    await page.getByLabel('Cuánto').fill('12');
    await boton(page, 'Sumar').tap();
    await revisa('meta cumplida');
    await page.goBack();
    await expect(titulo(page, 'Metas')).toBeVisible();
    await revisa('lista de metas');
    await page.goBack();
    await boton(page, /^Calendario/).tap();
    await boton(page, 'Agregar a este día').tap();
    await revisa('fecha nueva');
    await page.getByLabel('Nombre').fill('Presentación del proyecto final');
    await page.getByLabel('Hora (opcional)').fill('15:00');
    await boton(page, 'Guardar').tap();
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.evaluate(() => scrollTo(0, 0)); // al guardar queda corrida, y el título tapa medio día
    await revisa('calendario');
    await irAHoy(page);
    await revisa('hoy con una fecha');
    await pasaA(page, dia(27));
    await irA(page, /^Revisión semanal/);
    await revisa('revisión');
    await boton(page, 'Empezar').tap();
    await revisa('primera pregunta');
    await page.getByRole('textbox').fill('Dormí mejor');
    for (let i = 0; i < 3; i++) await boton(page, 'Siguiente').tap();
    await revisa('última pregunta');
    await boton(page, 'Terminar').tap();
    await expect(boton(page, 'Cambiar respuestas')).toBeVisible();
    await revisa('revisión hecha');
    await boton(page, 'Cambiar día y preguntas').tap();
    await revisa('preguntas');
    await boton(page, 'Cerrar').tap();
    await page.goBack();
    await revisa('más');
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
  test('en 320 px cada día del calendario sigue midiendo 44', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await completa(page);
    await irA(page, /^Calendario/);
    await sinFallas(page, 'calendario angosto');
    await sinCortes(page, 'calendario angosto');
  });
});
