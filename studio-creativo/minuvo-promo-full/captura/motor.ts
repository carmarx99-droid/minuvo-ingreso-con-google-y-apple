/** Graba la app real cuadro a cuadro: todo corre LENTO veces más despacio y se acomoda a 30 fps. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Browser, type BrowserContextOptions, type Locator, type Page } from '@playwright/test';
import { reloj } from '../../../e2e/ayuda.ts';
import { historial, llenar } from '../../../e2e/progreso-datos.ts';

export const SALE = join(import.meta.dirname, '../public/app');
const TMP = join(import.meta.dirname, '../.cache/cuadros');
mkdirSync(SALE, { recursive: true });
const LENTO = 5;
export const abre = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
export async function telefono(br: Browser, o: BrowserContextOptions & { hora?: string; plus?: boolean } = {}) {
  const { hora, plus = true, ...resto } = o;
  const c = await br.newContext({ baseURL: 'http://localhost:4188/', viewport: { width: 400, height: 860 }, deviceScaleFactor: 2.25, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', colorScheme: 'light', serviceWorkers: 'block', ...resto });
  await reloj(c, hora, true);
  await c.addInitScript(() => {
    const w = window as unknown as { lento?: number; setTimeout: (f: () => void, d?: number) => number };
    const s = w.setTimeout.bind(window);
    w.setTimeout = (f, d = 0) => s(f, d * (w.lento ?? 1));
  });
  const p = await c.newPage();
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => { console.log('error en la app:', e.message); });
  await p.goto('./');
  await p.waitForTimeout(500);
  if (plus) {
    await p.evaluate(() => new Promise<void>((ok) => {
      const a = indexedDB.open('app');
      a.onsuccess = () => {
        const tx = a.result.transaction('meta', 'readwrite');
        tx.objectStore('meta').put({ key: 'plan', value: { source: 'manual', kind: 'one_time', state: 'active', valid_until: null, renews_at: null } });
        tx.oncomplete = () => { a.result.close(); ok(); };
      };
    }));
    await p.reload();
    await p.waitForTimeout(400);
  }
  return p;
}
export async function conDatos(p: Page, desde = '2026-01-20') { await llenar(p, historial(desde)); await p.waitForTimeout(900); }
export const arriba = (p: Page, y = 0) => p.evaluate((v) => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, v); }, y);
export async function foto(p: Page, n: string, espera = 700) { await p.waitForTimeout(espera); await p.screenshot({ path: `${SALE}/${n}.png` }); console.log('foto', n); }
/** `toca` deja anotado dónde y cuándo cayó el dedo, para el sonido y la marca. */
export interface Graba { ya: (ms: number) => Promise<void>; toca: (l: Locator, despues?: number) => Promise<void> }
export async function clip(p: Page, n: string, f: (g: Graba) => Promise<void>) {
  const dir = join(TMP, n);
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / LENTO });
  await p.evaluate((l) => { (window as unknown as { lento: number }).lento = l; }, LENTO);
  const cuadros: [number, string][] = [], toques: [number, number, number][] = [];
  const t0 = Date.now(), t = () => (Date.now() - t0) / LENTO / 1000;
  let sigue = true;
  const camara = (async () => {
    while (sigue) {
      const at = t(), { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true });
      const a = `${String(cuadros.length).padStart(5, '0')}.jpg`;
      writeFileSync(join(dir, a), Buffer.from(data, 'base64')); cuadros.push([at, a]);
    }
  })();
  const ya = (ms: number) => p.waitForTimeout(ms * LENTO);
  const toca = async (l: Locator, despues = 500) => {
    const [x, y] = await l.evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] as const; });
    toques.push([t(), x / 400, y / 860]); await l.evaluate((e) => { (e as HTMLElement).click(); }); await ya(despues);
  };
  await ya(200);
  try { await f({ ya, toca }); } catch (e) { console.log(n, 'FALLA', (e as Error).message.split('\n').slice(0, 5).join(' | ')); await p.screenshot({ path: join(TMP, `${n}-falla.png`) }); }
  const dura = t(); sigue = false; await camara;
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
  await p.evaluate(() => { (window as unknown as { lento: number }).lento = 1; });
  writeFileSync(join(dir, 'l.txt'), cuadros.map(([at, a], i) => `file '${a}'\nduration ${Math.max(0.001, (cuadros[i + 1]?.[0] ?? dura) - at).toFixed(4)}`).join('\n') + `\nfile '${cuadros.at(-1)![1]}'\n`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'l.txt'), '-vf', 'fps=30,scale=900:1934,setsar=1', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', '-g', '15', '-pix_fmt', 'yuv420p', `${SALE}/${n}.mp4`]);
  writeFileSync(`${SALE}/${n}.json`, JSON.stringify({ dura, toques }));
  console.log('clip', n, dura.toFixed(2), 's', (cuadros.length / dura).toFixed(0), 'fps');
}
