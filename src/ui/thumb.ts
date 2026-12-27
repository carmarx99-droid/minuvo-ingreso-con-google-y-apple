import { useLayoutEffect, useRef } from 'react';

/**
 * El indicador que se desliza de una opción a otra. Mide la elegida y deja su lugar en `--x`, `--y`, `--w` y `--h`;
 * el CSS lo mueve. Sirve también cuando las opciones pasan a otra línea.
 */
export function useThumb<E extends HTMLElement>(value: unknown, chosen: string) {
  const box = useRef<E>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector<HTMLElement>(chosen);
      el.toggleAttribute('data-thumb', on !== null);
      if (!on) return;
      for (const [name, n] of [['--x', on.offsetLeft], ['--y', on.offsetTop], ['--w', on.offsetWidth], ['--h', on.offsetHeight]] as const) el.style.setProperty(name, `${n}px`);
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [value, chosen]);
  return box;
}
