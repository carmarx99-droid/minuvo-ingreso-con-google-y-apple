import { expect, test, type Page } from '@playwright/test';
import { ambiente, agregar, boton, energia, guardado, irA, irAEnfoque, irAHoy, letraGrande, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';

test.beforeEach(async ({ context }) => {
  await reloj(context);
  // Guarda cada reproductor que crea la app, para saber qué suena de verdad.
  await context.addInitScript(() => {
    const w = window as unknown as { sonidos: HTMLAudioElement[] };
    w.sonidos = [];
    const Real = window.Audio;
    window.Audio = new Proxy(Real, { construct: (T, args: [string?]) => { const a = new T(...args); w.sonidos.push(a); return a; } });
  });
});

const hora = (page: Page) => page.getByRole('timer');
const sonando = (page: Page) => page.evaluate(() => (window as unknown as { sonidos: HTMLAudioElement[] }).sonidos.filter((a) => a.loop && !a.paused && a.currentTime > 0).length);
const pestanas = (page: Page) => page.getByRole('navigation').getByRole('button');
interface Sesion { kind: string; title: string | null; done_seconds: number; planned_seconds: number; strict: boolean; dried: boolean; deleted_at: string | null; local_date: string }
const sesiones = async (page: Page) => (await guardado<Sesion>(page, 'focus_sessions')).filter((s) => s.deleted_at === null);

/** Lo que ve la página cuando la persona sale de la app o bloquea el teléfono. */
const visible = (page: Page, si: boolean) => page.evaluate((v) => {
  Object.defineProperty(document, 'hidden', { value: !v, configurable: true });
  Object.defineProperty(document, 'visibilityState', { value: v ? 'visible' : 'hidden', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, si);
async function saleYVuelve(page: Page, segundos: number) {
  await visible(page, false);
  await page.clock.runFor(segundos * 1000);
  await visible(page, true);
}
/** El teléfono cierra la app en segundo plano; se abre de nuevo a esa hora. */
async function cerradaHasta(page: Page, cuando: string) {
  await visible(page, false);
  await page.goto('about:blank');
  await page.context().clock.setSystemTime(new Date(cuando));
  await page.goto('./');
  await expect(page.getByRole('main')).toBeVisible();
}
async function enEnfoque(page: Page, nivel: 'Esencial' | 'Completa' = 'Esencial') {
  await primeraAccion(page);
  await agregar(page, 'Leer 15 minutos');
  await agregar(page, 'Estudiar francés');
  if (nivel !== 'Esencial') await irA(page, nivel);
  await irAEnfoque(page);
}

test.describe('la pestaña', () => {
  test('aparece según los módulos encendidos', async ({ page }) => {
    await primeraAccion(page);
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irAEnfoque(page);
    await expect(boton(page, /^Respira/)).toBeVisible();
    await expect(boton(page, /^Rutinas guiadas/)).toHaveCount(0); // solo en Completa
    await expect(boton(page, /^Tu invernadero/)).toHaveCount(0);
    await irA(page, /^Elegir uno por uno/);
    await page.getByRole('checkbox', { name: 'Temporizador' }).tap();
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irAEnfoque(page);
    await expect(boton(page, 'Empezar')).toHaveCount(0);
    await irA(page, /^Elegir uno por uno/);
    await page.getByRole('checkbox', { name: 'Respira' }).tap();
    await expect(pestanas(page)).toHaveText(['Hoy', 'Crecer', 'Progreso', 'Más']); // sin nada adentro, desaparece
    await page.goBack();
    await boton(page, 'Completa').tap();
    await expect(pestanas(page)).toHaveText(['Hoy', 'Enfoque', 'Crecer', 'Progreso', 'Más']);
    await irAEnfoque(page);
    await expect(boton(page, /^Rutinas guiadas/)).toBeVisible();
    await expect(boton(page, /^Tu invernadero/)).toBeVisible();
  });

  test('en un iPhone, empezar se ve sin deslizar y es el único botón principal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await enEnfoque(page, 'Completa');
    const barra = (await page.getByRole('navigation').boundingBox())!.y;
    const caja = (await boton(page, 'Empezar').boundingBox())!;
    expect(caja.y + caja.height).toBeLessThan(barra);
    await expect(page.locator('main .btn[data-kind=primary]')).toHaveCount(1);
  });
});

test.describe('temporizador', () => {
  test('cada duración empieza en un toque y la última elegida se recuerda', async ({ page }) => {
    await enEnfoque(page);
    for (const m of ['2', '10', '15', '25', '50', '90']) {
      await boton(page, m).tap();
      await expect(page.locator('.clock')).toHaveText(`${m}:00`);
    }
    await page.reload();
    await irAEnfoque(page);
    await expect(page.locator('.clock')).toHaveText('90:00');
    await boton(page, 'Empezar').tap();
    await page.clock.runFor(1500);
    await expect(hora(page)).toHaveText(/^89:5\d$/);
  });

  test('al recargar o cerrar la app, el tiempo que falta es exacto', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Empezar').tap();
    // Lo que se ve debe ser lo que dice el reloj del teléfono, no un contador que se detuvo.
    const cuadra = async () => {
      const dif = await page.evaluate(() => {
        const [m, s] = document.querySelector('[role=timer]')!.textContent.split(':').map(Number) as [number, number];
        const fin = (JSON.parse(localStorage.getItem('app.run')!) as { ends_at: number }).ends_at;
        return Math.abs(m * 60 + s - (fin - Date.now()) / 1000);
      });
      expect(dif).toBeLessThan(1.3);
    };
    await page.clock.runFor(60_000);
    await expect(hora(page)).toHaveText(/^2[34]:\d\d$/);
    await cuadra();
    await page.reload();
    await irAEnfoque(page);
    await cuadra();
    await cerradaHasta(page, '2026-12-25T10:11:00-05:00');
    await irAEnfoque(page);
    await expect(hora(page)).toHaveText(/^1[45]:\d\d$/);
    await cuadra();
    // Se cumplió con la app cerrada: queda guardada con la hora real y la pantalla lo cuenta.
    await cerradaHasta(page, '2026-12-25T12:30:00-05:00');
    await irAEnfoque(page);
    await expect(page.getByRole('heading', { name: 'Terminaste 25 min' })).toBeVisible();
    await expect.poll(() => sesiones(page)).toMatchObject([{ kind: 'timer', done_seconds: 1500, local_date: '2026-12-25' }]);
  });

  test('pausar no descuenta, terminar antes guarda lo hecho y se puede seguir', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Empezar').tap();
    await page.clock.runFor(5 * 60_000);
    await boton(page, 'Pausar').tap();
    const antes = await hora(page).textContent();
    await expect(page.getByText('En pausa')).toBeVisible();
    await page.clock.runFor(30 * 60_000);
    await expect(hora(page)).toHaveText(antes!);
    await boton(page, 'Seguir').tap();
    await page.clock.runFor(60_000);
    await boton(page, 'Terminar').tap();
    await expect(page.getByRole('heading', { name: 'Terminaste 6 min' })).toBeFocused();
    expect((await sesiones(page)).map((s) => Math.floor(s.done_seconds / 60))).toEqual([6]);
    await boton(page, 'Seguir con la sesión').tap();
    await expect(hora(page)).toHaveText(/^18:\d\d$/);
    await expect.poll(async () => (await sesiones(page)).length).toBe(0); // vuelve a estar en curso
    await page.clock.runFor(20 * 60_000);
    await expect(page.getByRole('heading', { name: 'Terminaste 25 min' })).toBeVisible();
    await expect.poll(async () => (await sesiones(page)).map((s) => s.done_seconds)).toEqual([1500]);
    await boton(page, 'Listo').tap();
    await expect(boton(page, 'Empezar')).toBeVisible();
  });

  test('menos de un minuto no se guarda', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Empezar').tap();
    await page.clock.runFor(20_000);
    await boton(page, 'Terminar').tap();
    await expect(page.getByText('Duró menos de un minuto, así que no se guarda.')).toBeVisible();
    await boton(page, 'Listo').tap();
    expect(await sesiones(page)).toEqual([]);
  });

  test('es para un pendiente, y al final pregunta antes de marcarlo', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Elegir para qué es').tap();
    await boton(page, 'Estudiar francés').tap();
    await boton(page, 'Para «Estudiar francés»').tap(); // se puede cambiar
    await boton(page, 'Cerrar').tap();
    await boton(page, '10').tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByRole('heading', { name: 'Estudiar francés' })).toBeVisible();
    await page.clock.runFor(10 * 60_000 + 500);
    await irAHoy(page);
    await expect(page.getByRole('checkbox', { name: 'Estudiar francés' })).toHaveCount(0); // no marca sola
    await irAEnfoque(page);
    await boton(page, 'Marcar «Estudiar francés» como hecho').tap();
    await expect(page.getByRole('status').getByText('Hecho')).toBeVisible();
    await irAHoy(page);
    await expect(page.getByRole('checkbox', { name: 'Estudiar francés' })).toBeChecked();
  });

  test('la misión del día se propone sola', async ({ page }) => {
    await enEnfoque(page);
    await pasaA(page, '2026-12-26T10:00:00-05:00');
    await boton(page, /^Elegir la misión/).tap();
    await page.getByLabel('¿Qué es lo más importante hoy?').fill('Terminar el borrador');
    await boton(page, 'Guardar misión').tap();
    await irAEnfoque(page);
    await expect(boton(page, 'Para «Terminar el borrador»')).toBeVisible();
  });

  test('mientras corre se puede anotar algo y mirar Hoy; la pestaña muestra lo que falta', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Empezar').tap();
    await boton(page, 'Anotar algo').tap();
    await page.getByLabel('Anota algo para después').fill('Llamar al banco');
    await page.keyboard.press('Enter');
    await boton(page, 'Cerrar').tap();
    await irAHoy(page);
    await expect(boton(page, 'Pendientes e ideas 1')).toBeVisible();
    await expect(pestanas(page).nth(1)).toHaveText(/quedan 2[45]:\d\d$/);
    await page.clock.runFor(25 * 60_000); // el aviso dura siete segundos
    await expect(page.getByRole('status').getByText('Terminaste 25 min de enfoque')).toBeVisible();
    await expect(pestanas(page).nth(1)).toHaveText('Enfoque');
  });

  test('desde Hoy, «Solo 2 min» se puede cronometrar y vuelve a Hoy', async ({ page }) => {
    await enEnfoque(page);
    await pasaA(page, '2026-12-26T10:00:00-05:00');
    await energia(page, 'Media');
    await boton(page, 'Solo 2 min').tap();
    await boton(page, 'Iniciar 2 min').tap();
    await expect(page.getByRole('heading', { name: 'Cierra los ojos y respira lento diez veces' })).toBeVisible();
    await expect(hora(page)).toHaveText(/^(2:00|1:5\d)$/);
    await page.clock.runFor(90_000);
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('checkbox', { name: 'Meditar 5 minutos' })).toBeChecked();
    expect((await sesiones(page)).map((s) => s.title)).toEqual(['Meditar 5 minutos']);
  });
});

