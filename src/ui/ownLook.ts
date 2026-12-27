import { createContext } from 'react';
import { DEFAULT_LOOK, type CompanionLook } from '../domain/index.ts';

/** Cómo viste la mascota de esta persona. Todo Brote sin `look` propio lo usa: así es la misma en cada pantalla. */
export const OwnLook = createContext<CompanionLook>(DEFAULT_LOOK);
