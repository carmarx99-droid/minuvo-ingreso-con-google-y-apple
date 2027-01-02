/** Las pestañas completas (para recorrerlas en el video) y las pantallas que faltaban. */
import { boton, irA, irACrecer, irAEnfoque, irAProgreso, quieta } from '../../../e2e/ayuda.ts';
import { abre, arriba, conDatos, foto, SALE, telefono } from './motor.ts';
const br = await abre();
type P = Awaited<ReturnType<typeof telefono>>;
const p = await telefono(br); await conDatos(p); await irA(p, 'Completa'); await p.waitForTimeout(400);
const casa = async () => { await p.goto('./'); await p.waitForTimeout(600); };
const entera = async (n: string) => { await quieta(p); await arriba(p); await p.evaluate(() => { for (const n of document.querySelectorAll('nav')) (n as HTMLElement).style.visibility = 'hidden'; }); await p.waitForTimeout(700); await p.screenshot({ path: `${SALE}/${n}.png`, fullPage: true }); console.log('entera', n); };
const intenta = async (n: string, f: () => Promise<unknown>) => { try { await casa(); await f(); } catch (e) { console.log('no', n, (e as Error).message.split('\n')[0]); } };
await intenta('hoy', () => entera('t-hoy'));
await intenta('enfoque', async () => { await irAEnfoque(p); await entera('t-enfoque'); });
await intenta('crecer', async () => { await irACrecer(p); await entera('t-crecer'); });
await intenta('progreso', async () => { await irAProgreso(p); await entera('t-progreso'); });
await intenta('mas', async () => { await p.getByRole('navigation').getByRole('button', { name: 'Más' }).tap(); await entera('t-mas'); });
for (const [n, ir, re] of [['repaso', irACrecer, /Repaso/], ['postales', irACrecer, /[Pp]ostales/], ['semana', irAProgreso, /semana en un minuto/]] as const)
  await intenta(n, async () => { await ir(p); await p.getByRole('main').getByRole('button', { name: re }).first().tap(); await quieta(p); await arriba(p); await foto(p, n); });
await intenta('revision', async () => { await irA(p, /^Revisión semanal/); await quieta(p); await arriba(p); await p.waitForTimeout(2500); await foto(p, 'revision'); });
await br.close();
