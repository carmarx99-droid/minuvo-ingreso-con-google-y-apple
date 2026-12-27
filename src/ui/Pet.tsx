import { useEffect, useRef, useState } from 'react';
import { MOVES } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { GESTURE } from '../session/room.ts';
import { Brote, type BroteProps } from './Brote.tsx';

/** Con poca fuerza, solo gestos tranquilos. */
const GENTLE = [1, 3];
/** Un gesto distinto del anterior. */
export function nextMove(last: number | null, gentle = false): number {
  const all = gentle ? GENTLE : Array.from({ length: MOVES }, (_, i) => i);
  const others = all.filter((m) => m !== last);
  return others[Math.floor(Math.random() * others.length)]!;
}

export interface PetProps extends Omit<BroteProps, 'move' | 'still'> {
  name?: string;
  className?: string;
}
/** La mascota que responde al tacto. */
export function Pet({ name = '', className = 'pet', ...pet }: PetProps) {
  const [move, setMove] = useState<number | null>(null);
  const last = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const wilted = pet.mood === 'wilted';
  const poke = () => {
    last.current = nextMove(last.current, wilted);
    setMove(last.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMove(null), GESTURE);
  };
  return (
    <button type="button" className={className} aria-label={(wilted ? es.companion.wilted : es.companion.greet)(name || es.companion.defaultName)} onClick={poke}>
      <Brote {...pet} move={move} />
    </button>
  );
}
