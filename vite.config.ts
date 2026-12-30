import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { APP_DESCRIPTION, APP_NAME } from './src/config/brand.ts';
import { CLOUD_KEY, CLOUD_URL } from './src/config/cloud.ts';
import { LAUNCH } from './src/config/launch.ts';
import { payUrl, type Launch } from './src/domain/launch.ts';
import { linkTo } from './src/domain/links.ts';
import { es } from './src/i18n/es.ts';
import { legalPage, notFoundPage, PAGES } from './src/legal/page.tsx';

/** Lleva la marca al HTML, donde no se puede importar una constante. */
const brand = (): Plugin => ({
  name: 'brand',
  transformIndexHtml: (html) =>
    html.replaceAll('%APP_NAME%', APP_NAME).replaceAll('%APP_DESCRIPTION%', APP_DESCRIPTION),
});

/** Las pruebas de navegador usan un servidor local en lugar del real. */
const cloud = { url: process.env['CLOUD_URL'] ?? CLOUD_URL, key: process.env['CLOUD_KEY'] ?? CLOUD_KEY };
const launch: Launch = { ...LAUNCH, ...(JSON.parse(process.env['LAUNCH'] ?? '{}') as Partial<Launch>) };
for (const plan of ['year', 'month', 'founder'] as const)
  if (launch[plan] && !payUrl(launch[plan])) throw new Error(`launch.ts, ${plan}: el enlace de pago debe ser de Hotmart y empezar por https://`);
const role = /^eyJ[\w-]+\.([\w-]+)\./.exec(cloud.key)?.[1];
if (cloud.key.startsWith('sb_secret_') || (role && Buffer.from(role, 'base64url').toString().includes('service_role')))
  throw new Error('Esa clave de Supabase es secreta: nunca va en la app. Usa la que empieza por sb_publishable_.');
/** El navegador solo puede hablar con esta página y con la nube. */
const headers = (): Plugin => ({
  name: 'headers',
  generateBundle() {
    const text = readFileSync(new URL('./src/config/_headers', import.meta.url), 'utf8');
    this.emitFile({ type: 'asset', fileName: '_headers', source: text.replaceAll('%CONNECT%', ["'self'", cloud.url].filter(Boolean).join(' ')) });
  },
});

/** La política y los términos, como páginas propias: Google, Hotmart y cualquiera las puede abrir sin la app. */
const legal = (): Plugin => ({
  name: 'legal',
  generateBundle() {
    const read = (f: string) => readFileSync(new URL(f, import.meta.url), 'utf8');
    const page = (fileName: string, source: string) => { this.emitFile({ type: 'asset', fileName, source }); };
    for (const [fileName, doc] of Object.entries(PAGES)) page(fileName, legalPage(doc, launch.owner));
    page('404.html', notFoundPage('/legal.css'));
    page('legal.css', read('./src/ui/tokens.css') + read('./src/legal/legal.css') + read('./src/legal/page.css'));
    page('legal.js', read('./src/legal/fill.js').replace("'%CLOUD%'", JSON.stringify(cloud)));
  },
});

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const built = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Bogota' }).format(new Date());

/** La app de las tiendas lleva sus propios límites en la página, porque dentro del teléfono no hay un servidor que ponga encabezados. */
const here = "'self' capacitor://localhost https://localhost"; // el iPhone sirve la app desde capacitor://, y Android desde https://
const limits = (): Plugin => ({
  name: 'limits',
  resolveId: (id) => (id === 'virtual:pwa-register' ? '\0sin-pwa' : null),
  load: (id) => (id === '\0sin-pwa' ? 'export const registerSW = () => undefined;' : null),
  transformIndexHtml: (html) => html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="default-src ${here}; connect-src ${here} ${cloud.url}; img-src ${here} data: blob:; media-src ${here} blob:; object-src 'none'; base-uri 'none'; form-action 'none'" />`),
});

/** La app de App Store y Google Play (`npm run build:tienda`): sin Hotmart, sin página propia y sin service worker, que ahí no hacen falta. */
const store = process.env['STORE'] === '1';

export default defineConfig({
  base: './',
  ...(store ? { build: { outDir: 'dist-tienda' } } : {}),
  define: { __STORE__: JSON.stringify(store), __SHOP__: process.env['SHOP'] ?? '{}', __BUILD__: JSON.stringify(`${version}, del ${built}`), __CLOUD__: JSON.stringify(cloud), __LAUNCH__: JSON.stringify(store ? { ...launch, year: '', month: '', founder: '', founder_price: 0 } : launch) },
  plugins: [
    react(),
    brand(),
    ...(store ? [limits()] : [headers(), legal(), VitePWA({
      registerType: 'prompt', // la versión nueva entra al volver a abrir, nunca a mitad de uso
      injectRegister: false,
      manifest: {
        id: './',
        name: APP_NAME,
        short_name: APP_NAME,
        description: APP_DESCRIPTION,
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#F2F7F5',
        theme_color: '#CBE7F3',
        // Los de mantener presionado el ícono en Android. Son los mismos enlaces de Conectores.
        shortcuts: (['add', 'focus', 'quick2'] as const).map((kind) => ({ name: es.connectors.shortcuts.links[kind][0], url: linkTo[kind]('./') })),
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,webmanifest,m4a,woff2}'], navigateFallback: 'index.html', globIgnores: ['404.html'] }, // la de «no existe» responde 404: guardarla rompería la instalación
    })]),
  ],
  test: { include: ['src/**/*.test.{ts,tsx}', 'supabase/**/*.test.ts', 'web/*.test.tsx'] },
});
