import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { AMBIENTS, HOURS, paletteOf, toneOf } from '../src/domain/index.ts';
import { ambiente, agregar, boton, energia, brote, escribeLaMia, irA, irAHoy, pasaA, primeraAccion, reloj, sinCortes, sinFallas, sinRed } from './ayuda.ts';

const HORA = { dawn: '06:30', morning: '10:00', afternoon: '14:00', dusk: '18:00', night: '21:30' };
const paleta = (page: Page) => page.locator('html').getAttribute('data-palette');
const escena = (page: Page) => page.locator('main .scene');
const franja = (page: Page) => page.locator('meta[name=theme-color]').getAttribute('content');

test.describe('ambientes', () => {
  test('«Luz del Día» viene puesta y cambia sola con la hora, sin cerrar la app', async ({ page, context }) => {
    await reloj(context, '2026-12-25T07:59:40-05:00');
    await page.goto('./');
    await expect.poll(() => paleta(page)).toBe('dawn');
    const amanecer = await franja(page);
    await page.clock.runFor(30_000);
    await expect.poll(() => paleta(page)).toBe('morning');
    await expect.poll(() => franja(page)).not.toBe(amanecer); // la franja del teléfono acompaña
    for (const [hora, cual] of [['12:30', 'afternoon'], ['18:15', 'dusk'], ['19:05', 'night'], ['23:50', 'night']]) {
      await pasaA(page, `2026-12-25T${hora}:00-05:00`);
      await expect.poll(() => paleta(page)).toBe(cual);
    }
    await expect(page.locator('html')).toHaveAttribute('data-tone', 'dark');
  });

  test('se elige en un toque, se recuerda y abre ya pintada, también sin internet', async ({ page, context }) => {
    await reloj(context);
    await primeraAccion(page);
    await irA(page, /^Apariencia/);
    for (const [nombre, cual] of [['Lino y Terracota', 'linen'], ['Café y Crema', 'cafe'], ['Bosque Sereno', 'forest'], ['Papel y Tinta', 'ink'], ['Noche Ciruela', 'plum']] as const) {
      await boton(page, new RegExp(`^${nombre}`)).tap();
      await expect(boton(page, new RegExp(`^${nombre}`))).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => paleta(page)).toBe(cual);
    }
    await boton(page, /^Estanque Sereno/).tap();
    await irAHoy(page);
    await expect(escena(page)).toHaveAttribute('data-scene', 'pond');
    await sinRed(page);
    await page.reload();
    await expect(escena(page)).toHaveAttribute('data-scene', 'pond');
    expect(await paleta(page)).toBe('plum');
  });

  for (const [width, height, donde] of [[430, 932, 'iPhone'], [1100, 820, 'tableta']] as const) {
    test(`cada ambiente se lee en Hoy, Enfoque y Apariencia (${donde})`, async ({ browser }) => {
      test.slow();
      for (const palette of [...HOURS, ...AMBIENTS.slice(1).map((a) => paletteOf(a, '12:00'))]) {
        const hora = palette in HORA ? HORA[palette as keyof typeof HORA] : '10:00';
        const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', storageState: 'node_modules/.cache/plus.json' });
        await reloj(context, `2026-12-25T${hora}:00-05:00`);
        const page = await context.newPage();
        await ambiente(page, palette, toneOf(palette));
        await page.goto('./');
        await escribeLaMia(page, 'Leer un cuento');
        await agregar(page, 'Dibujar algo');
        const revisa = async (pantalla: string) => {
          expect(await paleta(page)).toBe(palette); // que de verdad se esté mirando ese
          await page.waitForTimeout(150);
          const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
          expect(violations.flatMap((v) => v.nodes.map((n) => n.html)), `${palette}, ${pantalla}`).toEqual([]);
          await sinCortes(page, `${palette}, ${pantalla}`);
        };
        await revisa('Hoy');
        await page.getByRole('navigation').getByRole('button', { name: 'Enfoque' }).tap();
        await revisa('Enfoque');
        await irA(page, /^Apariencia/);
        await revisa('Apariencia');
        await context.close();
      }
    });
  }
});

