// Fotos de control: node foto.mjs 60 400 …  → out/fotos/NNNN.png
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
const cuadros = process.argv.slice(2).map(Number), browserExecutable = '/opt/pw-browsers/chromium', chromiumOptions = { gl: 'swangle' };
mkdirSync('out/fotos', { recursive: true });
const serveUrl = await bundle({ entryPoint: "src/video.tsx", symlinkPublicDir: true });
const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromiumOptions });
const composition = await selectComposition({ serveUrl, id: 'MinuvoPromo', puppeteerInstance, browserExecutable, chromiumOptions });
let i = 0;
await Promise.all([0, 1].map(async () => {
  while (i < cuadros.length) {
    const frame = cuadros[i++], t = Date.now();
    try { await renderStill({ serveUrl, composition, frame, output: `out/fotos/${String(frame).padStart(4, '0')}.png`, puppeteerInstance, browserExecutable, chromiumOptions, scale: 0.5, timeoutInMilliseconds: 60000 }); console.log(frame, Date.now() - t, 'ms'); } catch (e) { console.log(frame, 'FALLA', String(e.message).slice(0, 300)); }
  }
}));
await puppeteerInstance.close({ silent: true });