const seca = (page: Page) => page.getByText('Esta planta se secó. El tiempo sigue y tus minutos cuentan igual.');
test.describe('sin salir de la app', () => {
  async function estricta(page: Page) {
    await enEnfoque(page, 'Completa');
    await page.getByRole('checkbox', { name: 'Sin salir de la app' }).tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByText('Sin salir de la app: si pasas más de 15 segundos fuera, esta planta se seca.')).toBeVisible();
    await page.clock.runFor(60_000);
  }

  test('viene apagado; 14 segundos fuera no la secan y 16 sí', async ({ page }) => {
    await enEnfoque(page);
    await expect(page.getByRole('checkbox', { name: 'Sin salir de la app' })).not.toBeChecked();
    await irAHoy(page);
    await irA(page, 'Completa');
    await irAEnfoque(page);
    await page.getByRole('checkbox', { name: 'Sin salir de la app' }).tap();
    await page.clock.pauseAt(new Date('2026-12-25T11:00:00-05:00'));
    await boton(page, 'Empezar').tap();
    await expect(boton(page, 'Pausar')).toHaveCount(0);
    await page.clock.runFor(60_000);
    await saleYVuelve(page, 14);
    await page.clock.runFor(500);
    await expect(seca(page)).toHaveCount(0);
    await saleYVuelve(page, 16);
    await page.clock.runFor(500);
    await expect(seca(page)).toBeVisible();
    await expect(page.locator('.session .plant')).toHaveAttribute('data-dry', 'true');
    await expect(hora(page)).toHaveText('23:29'); // el tiempo siguió: 60 + 14 + 16 + 1 segundos
  });

  test('se seca solo esa planta: los minutos cuentan y la mascota sigue igual', async ({ page }) => {
    await estricta(page);
    await irAHoy(page);
    const animo = await page.locator('.companion-figure .brote').getAttribute('data-mood');
    await saleYVuelve(page, 40);
    expect(await page.locator('.companion-figure .brote').getAttribute('data-mood')).toBe(animo);
    await irAEnfoque(page);
    await page.clock.runFor(25 * 60_000);
    await expect(page.getByText('La planta se secó, pero tus minutos cuentan igual.')).toBeVisible();
    await expect.poll(() => sesiones(page)).toMatchObject([{ done_seconds: 1500, strict: true, dried: true }]);
    await boton(page, 'Listo').tap();
    await boton(page, 'Empezar').tap(); // la siguiente nace sana
    await page.clock.runFor(26 * 60_000);
    await boton(page, 'Listo').tap();
    await boton(page, /^Tu invernadero/).tap();
    await expect(page.locator('.pot')).toHaveCount(2);
    await expect(page.locator('.pot .plant[data-dry]')).toHaveCount(1);
    await expect(page.getByText('2 plantas, 50 min')).toBeVisible();
  });

  test('cuenta aunque el teléfono cierre la app en segundo plano', async ({ page }) => {
    await estricta(page);
    await cerradaHasta(page, '2026-12-25T10:12:00-05:00');
    await irAEnfoque(page);
    await expect(seca(page)).toBeVisible();
  });

  test('avisa si el teléfono no deja mantener la pantalla encendida', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'wakeLock', { value: { request: () => Promise.reject(new DOMException('no', 'NotAllowedError')) } }));
    await estricta(page);
    await expect(page.getByText(/^Este teléfono no deja mantener la pantalla encendida/)).toBeVisible();
  });
});

