import { mkdirSync, writeFileSync } from 'node:fs';
const m = await import('../src/guion.ts');
mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true });
writeFileSync(new URL('../.cache/momentos.json', import.meta.url), JSON.stringify({ sonidos: m.SONIDOS, ambiente: m.AMBIENTE }));
console.log(m.SONIDOS.length, 'efectos', m.DURA, 's');
