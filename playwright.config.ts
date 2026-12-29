import { defineConfig } from '@playwright/test';

const PORT = 4173;
const CLOUD = 54321;
/** La misma app con los enlaces de Hotmart puestos. En la otra faltan, como recién instalada. */
const SALE = 4174;
const SITE = 4175;
/** La app de App Store y Google Play, con un teléfono de mentira (`e2e/bolsillo.ts`). */
const STORE = 4176;
const asked = process.argv.slice(3).filter((a) => !a.startsWith('-'));
const wants = (name: string) => !asked.length || asked.some((a) => new RegExp(`\\b${name}\\b`).test(a));
const env = { CLOUD_URL: `http://localhost:${CLOUD}`, CLOUD_KEY: 'sb_publishable_local', LAUNCH: '{"year":"","month":""}' };
/** Lo que prueba el plan gratis, la compra o la entrada. Las demás corren con Plus, para poder abrirlo todo. */
const FREE = /(cobro|entrada|legal|promesas|regalo|sitio|tienda)\.spec\.ts$/;
/** Corre sobre la compilación real, con su service worker y los encabezados del hosting. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 2,
  /** De vez en cuando Playwright cierra antes de terminar de copiar el teléfono con Plus, y la prueba arranca sin él. La lista lo muestra como «flaky»; no tapa una falla de verdad. */
  retries: 1,
  reporter: [['list']],
  globalSetup: './e2e/plus.ts',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    channel: process.env['CI'] ? undefined : 'chrome',
    viewport: { width: 430, height: 932 },
    hasTouch: true,
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'plus', testIgnore: FREE, use: { storageState: 'node_modules/.cache/plus.json' } },
    { name: 'gratis', testMatch: FREE },
  ],
  webServer: [
    { command: `npm run build && node scripts/serve.mjs ${PORT}`, port: PORT, reuseExistingServer: false, env },
    ...(wants('cobro') ? [{
      command: `npx vite build --outDir node_modules/.cache/venta --emptyOutDir && node scripts/serve.mjs ${SALE} node_modules/.cache/venta`,
      port: SALE, reuseExistingServer: false, env: { ...env, LAUNCH: JSON.stringify({ year: 'https://pay.hotmart.com/prueba?off=anual', month: 'https://pay.hotmart.com/prueba?off=mensual' }) },
    }] : []),
    ...(wants('sitio') ? [{ command: `npm run web && node scripts/serve.mjs ${SITE} web/dist`, port: SITE, reuseExistingServer: false }] : []),
    ...(wants('tienda') ? [{
      command: `npx vite build --outDir node_modules/.cache/tienda --emptyOutDir && node scripts/serve.mjs ${STORE} node_modules/.cache/tienda`,
      port: STORE, reuseExistingServer: false, env: { ...env, STORE: '1', SHOP: '{"ios":"appl_prueba","android":"goog_prueba"}' },
    }] : []),
    // Las demás corren sin nube, como un teléfono sin cuenta.
    ...(wants('sync') || wants('cobro') || wants('conectores') || wants('entrada') || wants('legal') || wants('admin') || wants('grupo') || wants('tienda') ? [{ command: `node scripts/cloud.mjs ${CLOUD}`, url: `http://localhost:${CLOUD}/_ready`, reuseExistingServer: false, timeout: 180_000, gracefulShutdown: { signal: 'SIGTERM' as const, timeout: 5000 } }] : []),
  ],
});
