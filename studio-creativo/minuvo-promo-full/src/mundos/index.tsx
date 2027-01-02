import { cierre, estricto } from './fin';
import { culpa, pila } from './inicio';
import { enfoque, metas, minimo, salas } from './medio';
import type { Mundo } from './tipos';
export const MUNDOS: Record<string, Mundo> = { culpa, pila, minimo, enfoque, salas, metas, estricto, cierre };
