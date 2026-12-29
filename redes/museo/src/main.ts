import { brote, plantaCara } from './capa.ts';
import './v-a.ts'; import './v-b.ts'; import './v-c.ts'; import './v-d.ts'; import './v-e.ts'; import './v-f.ts';
import { prepara, cuadro, V } from './base.ts';
import { camara } from './motor.ts';
Object.assign(window, { prepara, cuadro, cierreEn: () => camara.cierra, ids: Object.keys(V) });

Object.assign(window, { muneco: async (q: string | object, h = 900) => { const im = await (typeof q === 'string' ? plantaCara(q) : brote(q)); const c = document.createElement('canvas'); c.height = h; c.width = h * im.width / im.height; c.getContext('2d')!.drawImage(im, 0, 0, c.width, h); return c.toDataURL('image/png').slice(22); } });