test.describe('modo boca abajo', () => {
  /** Un teléfono con sensor. `pide`: lo que responde la persona cuando iPhone pregunta. */
  const conSensor = (page: Page, pide?: 'granted' | 'denied') => page.addInitScript((r) => {
    const w = window as unknown as { voltear: (beta: number) => void; preguntas: number; vibro: number };
    w.preguntas = 0;
    w.vibro = 0;
    navigator.vibrate = () => { w.vibro++; return true; };
    if (r) Object.assign(DeviceOrientationEvent, { requestPermission: () => { w.preguntas++; return Promise.resolve(r); } });
    else Reflect.deleteProperty(DeviceOrientationEvent, 'requestPermission'); // un teléfono que no pregunta; los navegadores nuevos ya la traen
    w.voltear = (beta) => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta, gamma: 0 }));
  }, pide);
  /** Cuántas alarmas suenan de verdad: las que se repiten y nadie ha detenido. */
  const oye = (page: Page) => page.addInitScript(() => {
    const w = window as unknown as { alarmas: Set<AudioBufferSourceNode>; audios: AudioContext[] };
    w.alarmas = new Set();
    w.audios = [];
    const proto = AudioBufferSourceNode.prototype;
    const start = Object.getOwnPropertyDescriptor(proto, 'start')!.value as (...a: []) => void;
    const stop = Object.getOwnPropertyDescriptor(proto, 'stop')?.value as ((...a: []) => void) | undefined;
    proto.start = function (...a: []) { if (this.loop) { w.alarmas.add(this); if (!w.audios.includes(this.context as AudioContext)) w.audios.push(this.context as AudioContext); } start.apply(this, a); };
    proto.stop = function (...a: []) { w.alarmas.delete(this); if (stop) stop.apply(this, a); else this.disconnect(); };
  });
  const alarmas = (page: Page) => page.evaluate(() => {
    const w = window as unknown as { alarmas: Set<AudioBufferSourceNode>; audios: AudioContext[] };
    return w.audios.some((c) => c.state === 'running') ? w.alarmas.size : 0;
  });
  /** Boca abajo hace tres minutos, y ahora en la mano. */
  const levantado = async (page: Page, prepara?: () => Promise<void>) => {
    await conSensor(page);
    await oye(page);
    await enEnfoque(page);
    await modo(page).tap();
    await prepara?.();
    await boton(page, 'Empezar').tap();
    await expect(page.getByRole('heading', { name: 'Pon tu teléfono boca abajo para empezar' })).toBeVisible();
    await voltear(page, 3); // un sensor de verdad no para de hablar
    await voltear(page, -176);
    await page.clock.runFor(3 * 60_000);
    await voltear(page, 60);
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
  };
  const aviso = (page: Page) => page.getByRole('heading', { name: 'Si sales ahora, Brote se marchita temporalmente' });
  const animoDeBrote = (page: Page) => page.locator('.companion-figure .brote').getAttribute('data-mood');
  const voltear = async (page: Page, beta: number) => {
    await page.evaluate((b) => (window as unknown as { voltear: (b: number) => void }).voltear(b), beta);
    await page.clock.runFor(900);
  };
  const cuenta = (page: Page, que: 'preguntas' | 'vibro') => page.evaluate((k) => (window as unknown as Record<string, number>)[k], que);
  const modo = (page: Page) => boton(page, 'Modo caja / Boca abajo');

  test('espera a que lo volteen, avisa si lo levantan y deja volver', async ({ page }) => {
    await conSensor(page, 'granted');
    await oye(page);
    await enEnfoque(page);
    await modo(page).tap();
    await expect(modo(page)).toHaveAttribute('aria-pressed', 'true');
    expect(await cuenta(page, 'preguntas')).toBe(1); // el permiso se pide al activarlo
    await sinFallas(page, 'activado');
    await boton(page, 'Empezar').tap();
    await expect(page.getByRole('heading', { name: 'Pon tu teléfono boca abajo para empezar' })).toBeFocused();
    await voltear(page, 5);
    await page.clock.runFor(60_000);
    await expect(page.getByRole('timer')).toHaveCount(0); // todavía no cuenta
    expect(await alarmas(page)).toBe(0);
    await sinFallas(page, 'esperando');
    await voltear(page, 178);
    await expect(hora(page)).toHaveText(/^2[45]:\d\d$/);
    await expect(page.locator('.dim')).toHaveAttribute('data-on', 'true');
    await page.clock.runFor(5 * 60_000);
    await expect(hora(page)).toHaveText(/^19:5\d$/);
    await voltear(page, 40);
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
    await expect(page.locator('.dim')).toHaveCount(0);
    expect(await cuenta(page, 'vibro')).toBe(1);
    await expect.poll(() => alarmas(page)).toBe(1);
    await sinFallas(page, 'levantado');
    await page.clock.runFor(4 * 60_000); // en la mano el tiempo espera
    await expect(page.getByText(/^Quedan 19:5\d\. El tiempo te espera hasta que vuelvas\.$/)).toBeVisible();
    await boton(page, 'Volver al enfoque').tap();
    expect(await alarmas(page)).toBe(0);
    await expect(hora(page)).toHaveText(/^19:5\d$/);
    await expect(page.getByText('Voltéalo cuando quieras: mientras tanto, el tiempo sigue.')).toBeVisible();
    await voltear(page, 178);
    await page.clock.runFor(20 * 60_000);
    await expect(page.getByRole('heading', { name: 'Terminaste 25 min' })).toBeVisible();
    await expect(page.locator('.dim')).toHaveCount(0);
    await expect.poll(() => sesiones(page)).toMatchObject([{ done_seconds: 1500, strict: true, dried: false }]);
  });

  test('la alarma se calla al volver: con el botón pequeño o volteándolo otra vez', async ({ page }) => {
    await levantado(page);
    await boton(page, 'Silenciar y volver').tap();
    await expect(hora(page)).toHaveText(/^2[12]:\d\d$/);
    expect(await alarmas(page)).toBe(0);
    await voltear(page, 178);
    await voltear(page, 60);
    await expect.poll(() => alarmas(page)).toBe(1);
    await voltear(page, 178);
    expect(await alarmas(page)).toBe(0);
    await expect(page.locator('.dim')).toHaveAttribute('data-on', 'true');
    await expect(seca(page)).toHaveCount(0);
  });

  test('salir ya marchita a Brote por hoy; mañana vuelve solo', async ({ page }) => {
    await levantado(page);
    await boton(page, 'Terminar ahora').tap();
    await expect(aviso(page)).toBeFocused();
    await expect(page.getByText('Solo por hoy: mañana vuelve con fuerza. Lo que has ganado no se pierde.')).toBeVisible();
    await expect(boton(page, 'Terminar la sesión')).toHaveCount(0); // sin esperar no hay salida gratis
    expect(await alarmas(page)).toBe(1); // más baja, pero sigue
    await sinFallas(page, 'terminar antes');
    expect(await sesiones(page)).toEqual([]);
    await boton(page, 'Salir ya y que se marchite').tap();
    await expect(page.getByRole('heading', { name: 'Terminaste 3 min' })).toBeVisible();
    await expect(page.getByText('Brote perdió fuerza por hoy. Mañana vuelve como siempre, o antes si completas una sesión.')).toBeVisible();
    expect(await alarmas(page)).toBe(0);
    await sinFallas(page, 'marchito');
    await expect.poll(() => sesiones(page)).toMatchObject([{ strict: true, dried: true }]);
    await boton(page, 'Listo').tap();
    await irAHoy(page);
    expect(await animoDeBrote(page)).toBe('wilted');
    await expect(boton(page, 'Saludar a Brote. Hoy está sin fuerza')).toBeVisible();
    await expect(page.locator('.coach')).toHaveText(/fuerza/);
    await sinFallas(page, 'Hoy con Brote sin fuerza');
    await page.reload();
    await expect(boton(page, 'Saludar a Brote. Hoy está sin fuerza')).toBeVisible();
    await pasaA(page, '2026-12-26T08:00:00-05:00');
    expect(await animoDeBrote(page)).toBe('calm');
    await expect(boton(page, 'Saludar a Brote')).toBeVisible();
  });

  test('sin fuerza por hoy se ve así en todas las pantallas', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app.wilt', '{"on":"2026-12-25","by":"x"}'));
    const animos = () => page.locator('main .brote').evaluateAll((todos) => [...new Set(todos.map((b) => b.getAttribute('data-mood')))]);
    const pestana = async (nombre: string) => {
      await page.getByRole('navigation').getByRole('button', { name: nombre }).tap();
      await expect.poll(animos, nombre).toEqual(['wilted']);
    };
    await page.goto('./'); // Hoy todavía sin nada
    await expect.poll(animos, 'Hoy vacío').toEqual(['wilted']);
    await expect(boton(page, 'Saludar a Brote. Hoy está sin fuerza')).toBeVisible();
    await primeraAccion(page);
    await expect.poll(animos, 'Hoy con algo hecho').toEqual(['wilted']);
    await pestana('Crecer');
    await pestana('Más');
    await pestana('Progreso');
    await boton(page, /^Tu semana en un minuto/).tap();
    await expect.poll(animos, 'la semana').toEqual(['wilted']);
  });

  test('una sesión completa lo reanima el mismo día, y seguir la que dejó lo deshace', async ({ page }) => {
    await levantado(page);
    await boton(page, 'Terminar ahora').tap();
    await boton(page, 'Salir ya y que se marchite').tap();
    await boton(page, 'Seguir con la sesión').tap();
    await irAHoy(page);
    expect(await animoDeBrote(page)).toBe('happy');
    await irAEnfoque(page);
    await expect(seca(page)).toHaveCount(0);
    await boton(page, 'Terminar').tap(); // desde la sesión tampoco termina de una vez
    await boton(page, 'Salir ya y que se marchite').tap();
    await boton(page, 'Listo').tap();
    await modo(page).tap();
    await boton(page, '2').tap();
    await boton(page, 'Empezar').tap();
    await page.clock.runFor(121_000);
    await expect(page.getByRole('heading', { name: 'Terminaste 2 min' })).toBeVisible();
    await boton(page, 'Listo').tap();
    await irAHoy(page);
    expect(await animoDeBrote(page)).toBe('happy');
  });

  for (const minutos of [5, 10])
    test(`tras esperar ${minutos} minutos con la app a la vista se termina sin consecuencias`, async ({ page }) => {
      await levantado(page, async () => { if (minutos === 10) await boton(page, '10 min').tap(); });
      await boton(page, 'Terminar ahora').tap();
      await expect(hora(page)).toHaveText(new RegExp(`^${minutos}:00$|^${minutos - 1}:5\\d$`));
      await page.clock.runFor(2 * 60_000);
      await saleYVuelve(page, 20 * 60); // esperar en otra app no vale
      await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
      await expect.poll(() => alarmas(page)).toBe(1);
      await boton(page, 'Terminar ahora').tap();
      await expect(hora(page)).toHaveText(new RegExp(`^${minutos - 2}:00$|^${minutos - 3}:5\\d$`)); // lo que ya había esperado se conserva
      await page.clock.runFor((minutos - 2) * 60_000 + 500);
      await expect(page.getByRole('heading', { name: 'Ya puedes terminar' })).toBeFocused();
      await sinFallas(page, 'ya puede');
      await boton(page, 'Terminar la sesión').tap();
      await expect(page.getByRole('heading', { name: 'Terminaste 3 min' })).toBeVisible();
      await expect.poll(() => sesiones(page)).toMatchObject([{ planned_seconds: 1500, dried: false }]);
      await boton(page, 'Listo').tap();
      await irAHoy(page);
      expect(await animoDeBrote(page)).toBe('happy');
    });

  test('el desbloqueo consciente pide un minuto de aire y la frase completa', async ({ page }) => {
    await levantado(page);
    await boton(page, 'Terminar ahora').tap();
    await boton(page, 'Desbloqueo consciente').tap();
    await expect(page.getByRole('heading', { name: 'Respira hasta que se complete el minuto' })).toBeFocused();
    await expect(page.getByLabel('Tu frase')).toHaveCount(0);
    await sinFallas(page, 'respirando');
    await page.clock.runFor(61_000);
    await expect(page.getByRole('heading', { name: 'Escribe esta frase para terminar' })).toBeVisible();
    await sinFallas(page, 'la frase');
    await page.getByLabel('Tu frase').fill('Elijo terminar');
    await boton(page, 'Terminar la sesión').tap();
    await expect(page.getByText('Escríbela completa, tal como está arriba.')).toBeVisible();
    await page.getByLabel('Tu frase').fill('elijo terminar con calma');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Terminaste 3 min' })).toBeVisible();
    await expect.poll(() => sesiones(page)).toMatchObject([{ dried: false }]);
  });

  test('en «Solo texto» no habla de Brote: la consecuencia es la planta', async ({ page }) => {
    await levantado(page, async () => { await irA(page, /^Apariencia/); await boton(page, /^Solo texto/).tap(); await irAEnfoque(page); });
    await expect(page.getByText('Si sales ahora, se seca la planta de esta sesión.')).toBeVisible();
    await boton(page, 'Terminar ahora').tap();
    await expect(page.getByText(/Brote/)).toHaveCount(0);
    await boton(page, 'Salir ya y que se seque').tap();
    await expect(page.getByText('La planta se secó, pero tus minutos cuentan igual.')).toBeVisible();
  });

  test('si lo levantan mirando otra pestaña, lleva a Enfoque; con una hoja abierta avisa sin cerrarla', async ({ page }) => {
    await conSensor(page);
    await oye(page);
    await enEnfoque(page);
    await modo(page).tap();
    await boton(page, 'Empezar').tap();
    await voltear(page, 0);
    await boton(page, 'Empezar sin voltearlo').tap();
    await irAHoy(page);
    await voltear(page, 178);
    await voltear(page, 20);
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
    await boton(page, 'Volver al enfoque').tap();
    await boton(page, 'Anotar algo').tap();
    await page.getByLabel('Anota algo para después').fill('Llamar al banco');
    await saleYVuelve(page, 5);
    await expect(page.getByLabel('Anota algo para después')).toHaveValue('Llamar al banco');
    await expect(page.getByRole('status').getByText('Todavía no terminas')).toBeVisible();
    await boton(page, 'Cerrar').tap();
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
  });

  test('si el teléfono cierra la app, al abrirla pregunta y nada se marchitó', async ({ page }) => {
    await levantado(page);
    await boton(page, 'Volver al enfoque').tap();
    await cerradaHasta(page, '2026-12-25T11:00:00-05:00');
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
    await expect(page.getByText(/^Quedan 2[12]:\d\d\./)).toBeVisible();
    await cerradaHasta(page, '2026-12-25T15:30:00-05:00'); // más de tres horas después ya no es la misma sesión
    await irAEnfoque(page);
    await expect(page.getByText(/^Brote perdió fuerza por hoy/)).toBeVisible();
  });

  for (const [caso, prepara] of [
    ['sin sensor', (page: Page) => page.addInitScript(() => { Object.defineProperty(window, 'DeviceOrientationEvent', { value: undefined }); })],
    ['con un sensor que no responde', () => Promise.resolve()],
    ['si dice que no al permiso', (page: Page) => conSensor(page, 'denied')],
  ] as const) {
    test(`${caso} avisa al salir de la app, sin errores`, async ({ page }) => {
      const errores: string[] = [];
      page.on('pageerror', (e) => errores.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
      await prepara(page);
      await oye(page);
      await enEnfoque(page);
      await modo(page).tap();
      if (caso !== 'con un sensor que no responde') await expect(page.getByText('Este teléfono no comparte su posición: la alarma sonará si sales de la app.')).toBeVisible();
      await boton(page, 'Empezar').tap();
      await page.clock.runFor(1500);
      await expect(hora(page)).toHaveText(/^2[45]:\d\d$/);
      await expect(page.getByText('Si sales de la app antes de tiempo, suena la alarma.')).toBeVisible();
      await saleYVuelve(page, 40); // cambiar de pestaña también cuenta como salir
      await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
      await expect.poll(() => alarmas(page)).toBe(1);
      await boton(page, 'Volver al enfoque').tap();
      await expect(hora(page)).toBeVisible();
      await expect(seca(page)).toHaveCount(0); // volver no cuesta
      expect(errores).toEqual([]);
    });
  }

  test('si la pantalla se apaga sola boca abajo no se seca nada, y tocarla la despierta', async ({ page }) => {
    await conSensor(page);
    await enEnfoque(page);
    await modo(page).tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByRole('heading', { name: 'Pon tu teléfono boca abajo para empezar' })).toBeVisible();
    await voltear(page, 3);
    await voltear(page, 178);
    await saleYVuelve(page, 5 * 60);
    await expect(page.locator('.dim')).toHaveAttribute('data-on', 'true');
    await expect(seca(page)).toHaveCount(0);
    await page.locator('.dim').tap();
    await expect(page.getByRole('alert')).toHaveText('Todavía no terminas');
    await boton(page, 'Volver al enfoque').tap();
    await expect(seca(page)).toHaveCount(0);
  });

  test('se puede empezar sin voltearlo o cancelar, y no deja nada a medias', async ({ page }) => {
    await conSensor(page);
    await enEnfoque(page);
    await modo(page).tap();
    await boton(page, 'Empezar').tap();
    await voltear(page, 0);
    await boton(page, 'Cancelar').tap();
    await expect(boton(page, 'Empezar')).toBeVisible();
    expect(await sesiones(page)).toEqual([]);
    await boton(page, 'Empezar').tap();
    await voltear(page, 0);
    await boton(page, 'Empezar sin voltearlo').tap();
    await expect(hora(page)).toHaveText(/^2[45]:\d\d$/);
  });
});

