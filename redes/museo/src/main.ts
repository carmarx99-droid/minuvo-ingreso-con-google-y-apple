import './v-a.ts'; import './v-b.ts';
import { prepara, cuadro, V } from './base.ts';
Object.assign(window, { prepara, cuadro, ids: Object.keys(V) });
