import { agregar, boton, escribeLaMia, irACrecer, irAEnfoque, irAHoy, irAProgreso, primeraAccion, quieta } from '../../../e2e/ayuda.ts';
import { abre, arriba, clip, conDatos, foto, telefono } from './motor.ts';
const cual = process.argv[2], br = await abre();
const si = (n: string) => !cual || cual === n;
const centro = (l: import('@playwright/test').Locator) => l.evaluate((e) => { e.scrollIntoView({ block: 'center' }); });
if (si('hoy')) for (const [n, h] of [['manana', '08'], ['tarde', '16'], ['noche', '21']] as const) {
  const p = await telefono(br, { hora: `2026-12-25T${h}:30:00-05:00`, colorScheme: n === 'noche' ? 'dark' : 'light' });
  await conDatos(p); await arriba(p); await foto(p, `hoy-${n}`, 1500); await p.context().close();
}
if (si('pila')) {
  const p = await telefono(br);
  await escribeLaMia(p, 'Enviar la propuesta');
  for (const x of ['Llamar al banco', 'Comprar mercado', 'Ordenar el escritorio', 'Responder correos']) await agregar(p, x);
  await quieta(p); await p.waitForTimeout(5500);
  const b = p.getByRole('slider', { name: '¿Cómo andas de energía?' });
  await b.fill('95'); await b.press('Enter'); await p.waitForTimeout(5500);
  await centro(b); await p.evaluate(() => { scrollBy(0, 150); }); await p.waitForTimeout(500);
  await clip(p, 'pila', async ({ ya, toca }) => {
    await ya(500);
    for (let v = 95; v >= 6; v -= 1) { await b.fill(String(v)); await ya(28); }
    await ya(300); await b.press('Enter'); await ya(1100);
    await toca(boton(p, 'Confirmar'), 1300);
  });
  await p.context().close();
}
if (si('minimo')) {
  const p = await telefono(br); await conDatos(p); await arriba(p);
  await clip(p, 'minimo', async ({ ya, toca }) => { await ya(500); await toca(boton(p, 'Solo 2 min').first(), 1100); const h = boton(p, 'Hecho').first(); if (await h.isVisible()) await toca(h, 1900); await ya(500); });
  await p.screenshot({ path: '.cache/minimo-fin.png' });
  await p.context().close();
}
if (si('enfoque')) {
  const p = await telefono(br); await conDatos(p); await irAEnfoque(p); await arriba(p); await foto(p, 'enfoque');
  await clip(p, 'enfoque', async ({ ya, toca }) => {
    await ya(250);
    for (const m of [2, 10, 15, 25, 50, 90]) { const l = boton(p, new RegExp(`^${m}( min.*)?$`)).first(); if (await l.isVisible()) await toca(l, 230); }
    await toca(boton(p, 'Lluvia'), 550); await toca(boton(p, 'Olas'), 550); await toca(boton(p, 'Río'), 600);
  });
  await p.context().close();
}
if (si('progreso')) {
  const p = await telefono(br); await conDatos(p); await irAProgreso(p); await arriba(p);
  await clip(p, 'progreso', async ({ ya, toca }) => { await ya(700); const c = boton(p, 'Cumplimiento').first(); if (await c.isVisible()) await toca(c, 1300); await ya(300); });
  await p.evaluate(() => { scrollTo(0, 0); }); await foto(p, 'progreso'); await p.context().close();
}
if (si('crecer')) {
  const p = await telefono(br); await primeraAccion(p); await conDatos(p); await irACrecer(p);
  for (const [meta, dias, pasos] of [['Menos celular', '7', 7], ['Mi primera canción', '7', 7], ['Correr 5 km', '14', 5], ['Aprender inglés', '30', 2]] as const) {
    if (!(await p.getByLabel('¿Qué quieres lograr?').isVisible())) { console.log('sin campo para', meta, (await p.getByRole('main').getByRole('button').allTextContents()).join('|').slice(0, 300)); break; }
    await p.getByLabel('¿Qué quieres lograr?').fill(meta); await boton(p, 'Seguir').tap(); await boton(p, dias).tap();
    await p.getByLabel('¿Cuál es tu primer paso?').fill('Diez minutos'); await boton(p, 'Sembrar mi meta').tap();
    for (let i = 0; i < pasos; i++) { if (i) await boton(p, 'Hacer otro hoy').first().tap(); await boton(p, 'Hice mi paso').first().tap(); await p.waitForTimeout(120); }
  }
  await p.waitForTimeout(6000); await arriba(p); await foto(p, 'crecer');
  await p.screenshot({ path: '.cache/crecer-todo.png', fullPage: true }); await p.context().close();
}
await br.close();
