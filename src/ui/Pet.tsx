import { use, useEffect, useRef, useState } from 'react';
import { cryAt, MOVES } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { GESTURE } from '../session/room.ts';
import { Brote, type BroteProps } from './Brote.tsx';
import { OwnLook, OwnWilt } from './ownLook.ts';
import { PetName } from './PetName.tsx';

/** Con poca fuerza, solo gestos tranquilos. */
const GENTLE = [1, 3];
/** Toques más separados que esto ya no son seguidos. */
const CALM = 1600;
/** Lo que tarda en irse la última palabra. */
const LAST = 2200;
/** Un gesto distinto del anterior. */
export function nextMove(last: number | null, gentle = false): number {
  const all = gentle ? GENTLE : Array.from({ length: MOVES }, (_, i) => i);
  const others = all.filter((m) => m !== last);
  return others[Math.floor(Math.random() * others.length)]!;
}

export interface PetProps extends Omit<BroteProps, 'move' | 'still' | 'look'> {
  className?: string;
  /** Avisa cuando protesta y cuando se le pasa. */
  onCry?: (crying: boolean) => void;
}
/** La mascota que responde al tacto. Con muchos toques seguidos se queja, y si la dejan en paz, perdona. */
export function Pet({ className = 'own-pet', onCry, ...pet }: PetProps) {
  const { name } = use(OwnLook);
  const [move, setMove] = useState<number | null>(null);
  const [says, setSays] = useState<string | null>(null);
  const last = useRef<number | null>(null);
  const taps = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(quiet.current); }, []);
  const weak = use(OwnWilt);
  const wilted = weak || pet.mood === 'wilted';
  const say = (text: string | null) => { setSays(text); onCry?.(text !== null); };
  const poke = () => {
    last.current = nextMove(last.current, wilted);
    setMove(last.current);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMove(null), GESTURE);

    taps.current += 1;
    const cry = cryAt(taps.current, es.companion.cries.length);
    if (cry !== null) say(es.companion.cries[cry]!);
    clearTimeout(quiet.current);
    quiet.current = setTimeout(() => {
      taps.current = 0;
      if (cry === null) return;
      say(es.companion.forgives);
      quiet.current = setTimeout(() => say(null), LAST);
    }, CALM);
  };
  return (
    <div className={className}>
      <button type="button" className="pet" aria-label={(wilted ? es.companion.wilted : es.companion.greet)(name || es.companion.defaultName)} onClick={poke}>
        <Brote {...pet} {...(says && says !== es.companion.forgives && !wilted ? { face: 1 } : {})} move={move} />
      </button>
      <PetName />
      <span className="pet-says" role="status">{says && <span key={says}>{says}</span>}</span>
    </div>
  );
}
