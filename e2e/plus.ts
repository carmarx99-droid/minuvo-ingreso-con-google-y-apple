import { chromium, type FullConfig } from '@playwright/test';

/** Un teléfono recién instalado y con Plus, para no comprar en cada prueba. Todo lo demás queda vacío, como el primer día. */
export default async function plus(config: FullConfig) {
  const { baseURL = '', channel } = config.projects[0]!.use;
  const browser = await chromium.launch(channel ? { channel } : {});
  const page = await browser.newPage();
  await page.goto(baseURL);
  await page.getByRole('button', { name: 'Explorar sin cuenta' }).waitFor();
  await page.evaluate(() => new Promise<void>((ok, bad) => {
    const open = indexedDB.open('app');
    open.onerror = () => bad(new Error('sin base'));
    open.onsuccess = () => {
      const tx = open.result.transaction([...open.result.objectStoreNames], 'readwrite');
      for (const name of open.result.objectStoreNames) tx.objectStore(name).clear();
      tx.objectStore('meta').put({ key: 'plan', value: { source: 'manual', kind: 'one_time', state: 'active', valid_until: null, renews_at: null } });
      tx.oncomplete = () => { open.result.close(); ok(); };
      tx.onerror = () => bad(new Error('no se pudo escribir'));
    };
  }));
  await page.context().storageState({ path: 'node_modules/.cache/plus.json', indexedDB: true });
  await browser.close();
}
