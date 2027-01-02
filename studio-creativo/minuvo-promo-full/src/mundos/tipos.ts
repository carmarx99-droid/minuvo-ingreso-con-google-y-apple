import type { FC } from 'react';
import type { Brote } from '../Brote2D';
export interface Mundo {
  piso: number;
  cielo: (t: number) => string;
  suelo: (t: number) => string;
  /** Dónde está Brote en el segundo `t` de esta escena. */
  brote: (t: number, f: number) => Brote;
  /** Detrás de Brote. */
  Fondo?: FC<{ t: number; f: number }>;
  /** Delante de Brote. */
  Frente?: FC<{ t: number; f: number }>;
}
