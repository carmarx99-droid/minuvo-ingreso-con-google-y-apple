import { writeFileSync, mkdirSync } from 'node:fs';
const m = await import('../src/momentos.ts');
mkdirSync(new URL('../.cache/', import.meta.url), { recursive: true });
writeFileSync(new URL('../.cache/momentos.json', import.meta.url), JSON.stringify({ sonidos: m.SONIDOS, ambiente: m.AMBIENTE, escenas: m.ESCENAS, dura: m.DURA }));
console.log(m.SONIDOS.length, 'efectos; premios', m.M.estricto.premios.map((x) => x.toFixed(1)).join(' '));
