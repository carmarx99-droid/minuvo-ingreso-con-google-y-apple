import { useEffect, useState } from 'react';
import type { Run } from '../../domain/index.ts';
import { isPaused, remaining } from '../../domain/index.ts';
import { clock } from '../../data/store.ts';

const now = () => Date.parse(clock.now());

/** La hora en milisegundos, cuatro veces por segundo mientras `on`. Al volver a la app se pone al día enseguida. */
export function useTick(on: boolean): number {
  const [at, setAt] = useState(now);
  useEffect(() => {
    const check = () => setAt(now());
    check();
    if (!on) return;
    const timer = setInterval(check, 250);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [on]);
  return at;
}
export const isTicking = (run: Run | null) => run !== null && run.over_at === null && !isPaused(run);

/** Lo que falta en minutos y segundos. Redondea hacia arriba: 25:00 dura un segundo entero y 0:00 es el final. */
export const leftOf = (run: Run, at: number) => clockText(remaining(run, at));
export function clockText(ms: number): { minutes: number; seconds: number; text: string } {
  const all = Math.ceil(ms / 1000);
  const minutes = Math.floor(all / 60), seconds = all % 60;
  return { minutes, seconds, text: `${minutes}:${String(seconds).padStart(2, '0')}` };
}
