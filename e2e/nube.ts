import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { boton, irA, reloj } from './ayuda.ts';

/** Lo que comparten las pruebas con cuenta. La nube es la de `scripts/cloud.mjs`. */
export const NUBE = 'http://localhost:54321';
export const CLAVE = 'sb_publishable_local';
/** En la nube local, las cuentas de plus.test nacen con Plus. */
export const correoNuevo = () => `${randomUUID().slice(0, 8)}@plus.test`;
export const correoGratis = () => `${randomUUID().slice(0, 8)}@ejemplo.test`;

/** Un teléfono aparte: su propia base, su propia sesión. */
export async function telefono(browser: Browser, direccion = test.info().project.use.baseURL!): Promise<Page> {
  const context = await browser.newContext({ baseURL: direccion, viewport: { width: 430, height: 932 }, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota' });
  await reloj(context, undefined, true);
  return context.newPage();
}
/** El código del último correo; `antes` evita leer uno anterior. */
export async function codigo(correo: string, antes = ''): Promise<string> {
  let actual = '';
  await expect.poll(async () => {
    const texto = await (await fetch(`${NUBE}/_mail?to=${correo}`)).text();
    return (actual = />(\d{6})</.exec(texto)?.[1] ?? '');
  }).not.toBe(antes);
  return actual;
}
/** Marca lo que hace falta para crear una cuenta. */
export async function autoriza(page: Page, seguir: string) {
  const hoja = page.getByRole('dialog');
  await hoja.getByLabel(/Tengo 18 años o más/).check();
  await hoja.getByLabel(/Autorizo el tratamiento de mis datos/).check();
  await hoja.getByRole('button', { name: seguir }).tap();
}
export async function pideCodigo(page: Page, correo: string) {
  await conCorreo(page);
  const antes = await fetch(`${NUBE}/_mail?to=${correo}`).then((r) => r.text()).then((t) => />(\d{6})</.exec(t)?.[1] ?? '');
  await page.getByLabel('Tu correo').fill(correo);
  await boton(page, 'Enviar código').tap();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
  return codigo(correo, antes);
}
/** Llega hasta donde se escribe el correo, desde Cuenta o la bienvenida. */
export async function conCorreo(page: Page) {
  if (await page.getByLabel('Tu correo').isVisible()) return;
  if (!(await page.getByLabel(/Tengo 18 años o más/).isVisible())) await boton(page, 'Continuar con correo').tap();
  await expect(page.getByLabel('Tu correo').or(page.getByLabel(/Tengo 18 años o más/)).first()).toBeVisible();
  if (!(await page.getByLabel('Tu correo').isVisible())) await autoriza(page, 'Continuar con correo');
}
export async function entra(page: Page, correo: string) {
  await page.getByLabel('Código').fill(await pideCodigo(page, correo));
  await boton(page, 'Entrar').tap();
}
export const alDia = (page: Page) => expect(page.getByText('Al día', { exact: true })).toBeVisible();
export async function creaCuenta(page: Page, correo: string) {
  await irA(page, /^Cuenta/);
  await entra(page, correo);
  await alDia(page);
}
/** Un teléfono sin nada, desde Más. Con la entrada delante, en `entrada.spec.ts`. */
export async function entraDeNuevo(page: Page, correo: string) {
  await page.goto('./');
  await creaCuenta(page, correo);
}
