import { expect, test, type Page } from '@playwright/test';
import { boton, irAEnfoque, irAHoy, reloj, sinCortes, sinFallas } from './ayuda.ts';
import { correoGratis, correoNuevo, creaCuenta, telefono } from './nube.ts';

/** Un sensor que obedece a la prueba, y cuántas alarmas suenan. */
const conSensor = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { voltear: (beta: number) => void; alarmas: Set<unknown>; vibra: number };
  w.alarmas = new Set();
  w.vibra = 0;
  Object.defineProperty(navigator, 'vibrate', { value: () => { w.vibra++; return true; }, configurable: true });
  const proto = AudioBufferSourceNode.prototype;
  const start = Object.getOwnPropertyDescriptor(proto, 'start')!.value as (...a: number[]) => void;
  proto.start = function (...a: number[]) { if (this.loop) w.alarmas.add(this); return start.apply(this, a); };
  Object.assign(DeviceOrientationEvent, { requestPermission: () => Promise.resolve('granted') });
  w.voltear = (beta) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma: 0 }));
});
const voltear = async (page: Page, beta: number) => {
  await page.evaluate((b) => (window as unknown as { voltear: (b: number) => void }).voltear(b), beta);
  await page.clock.runFor(900);
};
/** Pasa el tiempo en los dos, y deja que la red de verdad conteste. */
const pasa = async (pages: Page[], ms: number) => { for (const p of pages) { await p.clock.runFor(ms); await p.waitForTimeout(120); } };
const puesto = (page: Page, nombre: string) => page.getByRole('listitem').filter({ hasText: nombre });
const luces = (page: Page) => page.locator('.linked-light[data-on]').count();
const codigoDe = async (page: Page) => (await page.locator('.room-code').textContent())!;

/** Los nombres son plantas de una lista: se elige una, y nadie escribe el suyo. */
async function elige(page: Page, planta: string) {
  const chip = page.getByRole('group', { name: 'Tu nombre en la sala' }).getByRole('button', { name: planta, exact: true });
  for (let i = 0; i < 4 && !(await chip.isVisible()); i++) await boton(page, 'Ver otras').tap();
  await chip.tap();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
}
async function abre(page: Page, planta: string) {
  await conSensor(page);
  await page.goto('./');
  await creaCuenta(page, correoNuevo()); // con Plus
  await irAEnfoque(page);
  await boton(page, 'En grupo').tap();
  await elige(page, planta);
  await boton(page, '15 min').tap();
  await sinFallas(page, 'crear o unirse');
  await sinCortes(page, 'crear o unirse');
  await boton(page, 'Crear sala').tap();
  await expect(page.locator('.room-code')).toHaveText(/^[A-Z2-9]{5}$/);
  return codigoDe(page);
}
async function entraCon(page: Page, codigo: string, planta: string) {
  await conSensor(page);
  await page.goto(`./?action=group&room=${codigo.toLowerCase()}`);
  await elige(page, planta);
  await expect(page.getByLabel('Código de la sala')).toHaveValue(codigo);
  await boton(page, 'Unirme').tap();
  await expect(puesto(page, 'Tú')).toBeVisible();
}
const listoYAbajo = async (page: Page) => {
  await boton(page, 'Ya puedo empezar').tap();
  await voltear(page, 2);
  await voltear(page, 178);
};

