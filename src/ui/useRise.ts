import { useState } from 'react';

/** Cuántas veces subió un número desde que se ve en pantalla. Al llegar no cuenta: se celebra lo que acaba de pasar. */
export function useRise(n: number): number {
  const [last, setLast] = useState(n);
  const [rises, setRises] = useState(0);
  if (n !== last) {
    setLast(n);
    if (n > last) setRises(rises + 1);
  }
  return rises;
}
