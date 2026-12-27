import { flushSync } from 'react-dom';

/** La persona pidió menos movimiento en su teléfono. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** De qué cambio se trata: el CSS le da a cada uno su dirección. */
export type Move = 'tab' | 'push' | 'back' | 'sheet' | 'look';
let now: ViewTransition | null = null;

/** Cambia lo que se ve con una transición del navegador. Donde no existe, o con movimiento reducido, cambia y ya. */
export function morph(move: Move, change: () => void, after: () => void = () => undefined): void {
  if (!document.startViewTransition || document.hidden || calm()) {
    change();
    return after();
  }
  const root = document.documentElement;
  root.dataset.move = move;
  const view = document.startViewTransition(() => { flushSync(change); after(); });
  now = view;
  view.ready.catch(() => undefined); // otra la reemplazó, o la pantalla se ocultó: el cambio igual se hizo
  void view.finished.catch(() => undefined).then(() => {
    if (now !== view) return;
    now = null;
    delete root.dataset.move;
  });
}

const TOUCHABLE = 'button, a[href], input, select, textarea, label, summary';
/**
 * Mientras dura una transición, el navegador no deja tocar lo que hay debajo. Al primer dedo se corta,
 * y si ese toque se perdió, se entrega a donde iba: la app responde siempre a la primera.
 */
export function keepTouch(): void {
  addEventListener('pointerdown', (down) => {
    if (!now) return;
    now.skipTransition();
    if (down.target !== document.documentElement) return; // llegó bien
    let arrived = false;
    const seen = (e: Event) => { if (e.target !== document.documentElement) arrived = true; };
    addEventListener('click', seen, true);
    addEventListener('pointerup', (up) => {
      setTimeout(() => {
        removeEventListener('click', seen, true);
        if (arrived || up.pointerId !== down.pointerId || Math.hypot(up.clientX - down.clientX, up.clientY - down.clientY) > 10) return;
        document.elementFromPoint(up.clientX, up.clientY)?.closest<HTMLElement>(TOUCHABLE)?.click();
      }, 60);
    }, { once: true, capture: true });
  }, true);
}
