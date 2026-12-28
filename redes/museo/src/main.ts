import './v-a.ts'; import './v-b.ts';
import { prepara, cuadro, V } from './base.ts';
import { camara } from './motor.ts';
Object.assign(window, { prepara, cuadro, cierreEn: () => camara.cierra, ids: Object.keys(V) });
