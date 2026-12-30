import { flushSync } from 'react-dom';

/** La persona pidió menos movimiento en su teléfono. */
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** De qué cambio se trata: el CSS le da a cada uno su dirección. */
export type Move = 'tab' | 'push' | 'back' | 'sheet' | 'look' | 'swap';
let now: ViewTransition | null = null;
/** Hay un cambio guardándose con la pantalla quieta: lo que cambie mientras tanto entra en la misma transición. */
let saving = false;

/** Cambia lo que se ve con una transición del navegador. Donde no existe, o con movimiento reducido, cambia y ya. */
export function morph(move: Move, change: () => void, after: () => void = () => undefined): void {
  if (saving || !document.startViewTransition || document.hidden || calm()) {
    change();
    return after();
  }
  follow(move, document.startViewTransition(() => { flushSync(change); after(); }));
}
function follow(move: Move, view: ViewTransition) {
  const root = document.documentElement;
  root.dataset.move = move;
  now = view;
  view.ready.catch(() => undefined); // otra la reemplazó, o la pantalla se ocultó: el cambio igual se hizo
  void view.finished.catch(() => undefined).then(() => {
    if (now !== view) return;
    now = null;
    delete root.dataset.move;
  });
}

/** La pantalla ya mostró lo que se guardó: cambió y lleva un momento quieta. */
function settled(): () => Promise<void> {
  let last = 0;
  const watch = new MutationObserver(() => { last = performance.now(); });
  watch.observe(document.body, { subtree: true, childList: true, characterData: true });
  return async () => {
    for (let i = 0; i < 25 && (last === 0 || performance.now() - last < 30); i++) await new Promise((r) => { setTimeout(r, 16); });
    watch.disconnect();
  };
}
/** Como `morph`, cuando lo que cambia la pantalla es algo que se guarda. Si no se pudo guardar, lo dice quien llamó. */
export async function morphSave(move: Move, save: () => Promise<unknown>): Promise<void> {
  if (saving || !document.startViewTransition || document.hidden || calm()) return void (await save());
  const problem: unknown[] = [];
  const view = document.startViewTransition(async () => {
    saving = true;
    const shown = settled();
    try {
      await save();
      await shown();
    } catch (e) { problem.push(e); }
    saving = false;
  });
  follow(move, view);
  await view.updateCallbackDone;
  if (problem.length) throw problem[0];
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