test('dos teléfonos: empiezan juntos, se avisan, vuelven y celebran a la vez', async ({ browser }) => {
  test.setTimeout(90_000);
  const ana = await telefono(browser), beto = await telefono(browser);
  const los = [ana, beto];
  const codigo = await abre(ana, 'Menta');
  await expect(ana.getByText('Invita a alguien para empezar.')).toBeVisible();
  await entraCon(beto, codigo, 'Helecho');
  await pasa(los, 2100);
  await expect(puesto(ana, 'Helecho')).toBeVisible();
  await expect(puesto(beto, 'Menta')).toBeVisible();
  // Las plantas van al centro y a lo ancho, no apretadas a un lado.
  const caja = (await ana.locator('.linked').boundingBox())!, ancho = ana.viewportSize()!.width;
  expect(caja.width).toBeGreaterThan(200);
  expect(Math.abs(caja.x + caja.width / 2 - ancho / 2)).toBeLessThan(4);
  await sinFallas(ana, 'la espera');
  await sinCortes(ana, 'la espera');

  // El gesto de una llega a las dos.
  await boton(ana, 'Saludar a la sala').tap();
  await expect(ana.locator('.linked .brote[data-move]')).toHaveCount(2);
  const gesto = await ana.locator('.linked .brote').first().getAttribute('data-move');
  await ana.waitForTimeout(300);
  await beto.clock.runFor(2100);
  await expect(beto.locator('.linked .brote').first()).toHaveAttribute('data-move', gesto!);

  await listoYAbajo(ana);
  await pasa(los, 4200);
  await expect(ana.getByRole('timer')).toHaveCount(0); // espera a Beto
  await expect(puesto(beto, 'Menta')).toContainText('Boca abajo');
  await listoYAbajo(beto);
  await pasa(los, 2100); await pasa(los, 2100);
  for (const p of los) {
    await expect(p.getByRole('timer')).toHaveText(/^1[45]:\d\d$/);
    await expect(p.locator('.dim')).toHaveAttribute('data-on', 'true');
    expect(await luces(p)).toBe(1);
  }

  // Beto lo levanta: suena la suya, y a Ana le llega el aviso sin perder nada.
  const vibra = () => ana.evaluate(() => (window as unknown as { vibra: number }).vibra);
  const antes = await vibra();
  await voltear(beto, 40);
  await expect(beto.getByRole('alert')).toHaveText('Todavía no terminas');
  await expect(beto.getByText('Tu sala ya lo sabe. Al volver, la luz los une otra vez.')).toBeVisible();
  await pasa([ana], 2100);
  await expect(ana.getByText('Helecho levantó el teléfono. Su planta se inclina hasta que vuelva.')).toBeAttached();
  await expect(puesto(ana, 'Helecho')).toHaveAttribute('data-state', 'up');
  expect(await ana.evaluate(() => (window as unknown as { alarmas: Set<unknown> }).alarmas.size)).toBeGreaterThan(0);
  expect(await vibra()).toBeGreaterThan(antes);
  expect(await luces(ana)).toBe(0);
  await expect(ana.locator('.brote[data-mood="wilted"], .plant[data-dry]')).toHaveCount(0);
  await expect(ana.getByRole('timer')).toHaveText(/^14:\d\d$/);
  await boton(beto, 'Volver al enfoque').tap();
  await voltear(beto, 178);
  await pasa(los, 2100);
  await expect(ana.getByText('Helecho volvió. La luz los une otra vez.')).toBeAttached();
  expect(await luces(ana)).toBe(1);

  await pasa(los, 15 * 60_000); await pasa(los, 2100); await pasa(los, 8100); await pasa(los, 8100);
  for (const p of los) {
    await expect(p.getByRole('heading', { name: 'Terminaste 15 min' })).toBeVisible();
    await expect(p.getByText('¡Terminaron juntos! La planta de la sala floreció.')).toBeVisible();
  }
  await sinFallas(ana, 'la celebración');
  await sinCortes(ana, 'la celebración');
  await boton(ana, 'Listo').tap();
  await expect(boton(ana, 'En grupo')).toBeVisible();
  expect(await ana.evaluate(() => localStorage.getItem('app.room'))).toBe('null');
});

