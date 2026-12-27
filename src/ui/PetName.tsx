import { use } from 'react';
import { OwnLook } from './ownLook.ts';

/** El nombre que la persona le puso, bajo la mascota. Sin nombre propio no dice nada. */
export function PetName() {
  const { name } = use(OwnLook);
  return name ? <span className="pet-name">{name}</span> : null;
}