test.describe('sonido', () => {
  test('suena al empezar, cambia en vivo, calla en pausa y al terminar', async ({ page }) => {
    await enEnfoque(page);
    await expect(boton(page, 'Silencio')).toHaveAttribute('aria-pressed', 'true');
    await boton(page, 'Lluvia').tap();
    expect(await sonando(page)).toBe(0); // elegir no hace ruido
    await boton(page, 'Empezar').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    await expect(page.getByText('Si bloqueas el teléfono el tiempo sigue, pero el sonido puede cortarse.')).toBeVisible();
    for (const otro of ['Olas', 'Río']) {
      await boton(page, otro).tap();
      await expect.poll(() => sonando(page)).toBe(1); // nunca dos a la vez
    }
    await boton(page, 'Pausar').tap();
    await expect.poll(() => sonando(page)).toBe(0);
    await boton(page, 'Seguir').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    await boton(page, 'Silencio').tap();
    await expect.poll(() => sonando(page)).toBe(0);
    await boton(page, 'Lluvia').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    await boton(page, 'Terminar').tap();
    await expect.poll(() => sonando(page)).toBe(0);
  });

  test('si el teléfono lo corta, lo dice y vuelve con un toque sin tocar el tiempo', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Olas').tap();
    await boton(page, 'Empezar').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    // Una llamada, los audífonos o el control de la pantalla bloqueada.
    await page.evaluate(() => (window as unknown as { sonidos: HTMLAudioElement[] }).sonidos.filter((a) => a.loop).forEach((a) => a.pause()));
    await expect(page.getByText('El teléfono detuvo el sonido. El tiempo sigue.')).toBeVisible();
    await expect(hora(page)).toHaveText(/^24:\d\d$/);
    await boton(page, 'Reanudar sonido').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    await expect(boton(page, 'Reanudar sonido')).toHaveCount(0);
  });

  test('al reabrir sin permiso para sonar, ofrece el toque', async ({ page }) => {
    await enEnfoque(page);
    await boton(page, 'Río').tap();
    await boton(page, 'Empezar').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    // iOS exige un toque después de abrir: sin él, play() se rechaza.
    await page.addInitScript(() => {
      const real = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'play')!.value as (this: HTMLMediaElement) => Promise<void>;
      let tocada = false;
      addEventListener('pointerup', () => { tocada = true; }, true);
      HTMLMediaElement.prototype.play = function () { return tocada ? real.call(this) : Promise.reject(new DOMException('toca', 'NotAllowedError')); };
    });
    await page.reload();
    await irAEnfoque(page);
    await expect(boton(page, 'Reanudar sonido')).toBeVisible();
    await boton(page, 'Reanudar sonido').tap();
    await expect.poll(() => sonando(page)).toBe(1);
  });

  test('en el iPhone hay una salida cuando dice que suena y no se oye', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await enEnfoque(page);
    await boton(page, 'Lluvia').tap();
    await boton(page, 'Empezar').tap();
    await expect.poll(() => sonando(page)).toBe(1);
    const antes = await page.evaluate(() => (window as unknown as { sonidos: HTMLAudioElement[] }).sonidos.length);
    await boton(page, '¿No se oye?').tap();
    await expect(page.getByText(/^Lo intenté de nuevo\./)).toBeVisible();
    await expect.poll(() => sonando(page)).toBe(1); // con un reproductor nuevo
    expect(await page.evaluate(() => (window as unknown as { sonidos: HTMLAudioElement[] }).sonidos.length)).toBeGreaterThan(antes);
  });

  test('todo funciona sin conexión, también los sonidos', async ({ page }) => {
    await enEnfoque(page, 'Completa');
    await sinRed(page);
    await page.reload();
    await irAEnfoque(page);
    for (const s of ['Lluvia', 'Olas', 'Río']) {
      await boton(page, s).tap();
      await boton(page, 'Empezar').tap();
      await expect.poll(() => sonando(page), s).toBe(1);
      await page.clock.runFor(61_000);
      await boton(page, 'Terminar').tap();
      await boton(page, 'Listo').tap();
    }
    expect(await sesiones(page)).toHaveLength(3);
  });

  test('si falta el archivo, la sesión empieza igual', async ({ page }) => {
    await page.route('**/audio/**', (r) => r.abort());
    await page.context().route('**/sw.js', (r) => r.abort()); // sin copia guardada
    await enEnfoque(page);
    await boton(page, 'Lluvia').tap();
    await boton(page, 'Empezar').tap();
    await expect(page.getByText('El sonido no arrancó. El tiempo sigue.')).toBeVisible();
    await expect(hora(page)).toHaveText(/^24:\d\d$/);
  });
});

