import { chromium } from '/home/user/minuvo-ingreso-con-google-y-apple/node_modules/@playwright/test/index.mjs';
import { reloj } from '/home/user/minuvo-ingreso-con-google-y-apple/e2e/ayuda.ts';
const S = process.argv[2]; const b = await chromium.launch();
for (const [n, h] of [['app-nav', 716], ['app-sola', 794]] as const) { // teléfono recién estrenado, sin cuenta ni datos
  const c = await b.newContext({ baseURL: 'http://localhost:4173/', viewport: { width: 390, height: h }, deviceScaleFactor: 2, hasTouch: true, locale: 'es-CO', timezoneId: 'America/Bogota', colorScheme: 'light' });
  await c.route(/54321/, (r) => r.abort()); await reloj(c, '2027-01-08T10:00:00-05:00'); const p = await c.newPage(); await p.goto('./'); await p.waitForTimeout(2500); await p.screenshot({ path: `${S}/m/${n}.png` }); await c.close(); }
await b.close();
