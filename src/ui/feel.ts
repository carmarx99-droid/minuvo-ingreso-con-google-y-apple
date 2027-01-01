import { STORE } from '../config/store.ts';
import { hint } from '../native/index.ts';
import { isIos } from '../pwa.ts';
import { feedbackOn } from './feedback.ts';
import { calm } from './motion.ts';

/** Lo que dice el dedo: elegir, desmarcar, marcar, todo hecho, sostener, firmar, atención y no se puede. */
export type Feel = 'pick' | 'off' | 'on' | 'complete' | 'hold' | 'seal' | 'warn' | 'wrong';
/** En Android, desde la web: milisegundos que vibra y que calla. Cortos y secos. */
const BEATS: Record<Feel, number[]> = {
  pick: [9], off: [12], on: [24], complete: [26, 70, 44], hold: [16], seal: [34, 45, 70], warn: [22, 60, 22], wrong: [30, 50, 30, 50, 30],
};
const strict = () => document.documentElement.hasAttribute('data-strict');
/** Lo que también existe fuera del Modo Estricto: ahí solo se siente marcar, suave y en la app de las tiendas. */
const SHARED: ReadonlySet<Feel> = new Set<Feel>(['pick', 'off', 'on']);

/** Un toque en el dedo. Va siempre junto a algo que se ve: quien no lo siente no se pierde nada. */
export function feel(what: Feel, firm = strict() || !SHARED.has(what)): void {
  if (!feedbackOn.get() || calm()) return;
  if (!firm) {
    if (what === 'on' && STORE) hint((phone) => phone.tap());
    return;
  }
  if (STORE) return hint((phone) => phone.feel(what));
  try { navigator.vibrate?.(BEATS[what]); } catch { /* bloqueado por el navegador */ }
}

/** Elegir entre opciones: un solo oído para todas, sin tocar cada botón. Lo ya elegido no vuelve a sentirse. */
const PICKS = '.tab, .segment, .strict-term, .strict-grid button, .day';
export function keepFeel(): void {
  addEventListener('click', (e) => {
    const at = e.target instanceof Element ? e.target.closest(`:is([data-strict], .strict-sign) :is(${PICKS})`) : null;
    if (!at || at.matches('[aria-current]') || (at.matches('[aria-pressed="true"]') && !at.matches('.day'))) return;
    feel('pick', true);
  }, true);
}

/**
 * iPhone no deja vibrar a una página: solo hace su clic cuando el dedo toca un interruptor del sistema.
 * Donde existe ese interruptor, `Tick` pone uno invisible encima del botón.
 */
export const canTick = (): boolean => !STORE && feedbackOn.get() && !calm() && isIos() && 'switch' in HTMLInputElement.prototype;
