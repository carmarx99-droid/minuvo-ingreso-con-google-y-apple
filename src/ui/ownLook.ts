import { createContext } from 'react';
import { DEFAULT_LOOK, type CompanionLook, type Grown } from '../domain/index.ts';

/** Cómo viste la mascota de esta persona. Todo Brote sin `look` propio lo usa: así es la misma en cada pantalla. */
export const OwnLook = createContext<CompanionLook & { grown?: Grown }>(DEFAULT_LOOK);

/** La mascota propia quedó sin fuerza por hoy. Va aquí y no en cada pantalla, para que en ninguna salga como si nada. */
export const OwnWilt = createContext(false);