test.describe('rutinas', () => {
  test('va paso a paso, espera a la persona y marca su hábito', async ({ page }) => {
    await enEnfoque(page, 'Completa');
    await boton(page, /^Rutinas guiadas/).tap();
    await boton(page, /^Mañana tranquila/).tap();
    // Los minutos van en la misma línea que su paso.
    const paso = page.locator('.routine-steps > li').first(), [titulo, minutos] = [(await paso.locator('span').first().boundingBox())!, (await paso.locator('.note').boundingBox())!];
    expect(minutos.x).toBeGreaterThan(titulo.x + titulo.width);
    await boton(page, 'Editar').tap();
    await page.getByLabel('Hábito que marca el paso 2').selectOption({ label: 'Leer 15 minutos' });
    await boton(page, 'Guardar').tap();
    await page.setViewportSize({ width: 390, height: 500 });
    await page.evaluate(() => scrollTo(0, 200));
    await boton(page, 'Empezar').tap();
    await expect(page.getByText('Paso 1 de 4')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0); // la sesión se ve desde arriba
    await page.setViewportSize({ width: 430, height: 932 });
    await expect(page.getByRole('heading', { name: 'Toma un vaso de agua' })).toBeVisible();
    await page.clock.runFor(10 * 60_000); // el paso duraba uno
    await expect(hora(page)).toHaveText('0:00');
    await expect(page.getByText('Se cumplió el tiempo. Sigue cuando quieras.')).toBeVisible();
    await boton(page, '+1 min').tap();
    await expect(hora(page)).toHaveText(/^(1:00|0:5\d)$/);
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('heading', { name: 'Estira el cuerpo' })).toBeFocused();
    await page.clock.runFor(60_000);
    await boton(page, 'Hecho').tap();
    await boton(page, 'Saltar').tap();
    await expect(page.getByText('Es el último paso')).toBeVisible();
    await page.clock.runFor(60_000);
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('heading', { name: 'Terminaste «Mañana tranquila»' })).toBeFocused();
    await boton(page, 'Listo').tap();
    await boton(page, /^Rutinas guiadas/).tap();
    await expect(boton(page, /^Mañana tranquila.*Hecha hoy$/)).toBeVisible();
    await page.goBack();
    await irAHoy(page);
    await expect(page.getByRole('checkbox', { name: 'Leer 15 minutos' })).toBeChecked();
    expect(await sesiones(page)).toMatchObject([{ kind: 'routine', title: 'Mañana tranquila' }]);
  });

  test('se crea, se ordena, se quita y se deshace', async ({ page }) => {
    await enEnfoque(page, 'Completa');
    await boton(page, /^Rutinas guiadas/).tap();
    await boton(page, 'Nueva rutina').tap();
    await boton(page, 'Guardar').tap();
    await expect(page.getByText('Escribe un nombre.')).toBeVisible();
    await expect(page.getByText('Escribe al menos un paso.')).toBeVisible();
    await page.getByLabel('Nombre').fill('Antes de dormir');
    await page.getByLabel('Paso 1', { exact: true }).fill('Lavar la taza');
    await boton(page, 'Agregar paso').tap();
    await page.getByLabel('Paso 2', { exact: true }).fill('Apagar pantallas');
    await page.getByLabel('Minutos del paso 2').selectOption('2');
    await boton(page, 'Agregar paso').tap(); // uno vacío no se guarda
    await boton(page, 'Subir el paso 2').tap();
    await expect(page.getByLabel('Paso 1', { exact: true })).toHaveValue('Apagar pantallas');
    await boton(page, 'Guardar').tap();
    await boton(page, /^Antes de dormir/).tap();
    await expect(page.locator('.routine-steps li')).toHaveText(['Apagar pantallas2 min', 'Lavar la taza5 min']);
    await boton(page, 'Editar').tap();
    await boton(page, 'Quitar').tap();
    await expect(boton(page, /^Antes de dormir/)).toHaveCount(0);
    await boton(page, 'Deshacer').tap();
    await expect(boton(page, /^Antes de dormir 2 pasos, 7 min/)).toBeVisible();
    // Un ejemplo también se puede quitar, y no vuelve al recargar.
    await boton(page, /^Bajar el ritmo/).tap();
    await boton(page, 'Editar').tap();
    await boton(page, 'Quitar').tap();
    await expect(boton(page, /^Bajar el ritmo/)).toHaveCount(0);
    await page.reload();
    await irAEnfoque(page);
    await expect(boton(page, 'Rutinas guiadas 3')).toBeVisible();
  });
});

