// Genera los PNG de instalación, y los de la app de iPhone. Los de Android son dibujos en android/app/src/main/res/drawable. Uso: node scripts/icons.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const LEAF = 'M0 0C3-11 14-15 24-12 22-2 12 4 0 0Z';
const figure = `
  <path d="M50 56V38" stroke="#4F9E70" stroke-width="4" stroke-linecap="round"/>
  <path d="${LEAF}" fill="#4F9E70" transform="translate(50 38) scale(-1 1)"/>
  <path d="${LEAF}" fill="#4F9E70" transform="translate(50 38)"/>
  <path d="M50 46c21 0 32 14 32 30S69 101 50 101 18 92 18 76s11-30 32-30Z" fill="#A9D9B4"/>
  <path d="M38 72v3.5M62 72v3.5" stroke="#16302A" stroke-width="5.6" stroke-linecap="round"/>
  <path d="M43 82q7 7.5 14 0" stroke="#16302A" stroke-width="3" stroke-linecap="round" fill="none"/>`;
/** scale: cuánto ocupa la figura. Los iconos «maskable» necesitan margen: Android recorta los bordes. */
const page = (size, scale, background = '#F4F6F8') => {
  const w = size * scale;
  return `<body style="margin:0;background:${background};width:${size}px;height:${size}px;display:grid;place-items:center">
    <svg viewBox="14 20 72 84" width="${w}" height="${(w * 84) / 72}">${figure}</svg></body>`;
};
mkdirSync('public/icons', { recursive: true });
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
for (const [name, size, scale] of [['icon-192', 192, 0.62], ['icon-512', 512, 0.62], ['maskable-512', 512, 0.5], ['apple-touch-icon', 180, 0.6]]) {
  const tab = await browser.newPage({ viewport: { width: size, height: size } });
  await tab.setContent(page(size, scale));
  await tab.screenshot({ path: `public/icons/${name}.png` });
  await tab.close();
}
const ios = 'ios/App/App/Assets.xcassets';
/** @type {[string, number, number, string][]} El ícono va sin transparencia, como pide Apple; la portada, con ella. */
const phone = [['AppIcon.appiconset/icono', 1024, 0.62, '#F4F6F8'], ...[1, 2, 3].map((n) => /** @type {[string, number, number, string]} */ ([`Splash.imageset/brote@${n}x`, 220 * n, 0.62, 'transparent']))];
for (const [name, size, scale, background] of phone) {
  const tab = await browser.newPage({ viewport: { width: size, height: size } });
  await tab.setContent(page(size, scale, background));
  await tab.screenshot({ path: `${ios}/${name}.png`, omitBackground: background === 'transparent' });
  await tab.close();
}
await browser.close();