test('en un computador empieza con un toque, y salir ya marchita la planta de la sala pero no la mascota de los demás', async ({ browser }) => {
  test.setTimeout(90_000);
  const ana = await telefono(browser), beto = await telefono(browser);
  const los = [ana, beto];
  const codigo = await abre(ana, 'Menta');
  await entraCon(beto, codigo, 'Helecho');
  await boton(beto, 'Ya puedo empezar').tap(); // sin mover el sensor: como un computador
  await boton(ana, 'Ya puedo empezar').tap();
  await pasa(los, 2100);
  await expect(beto.getByText(/Este equipo no sabe si está boca abajo/)).toBeVisible();
  await expect(boton(beto, 'Empezar ya')).toHaveCount(0);
  await boton(ana, 'Empezar ya').tap();
  await ana.waitForTimeout(300);
  await pasa(los, 2100); await pasa(los, 2100);
  for (const p of los) await expect(p.getByRole('timer')).toHaveText(/^1[45]:\d\d$/);
  await pasa(los, 2 * 60_000);

  await boton(beto, 'Terminar').tap();
  await boton(beto, 'Salir ya y que se marchite').tap();
  await expect(beto.getByText(/La planta de la sala descansa por hoy/)).toBeVisible();
  await pasa([ana], 2100); await pasa([ana], 2100);
  await expect(ana.getByText(/^Helecho salió antes\. La planta de la sala se marchitó por hoy/)).toBeVisible();
  await expect(ana.locator('.ring .plant')).toHaveAttribute('data-dry', 'true');
  await sinFallas(ana, 'planta marchita');
  await ana.reload();
  await irAEnfoque(ana);
  await expect(ana.getByRole('alert')).toBeVisible(); // recargar es salir: se le pregunta, como siempre
  await boton(ana, 'Volver al enfoque').tap();
  await pasa(los, 2100);
  await expect(puesto(ana, 'Helecho')).toHaveAttribute('data-state', 'out');
  await irAHoy(beto);
  // Seguir la sesión revive la planta de todos.
  await irAEnfoque(beto);
  await boton(beto, 'Seguir con la sesión').tap();
  await pasa(los, 2100); await pasa(los, 2100);
  await expect(ana.locator('.ring .plant')).not.toHaveAttribute('data-dry');
});

test('un código que no existe se dice claro, y salir deja todo como estaba', async ({ browser }) => {
  const ana = await telefono(browser);
  await ana.goto('./');
  await creaCuenta(ana, correoNuevo());
  await irAEnfoque(ana);
  await boton(ana, 'En grupo').tap();
  await ana.getByLabel(/Código de la sala/).fill('zzzzz');
  await boton(ana, 'Unirme').tap();
  await expect(ana.getByRole('alert')).toHaveText('No encuentro esa sala. Revisa el código.');
  await boton(ana, 'Crear sala').tap();
  await boton(ana, 'Ya puedo empezar').tap();
  await boton(ana, 'Salir de la sala').tap();
  await expect(boton(ana, 'Empezar')).toBeVisible();
});

test.describe('sin Plus', () => {
  test.use({ storageState: { cookies: [], origins: [] } }); // las demás abren con Plus en el teléfono
  test('sin Plus se puede unir, pero no crear', async ({ browser }) => {
    const ana = await telefono(browser);
    await ana.goto('./');
    await irAEnfoque(ana);
    await boton(ana, 'En grupo').tap();
    await expect(ana.getByText('Crear salas es parte de Plus. Unirte a la de alguien más es gratis.')).toBeVisible();
    await expect(boton(ana, 'Crear sala')).toHaveCount(0);
    await expect(boton(ana, 'Unirme')).toBeVisible();
    await sinFallas(ana, 'crear, sin Plus');
    await boton(ana, 'Ver qué abre').tap();
    await expect(ana.getByRole('heading', { name: 'Plus', level: 1 })).toBeVisible();
    // Con cuenta gratis, igual.
    await creaCuenta(ana, correoGratis());
    await irAEnfoque(ana);
    await boton(ana, 'En grupo').tap();
    await expect(boton(ana, 'Crear sala')).toHaveCount(0);
  });
});

test('cada toque es un gesto distinto', async ({ page, context }) => {
  await reloj(context);
  await page.goto('./');
  const pet = boton(page, 'Saludar a Brote');
  let antes = '';
  for (let i = 0; i < 8; i++) {
    await pet.tap();
    const gesto = (await pet.locator('.brote').getAttribute('data-move'))!;
    expect(gesto).toMatch(/^[0-4]$/);
    expect(gesto).not.toBe(antes);
    antes = gesto;
  }
});
