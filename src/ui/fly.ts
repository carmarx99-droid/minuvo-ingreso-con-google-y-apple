import { useLayoutEffect, useRef, type RefObject } from 'react';
import { calm } from './motion.ts';

/**
 * Lo que lleva `data-fly` viaja de donde estaba a donde quedó cuando cambia `key`, aunque pase a otra lista.
 * Lo que no estaba a la vista llega con un fundido. Con movimiento reducido, cambia y ya.
 */
export function useFly(root: RefObject<HTMLElement | null>, key: string, step = 0): void {
  const last = useRef<{ key: string; at: Map<string, DOMRect> }>({ key, at: new Map() });
  useLayoutEffect(() => {
    if (!root.current) return;
    const moved = last.current.key !== key, before = last.current.at, at = new Map<string, DOMRect>();
    // Las medidas son desde la esquina de la página: deslizarla no cuenta como moverse.
    const base = root.current.getBoundingClientRect();
    let turn = 0; // van saliendo de una en una
    for (const el of root.current.querySelectorAll<HTMLElement>('[data-fly]')) {
      const id = el.dataset['fly']!;
      if (moved) for (const a of el.getAnimations()) if (a.id === 'fly') a.cancel();
      const r = el.getBoundingClientRect(), now = new DOMRect(r.x - base.x, r.y - base.y, r.width, r.height);
      at.set(id, now);
      if (!moved || calm()) continue;
      const old = before.get(id);
      const [x, y] = old ? [old.x - now.x, old.y - now.y] : [0, -12];
      if (old && Math.hypot(x, y) < 2) continue;
      el.animate([{ transform: `translate(${x}px, ${y}px)`, opacity: old ? 1 : 0 }, { transform: 'none', opacity: 1 }], { id: 'fly', duration: 340, delay: Math.min(turn++, 5) * step, fill: 'backwards', easing: 'cubic-bezier(.32, .72, 0, 1)' });
    }
    last.current = { key, at };
  });
}