test.describe('escenas', () => {
  test.beforeEach(({ context }) => reloj(context));

  test('se enciende con lo que haces, y vuelve si lo deshaces', async ({ page }) => {
    await page.goto('./');
    await expect(escena(page)).toHaveAttribute('data-lit', '0');
    await escribeLaMia(page, 'Leer un cuento');
    for (const x of ['Dibujar algo', 'Regar las plantas']) await agregar(page, x);
    await energia(page, 'Alta');
    await expect(escena(page)).toHaveAttribute('data-lit', '0');
    await boton(page, 'Hecho').tap();
    await expect(escena(page)).toHaveAttribute('data-lit', '3'); // una de tres
    await expect(page.locator('.scene .lit[data-on]')).toHaveCount(3);
    await expect(page.locator('.petals')).toHaveCount(0);
    await boton(page, 'Hecho').tap();
    await boton(page, 'Hecho').tap();
    await expect(escena(page)).toHaveAttribute('data-lit', '8');
    await expect(page.locator('.petals')).toHaveCount(1); // el día completo se celebra
    await expect(page.getByRole('status').getByText('Con esto tu día ya cuenta')).toBeVisible();
    await boton(page, 'Deshacer').tap();
    await expect(escena(page)).toHaveAttribute('data-lit', '5');
  });

  test('celebra cuando la semana sube, sin volver a cero por un día en blanco', async ({ page }) => {
    await primeraAccion(page);
    await pasaA(page, '2026-12-26T10:00:00-05:00');
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('status').getByText('Con esto tu día ya cuenta')).toBeVisible(); // van dos: todavía no
    await pasaA(page, '2026-12-28T10:00:00-05:00'); // el 27 quedó en blanco
    await boton(page, 'Hecho').tap();
    await expect(page.getByRole('status').getByText('Van 3 de tus últimos 7 días')).toBeVisible();
    await expect(page.locator('.petals')).toHaveCount(1);
  });

  test('las cuatro se ven bien y son decorativas', async ({ page }) => {
    await primeraAccion(page);
    for (const [nombre, id] of [['Invernadero de Luz', 'greenhouse'], ['Estanque Sereno', 'pond'], ['Cielo Nocturno', 'night'], ['Bosque de Niebla', 'forest']] as const) {
      await irA(page, /^Apariencia/);
      await boton(page, nombre).tap();
      await irAHoy(page);
      await expect(escena(page)).toHaveAttribute('data-scene', id);
      await expect(page.locator('.scene-art')).toHaveAttribute('aria-hidden', 'true');
      await sinFallas(page, id);
      await sinCortes(page, id);
    }
  });
});

test.describe('movimiento', () => {
  test('con movimiento reducido no hay rebotes, confeti, profundidad ni transiciones', async ({ page, context }) => {
    await reloj(context);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    let transiciones = 0;
    await page.exposeFunction('contar', () => { transiciones++; });
    await page.addInitScript(() => {
      const real = document.startViewTransition?.bind(document);
      if (real) document.startViewTransition = ((f: () => void) => { void (window as unknown as { contar: () => void }).contar(); return real(f); }) as typeof document.startViewTransition;
    });
    await primeraAccion(page);
    await irAHoy(page);
    await agregar(page, 'Dibujar algo');
    await boton(page, 'Seguir un poco').tap();
    await boton(page, 'Hecho').tap();
    expect(transiciones).toBe(0);
    const quietos = await page.evaluate(() => [...document.querySelectorAll('.scene *, .btn, .segment, .thumb, .brote *')]
      .filter((e) => { const s = getComputedStyle(e); return (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.05) || parseFloat(s.transitionDuration) > 0.05; }).map((e) => e.getAttribute('class')));
    expect(quietos).toEqual([]);
    await expect(brote(page)).toBeVisible();
  });

  test('un toque no espera a que termine la transición, y el foco llega a la hoja', async ({ page, context }) => {
    await reloj(context);
    await primeraAccion(page);
    const pestana = (name: string) => page.getByRole('navigation').getByRole('button', { name });
    await page.evaluate(() => { // cuatro toques seguidos, más rápido que cualquier animación
      const barra = document.querySelectorAll<HTMLButtonElement>('.tab');
      for (const n of [1, 2, 3, 4]) barra[n]!.click();
    });
    await expect(pestana('Más')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Más');
    await irAHoy(page);
    await page.getByRole('banner').getByRole('button', { name: 'Agregar' }).tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    expect(await page.evaluate(() => document.querySelector('dialog')?.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(page.locator('html')).not.toHaveAttribute('data-move'); // al terminar no queda rastro
  });
});
