import { useEffect, useState } from 'react';
import { calm } from './motion.ts';

const SHOWN = 3;
const EVERY = 5200;
/** Cambian solas menos de un minuto: después se quedan quietas. */
const TURNS = 9;

/** Ejemplos para tocar y cambiar, de a tres. Van rotando hasta que se toca o se enfoca uno; con menos movimiento no cambian solos. */
export function Ideas({ label, options, onPick }: { label: string; options: readonly string[]; onPick: (option: string) => void }) {
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const groups = Math.max(1, Math.floor(options.length / SHOWN));
  const still = held || turn >= TURNS || groups === 1;
  useEffect(() => {
    if (still || calm()) return;
    const id = setTimeout(() => setTurn((n) => n + 1), EVERY);
    return () => clearTimeout(id);
  }, [turn, still]);
  const at = (turn % groups) * SHOWN;
  return (
    <div className="idea-chips" role="group" aria-label={label} onFocus={() => setHeld(true)} onPointerDown={() => setHeld(true)}>
      {options.slice(at, at + SHOWN).map((o, i) => (
        <button key={`${at}-${i}`} type="button" className="idea" style={{ animationDelay: `${i * 70}ms` }} onClick={() => onPick(o)}>{o}</button>
      ))}
    </div>
  );
}
