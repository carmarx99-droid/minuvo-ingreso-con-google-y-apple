import AxeBuilder from '@axe-core/playwright';
import { expect, type BrowserContext, type Page } from '@playwright/test';

export const boton = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
export const brote = (page: Page) => page.locator('.companion-figure .brote');
/** Desliza el ánimo del cierre, de 1 a 5. En el medio, donde espera el punto, basta con tocarlo. */
export const animo = (page: Page, n: number) => (n === 3 ? page.getByLabel('Tu ánimo hoy').tap() : page.getByLabel('Tu ánimo hoy').fill(String(n)));
/** Terminó de pasar de una pantalla a otra. */
export const quieta = (page: Page) => expect(page.locator('html')).not.toHaveAttribute('data-move');
/** Pinta con ese ambiente, sin pasar por Apariencia: lo que se revisa es cómo se ve. */
export const ambiente = (page: Page, palette: string, tone: 'light' | 'dark') => page.addInitScript(([p, t]) => {
  // Desde `document`: cuando esto corre, la página todavía no tiene su raíz definitiva.
  new MutationObserver(() => {
    const root = document.documentElement;
    if (root.dataset.palette && root.dataset.palette !== p) Object.assign(root.dataset, { palette: p, tone: t });
  }).observe(document, { attributes: true, attributeFilter: ['data-palette'], subtree: true });
}, [palette, tone] as const);

/** Las pruebas no dependen de la hora en que se corren. Hoy es viernes 25, a las 10. */
export const reloj = async (context: BrowserContext, hora = '2026-12-25T10:00:00-05:00', sensible = false) => {
  await sinEntrada(context, sensible);
  await context.clock.install({ time: new Date(hora) });
};
/**
 * Como quien ya pasó por la bienvenida: abre en Hoy. La entrada se prueba en `entrada.spec.ts`.
 * También ya respondió si guarda lo sensible en su cuenta; preguntarlo se prueba en `legal.spec.ts`.
 */
export const sinEntrada = (context: BrowserContext, sensible = false) => context.addInitScript((on) => {
  if (localStorage.getItem('app.entry') === null) localStorage.setItem('app.entry', '{"done":true}');
  if (localStorage.getItem('app.sensitive') === null) localStorage.setItem('app.sensitive', JSON.stringify({ on, sent: false }));
}, sensible);
export async function pasaA(page: Page, hora: string) {
  await page.waitForTimeout(200); // una persona no cierra la app en el mismo instante del toque
  await page.clock.setSystemTime(new Date(hora));
  await page.reload();
  await expect(page.getByRole('main')).toBeVisible();
}

/** De noche el cierre espera debajo de la acción. */
export const abreCierre = async (page: Page) => {
  await boton(page, /^Cierre del día/).tap();
  await expect(page.locator('.focus[data-phase=form]')).toBeVisible();
};
export async function primeraAccion(page: Page) {
  await page.goto('./');
  await boton(page, 'Bajar el ruido').tap();
  await boton(page, 'Empezar (2 min)').tap();
  await boton(page, 'Hecho').tap();
  await boton(page, 'Sí, repetir').tap();
  await expect(page.getByRole('heading', { name: 'Listo por hoy' })).toBeVisible();
}
/** Desde Hoy vacío. */
export async function escribeLaMia(page: Page, titulo: string, revisa?: () => Promise<void>) {
  await boton(page, 'Crear').tap();
  await boton(page, 'Escribir la mía').tap();
  await page.getByLabel('¿Qué quieres hacer?').fill(titulo);
  await revisa?.();
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
}
export async function agregar(page: Page, titulo: string) {
  await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
  await page.getByLabel('¿Qué quieres hacer?').fill(titulo);
  await boton(page, 'Guardar').tap();
  await expect(page.getByRole('dialog')).toBeHidden();
}
export async function sinRed(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    // Listo cuando la página ya está servida por él.
    if (!navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 500));
  });
  await page.context().setOffline(true);
}

/** Abre una pantalla de Más: `irA(page, /^Apariencia/)`. */
export async function irA(page: Page, fila: string | RegExp) {
  await page.getByRole('navigation').getByRole('button', { name: 'Más' }).tap();
  await boton(page, fila).tap();
  await quieta(page);
}
export async function irAHoy(page: Page) {
  await page.getByRole('navigation').getByRole('button', { name: 'Hoy' }).tap();
  await quieta(page);
}
export async function irAEnfoque(page: Page) {
  await page.getByRole('navigation').getByRole('button', { name: /^Enfoque/ }).tap();
  await quieta(page);
}