test.describe('Respira', () => {
  test('guía con el texto, dura lo elegido y no deja planta', async ({ page }) => {
    await enEnfoque(page, 'Completa');
    await boton(page, /^Respira/).tap();
    await boton(page, '3 min').tap();
    await page.clock.pauseAt(new Date('2026-12-25T11:00:00-05:00'));
    await boton(page, 'Empezar').tap();
    const guia = page.locator('.breath strong');
    await page.clock.runFor(1000);
    await expect(guia).toHaveText('Inhala');
    await page.clock.runFor(4000);
    await expect(guia).toHaveText('Exhala');
    await page.clock.runFor(6000);
    await expect(guia).toHaveText('Inhala');
    await expect(hora(page)).toHaveText('2:49');
    await page.clock.runFor(170_000);
    await expect(page.getByRole('heading', { name: 'Terminaste 3 min' })).toBeVisible();
    await boton(page, 'Listo').tap();
    await expect.poll(() => sesiones(page)).toMatchObject([{ kind: 'breathe', done_seconds: 180 }]);
    await boton(page, /^Tu invernadero/).tap();
    await expect(page.getByText('Tu primera sesión de enfoque planta la primera.')).toBeVisible();
  });

  test('con movimiento reducido el círculo queda quieto', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await enEnfoque(page);
    await boton(page, /^Respira/).tap();
    await boton(page, 'Empezar').tap();
    const ancho = () => page.locator('.breath > i').evaluate((e) => Math.round(e.getBoundingClientRect().width));
    const antes = await ancho();
    await page.clock.runFor(5000);
    await expect(page.locator('.breath strong')).toHaveText('Exhala');
    expect(await ancho()).toBe(antes);
  });
});

