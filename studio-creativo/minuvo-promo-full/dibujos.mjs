// Los premios tal como los dibuja la app → src/dibujos.json (solo lee src/ui/accessories.tsx)
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
const ids = ['headband', 'moon', 'lantern', 'laurel', 'mask', 'telescope', 'gold', 'wings', 'trophy'];
const r = await build({ bundle: true, write: false, platform: 'node', format: 'esm', jsx: 'automatic', nodePaths: ['node_modules'],
  stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `import { createElement as h, Fragment } from 'react'; import { renderToStaticMarkup as s } from 'react-dom/server'; import { DRAWINGS as D } from '../../src/ui/accessories.tsx';
  export default Object.fromEntries(${JSON.stringify(ids)}.map((k) => [k, { art: s(h(Fragment, null, D[k].art)), detras: D[k].behind ? s(h(Fragment, null, D[k].behind)) : '' }]));` },
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(process.cwd() + '/x.js');" } });
writeFileSync('.cache/dibujos.mjs', r.outputFiles[0].text);
const m = await import('./.cache/dibujos.mjs');
writeFileSync('src/dibujos.json', JSON.stringify(m.default, null, 1));
console.log(Object.entries(m.default).map(([k, v]) => `${k} ${v.art.length}+${v.detras.length}`).join(' '));
