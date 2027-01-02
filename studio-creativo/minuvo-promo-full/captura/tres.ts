import { boton, irAEnfoque, quieta } from '../../../e2e/ayuda.ts';
import { llenar } from '../../../e2e/progreso-datos.ts';
import { abre, arriba, clip, conDatos, foto, telefono } from './motor.ts';
const cual = process.argv[2], br = await abre();
type P = Awaited<ReturnType<typeof telefono>>;
const NUBE = 'http://localhost:54321';
const sensor = (p: P) => p.addInitScript(() => {
  Object.assign(DeviceOrientationEvent, { requestPermission: () => Promise.resolve('granted') });
  (window as unknown as { voltear: (b: number) => void }).voltear = (beta) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma: 0 }));
});
async function elige(p: P, planta: string) {
  const chip = p.getByRole('group', { name: 'Tu nombre en la sala' }).getByRole('button', { name: planta, exact: true });
  for (let i = 0; i < 6 && !(await chip.isVisible()); i++) await boton(p, 'Ver otras').tap();
  await chip.tap();
}
if (cual === 'salas') {
  const p = await telefono(br, { plus: false }); await sensor(p); await p.goto('./');
  await p.getByRole('navigation').getByRole('button', { name: 'Más' }).tap(); await boton(p, /^Cuenta/).tap(); await quieta(p);
  const correo = `${Date.now().toString(36)}@plus.test`;
  if (await boton(p, 'Continuar con correo').isVisible()) await boton(p, 'Continuar con correo').tap();
  await p.waitForTimeout(500);
  if (await p.getByLabel(/Tengo 18 años o más/).isVisible()) { const h = p.getByRole('dialog'); await h.getByLabel(/Tengo 18 años o más/).check(); await h.getByLabel(/Autorizo el tratamiento de mis datos/).check(); await h.getByRole('button', { name: 'Continuar con correo' }).tap(); }
  await p.getByLabel('Tu correo').fill(correo); await boton(p, 'Enviar código').tap(); await p.getByRole('heading', { name: 'Revisa tu correo' }).waitFor();
  let c = ''; for (let i = 0; i < 20 && !c; i++) { c = />(\d{6})</.exec(await (await fetch(`${NUBE}/_mail?to=${correo}`)).text())?.[1] ?? ''; await p.waitForTimeout(200); }
  await p.getByLabel('Código').fill(c); await boton(p, 'Entrar').tap(); await p.getByText('Al día', { exact: true }).waitFor();
  await irAEnfoque(p); await boton(p, 'En grupo').tap(); await elige(p, 'Menta'); await boton(p, '15 min').tap(); await foto(p, 'sala-crear');
  await boton(p, 'Crear sala').tap(); await p.locator('.room-code').waitFor(); const codigo = (await p.locator('.room-code').textContent())!;
  const otros = await Promise.all((['Helecho', 'Lavanda', 'Romero'] as const).map(async (n) => {
    const q = await telefono(br, { plus: false }); await sensor(q); await q.goto(`./?action=group&room=${codigo.toLowerCase()}`);
    try { await elige(q, n); } catch { console.log('sin la planta', n); }
    return q;
  }));
  await p.waitForTimeout(500); await arriba(p);
  await clip(p, 'sala', async ({ ya, toca }) => {
    await ya(150);
    for (const q of otros) { await boton(q, 'Unirme').tap(); await ya(420); }
    await ya(300); const s = boton(p, 'Saludar a la sala'); if (await s.isVisible()) await toca(s, 900); await ya(300);
  });
  await foto(p, 'sala');
}
if (cual === 'estricto' || cual === 'premio') {
  const suma = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
  const p = await telefono(br);
  if (cual === 'estricto') {
    await conDatos(p, '2026-12-01'); await p.getByRole('navigation').getByRole('button', { name: 'Más' }).tap(); await boton(p, /^Modo Estricto/).tap(); await quieta(p); await arriba(p); await foto(p, 'estricto');
    for (let i = 0; i < 3; i++) { await boton(p, 'Continuar').tap(); await arriba(p); await foto(p, `estricto-${i + 1}`, 500); }
    const f = boton(p, /Mantén presionado/); await f.evaluate((e) => { e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(200);
    const k = (await f.boundingBox())!;
    await clip(p, 'firma', async ({ ya }) => { await ya(200); await p.mouse.move(k.x + 60, k.y + 20); await p.mouse.down(); await ya(3300); await p.mouse.up(); await ya(900); });
  } else {
    const days = 90, ini = suma('2026-12-25', -days), weekdays = [0, 1, 2, 3, 4, 5, 6];
    const fila = { user_id: 'u', created_at: `${suma(ini, -1)}T12:00:00.000Z`, updated_at: `${suma(ini, -1)}T12:00:00.000Z`, deleted_at: null, rev: 0 };
    await llenar(p, {
      items: [{ ...fila, id: 'caminar', kind: 'habit', title: 'Caminar', micro_action: 'Dar una vuelta corta', micro_seconds: 120, system_id: null, energy_level: 'medium', target_value: null, unit: null, due_on: null, paused_at: null, position: 1, weekdays, identity: null, history: [{ from: ini, weekdays, paused: false }] }],
      item_logs: Array.from({ length: days }, (_, n) => n).filter((n) => n % 10 !== 9).map((n) => ({ ...fila, id: `l${n}`, item_id: 'caminar', local_date: suma(ini, n), level: 'full', value: null })),
      commitments: [{ ...fila, id: '0b6f2f8e-1f2a-4c3d-8e4f-0123456789ab', starts_on: ini, days, time_zone: 'America/Bogota', habits: [{ id: 'caminar', title: 'Caminar', weekdays }], quit_asked_at: null, closed_at: null }],
    });
    await p.waitForTimeout(1200); await foto(p, 'terminado');
    await clip(p, 'premio', async ({ ya, toca }) => { await ya(200); await toca(boton(p, /^Volver a/), 2200); });
  }
}
await br.close();