test('el invernadero se mira por mes', async ({ page }) => {
  await enEnfoque(page, 'Completa');
  await boton(page, 'Empezar').tap();
  await page.clock.runFor(26 * 60_000);
  await boton(page, 'Listo').tap();
  await pasaA(page, '2027-01-04T10:00:00-05:00');
  await irAEnfoque(page);
  await boton(page, /^Tu invernadero/).tap();
  await expect(page.getByRole('heading', { name: 'enero de 2027' })).toBeVisible();
  await expect(page.getByText('Nada plantado este mes.')).toBeVisible();
  await expect(boton(page, 'Mes siguiente')).toBeDisabled();
  await boton(page, 'Mes anterior').tap();
  await expect(boton(page, 'Mes anterior')).toBeDisabled();
  await page.locator('.pot').tap();
  await expect(page.getByRole('status').getByText('25 min, viernes, 25 de diciembre')).toBeVisible();
});

test.describe('accesibilidad', () => {
  async function recorre(page: Page, revisa: (donde: string) => Promise<void>) {
    await enEnfoque(page, 'Completa');
    await boton(page, 'Lluvia').tap();
    await revisa('enfoque');
    await boton(page, 'Elegir para qué es').tap();
    await revisa('para qué');
    await boton(page, 'Estudiar francés').tap();
    await page.getByRole('checkbox', { name: 'Sin salir de la app' }).tap();
    await boton(page, 'Empezar').tap();
    await revisa('sesión');
    await saleYVuelve(page, 70);
    await revisa('planta seca');
    await irAHoy(page);
    await revisa('hoy con sesión');
    await irAEnfoque(page);
    await boton(page, 'Terminar').tap();
    await revisa('final');
    await boton(page, 'Todavía no está hecho').tap();
    for (const [fila, donde] of [[/^Respira/, 'respira'], [/^Tu invernadero/, 'invernadero'], [/^Rutinas guiadas/, 'rutinas']] as const) {
      await boton(page, fila).tap();
      await expect(page.locator('.pushed')).toBeVisible();
      if (donde === 'rutinas') await boton(page, /^Entrar en tarea/).tap();
      if (donde === 'invernadero') await page.locator('.pot').tap();
      await revisa(donde);
      if (donde !== 'rutinas') await page.goBack();
    }
    await boton(page, 'Editar').tap();
    await revisa('editor de rutina');
    await boton(page, 'Cerrar').tap();
    await boton(page, 'Empezar').tap();
    await revisa('rutina en curso');
    await boton(page, 'Terminar').tap();
    await boton(page, 'Listo').tap();
    await boton(page, /^Respira/).tap();
    await boton(page, 'Empezar').tap();
    await revisa('respirando');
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
});
