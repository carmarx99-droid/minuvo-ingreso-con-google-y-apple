import { agregar, boton, escribeLaMia, irA, irACrecer, irAEnfoque, irAHoy, irAProgreso, quieta } from '../../../e2e/ayuda.ts';
import { abre, arriba, clip, conDatos, foto, telefono } from './motor.ts';
const completa = async (p: Awaited<ReturnType<typeof telefono>>) => { await irA(p, 'Completa'); await p.waitForTimeout(400); await p.goto('./'); await p.waitForTimeout(500); };
const cual = process.argv[2], br = await abre();
const si = (n: string) => !cual || cual === n;
type P = Awaited<ReturnType<typeof telefono>>;
/** Una pantalla que no abre no detiene a las demás. */
const intenta = async (p: P, n: string, f: () => Promise<unknown>, y = 0) => { try { await f(); await quieta(p); await arriba(p, y); await foto(p, n, 500); } catch (e) { console.log('no se pudo', n, (e as Error).message.split('\n').slice(0, 3).join(' ')); } };
const nav = (p: P, n: string | RegExp) => p.getByRole('navigation').getByRole('button', { name: n }).tap();
if (si('pila')) {
  const p = await telefono(br);
  await escribeLaMia(p, 'Enviar la propuesta');
  for (const x of ['Llamar al banco', 'Comprar mercado', 'Ordenar el escritorio', 'Responder correos']) await agregar(p, x);
  await quieta(p);
  await p.getByRole('banner').getByRole('button', { name: 'Agregar' }).waitFor();
  await p.evaluate(() => new Promise<void>((ok) => { const a = indexedDB.open('app'); a.onsuccess = () => { const t = a.result.transaction(['items', 'meta'], 'readwrite'); const q = t.objectStore('items').getAll(); q.onsuccess = () => { const i = (q.result as { id: string; title: string }[]).find((x) => x.title === 'Enviar la propuesta')!; t.objectStore('meta').put({ key: 'anchors', value: [i.id] }); }; t.oncomplete = () => { a.result.close(); ok(); }; }; }));
  await p.reload(); await p.waitForTimeout(800);
  const b = p.getByRole('slider', { name: '¿Cómo andas de energía?' });
  await b.fill('95'); await b.press('Enter'); await p.waitForTimeout(5500);
  await b.evaluate((e) => { const y = e.getBoundingClientRect().y + scrollY; scrollTo(0, y - 175); }); await p.waitForTimeout(500);
  await clip(p, 'pila', async ({ ya, toca }) => {
    await ya(500);
    for (let v = 95; v >= 6; v -= 1) { await b.fill(String(v)); await ya(28); }
    await ya(300); await b.press('Enter'); await ya(900); await toca(boton(p, 'Confirmar'), 1300);
  });
  await p.context().close();
}
if (si('minimo')) {
  const p = await telefono(br);
  await escribeLaMia(p, 'Salir a caminar'); await agregar(p, 'Leer un capítulo'); await quieta(p); await p.waitForTimeout(5500); await arriba(p); await foto(p, 'minimo');
  await clip(p, 'minimo', async ({ ya, toca }) => { await ya(450); await toca(p.getByRole('main').getByRole('button', { name: /2 min/ }).first(), 1100); await toca(p.getByRole('main').getByRole('button', { name: 'Hecho' }).first(), 2200); });
  await p.context().close();
  const q = await telefono(br); await escribeLaMia(q, 'Salir a caminar'); await quieta(q); await q.waitForTimeout(5500); await arriba(q);
  await clip(q, 'descanso', async ({ ya, toca }) => { await ya(400); await toca(boton(q, 'Hoy descanso').first(), 1800); });
  await q.context().close();
}
if (si('mas')) {
  const p = await telefono(br); await conDatos(p); await completa(p);
  for (const [n, f] of [['brote', /^Brote/], ['calendario', /^Calendario/], ['metas', /^Metas/], ['revision', /^Revisión semanal/], ['conectores', /^Conectores/], ['sistemas', /^Áreas y sistemas/], ['apariencia', /^Apariencia/]] as const) { await intenta(p, n, () => irA(p, f)); await p.goto('./'); await p.waitForTimeout(500); }
  await p.context().close();
  const f = await telefono(br, { plus: false }); await conDatos(f); await intenta(f, 'plus', () => irA(f, /^Plus/)); await f.context().close();
}
if (si('otras')) {
  const p = await telefono(br); await conDatos(p); await completa(p); await irAEnfoque(p);
  console.log('enfoque:', (await p.getByRole('main').getByRole('button').allTextContents()).join('|').slice(0, 500));
  await intenta(p, 'respira', () => boton(p, /^Respira/).first().tap()); await p.goto('./'); await p.waitForTimeout(400); await irAEnfoque(p);
  await intenta(p, 'rutinas', () => boton(p, /^Rutinas/).first().tap()); await p.goto('./'); await p.waitForTimeout(400); await irAEnfoque(p);
  await intenta(p, 'invernadero', () => boton(p, /invernadero/i).first().tap()); await p.goto('./'); await p.waitForTimeout(400); await irAEnfoque(p);
  await intenta(p, 'bocabajo', () => boton(p, /Boca abajo/).first().tap()); await p.goto('./'); await p.waitForTimeout(400);
  await irAProgreso(p); await intenta(p, 'semana', () => boton(p, /^Tu semana en un minuto/).tap()); await p.goto('./'); await p.waitForTimeout(400); await irAProgreso(p);
  await p.screenshot({ path: '.cache/progreso-todo.png', fullPage: true });
  await p.context().close();
}
if (si('crecer')) {
  const p = await telefono(br); await conDatos(p); await completa(p); await irACrecer(p);
  console.log('crecer:', (await p.getByRole('main').getByRole('button').allTextContents()).join('|').slice(0, 700));
  await intenta(p, 'repaso', () => boton(p, /^Repaso/).first().tap()); await p.goto('./'); await p.waitForTimeout(400); await irACrecer(p);
  await intenta(p, 'postales', () => boton(p, /[Pp]ostal/).first().tap()); await p.goto('./'); await p.waitForTimeout(400); await irACrecer(p);
  await intenta(p, 'resumen', () => boton(p, /qué planta eres/).first().tap());
  await p.context().close();
  const q = await telefono(br, { hora: '2026-12-25T21:00:00-05:00' }); await conDatos(q); await intenta(q, 'cierre', () => boton(q, /^Cierre del día/).tap()); await q.context().close();
}
void nav; void irAHoy; await br.close();