/** Cero fallas de accesibilidad automáticas y ningún control más chico que un dedo. */
export async function sinFallas(page: Page, donde: string) {
  await page.waitForTimeout(350);
  const { violations, incomplete } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`), donde).toEqual([]);
  // Un texto del mismo color que su fondo es invisible, y axe lo deja «por revisar» en vez de fallar.
  const invisibles = incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes)
    .filter((n) => n.any.some((a) => (a.data as { messageKey?: string } | null)?.messageKey === 'equalRatio')).map((n) => n.html);
  expect(invisibles, donde).toEqual([]);
  // Un enlace dentro de una frase mide lo que su renglón; la norma lo permite.
  const chicos = await page.evaluate(() => [...document.querySelectorAll('button,input,select,textarea,a[href]')]
    .filter((e) => !(e.tagName === 'A' && getComputedStyle(e).display === 'inline'))
    .map((e) => ({ r: e.getBoundingClientRect(), n: e.getAttribute('aria-label') ?? e.textContent }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44)).map(({ r, n }) => `${n} ${r.width}x${r.height}`));
  expect(chicos, donde).toEqual([]);
}
export async function letraGrande(page: Page, width: number) {
  await page.setViewportSize({ width, height: 800 });
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
}
export async function sinCortes(page: Page, donde: string) {
  const cortes = await page.evaluate(() => {
    const ancho = document.documentElement.scrollWidth - innerWidth;
    const hoja = document.querySelector('dialog[open]');
    const fuera = [...document.querySelectorAll('button,h1,h2,h3,p,span,label')]
      .filter((e) => getComputedStyle(e).display !== 'inline' && !e.classList.contains('sr-only') && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent);
    if (hoja && hoja.scrollWidth > hoja.clientWidth) fuera.push('la hoja se desplaza de lado');
    return ancho > 0 ? [`desborda ${ancho}`, ...fuera] : fuera;
  });
  expect(cortes, donde).toEqual([]);
}
export async function irACrecer(page: Page) {
  await page.getByRole('navigation').getByRole('button', { name: /^Crecer/ }).tap();
  await quieta(page);
}
export async function irAProgreso(page: Page) {
  await page.getByRole('navigation').getByRole('button', { name: 'Progreso' }).tap();
  await quieta(page);
}
/** Lee la base del teléfono, para comprobar lo guardado y no solo lo que se ve. */
export const guardado = <T>(page: Page, tabla: string) => page.evaluate((t) => new Promise<unknown[]>((ok, mal) => {
  const abrir = indexedDB.open('app');
  abrir.onerror = () => mal(new Error('sin base'));
  abrir.onsuccess = () => {
    const todo = abrir.result.transaction(t).objectStore(t).getAll();
    todo.onsuccess = () => { abrir.result.close(); ok(todo.result as unknown[]); };
  };
}), tabla) as Promise<T[]>;
/** Pone la batería de Hoy en una energía y la confirma. */
export async function energia(page: Page, cual: 'Baja' | 'Media' | 'Alta') {
  const bateria = page.getByRole('slider', { name: '¿Cómo andas de energía?' });
  await bateria.fill({ Baja: '10', Media: '50', Alta: '90' }[cual]);
  await bateria.press('Enter');
  // Si algo cambia de día, primero se muestra y hay que confirmar.
  const confirmar = page.getByRole('button', { name: 'Confirmar' });
  if (await confirmar.isVisible()) await confirmar.tap();
}

/** Lo que ve la página cuando la persona sale de la app o bloquea el teléfono. */
export const visible = (page: Page, si: boolean) => page.evaluate((v) => {
  Object.defineProperty(document, 'hidden', { value: !v, configurable: true });
  Object.defineProperty(document, 'visibilityState', { value: v ? 'visible' : 'hidden', configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}, si);
export async function saleYVuelve(page: Page, segundos: number) {
  await visible(page, false);
  await page.clock.runFor(segundos * 1000);
  await visible(page, true);
}
