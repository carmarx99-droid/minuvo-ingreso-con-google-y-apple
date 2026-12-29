import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { morph } from '../ui/motion.ts';

/**
 * Pantallas que se abren encima de una pestaña. Usan el historial del navegador
 * para que el gesto de volver del teléfono cierre la pantalla y no la app.
 */
export function usePages<P extends string>() {
  const [stack, setStack] = useState<P[]>([]);
  const scroll = useRef<number[]>([]);
  const depth = useRef(0);
  /** Se vuelve a la raíz por un cambio de pestaña, no por el gesto de volver. */
  const tabbing = useRef(false);

  useEffect(() => {
    history.scrollRestoration = 'manual'; // si no, el navegador mueve la pantalla nueva a donde estaba la anterior
    history.replaceState({ depth: 0 }, '');
    const onBack = (e: PopStateEvent) => {
      const to = (e.state as { depth?: number } | null)?.depth ?? 0;
      if (tabbing.current) tabbing.current = false; // `leave` ya la quitó
      else if ((e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition) setStack((old) => old.slice(0, to)); // el gesto del iPhone ya la mostró
      else morph('back', () => setStack((old) => old.slice(0, to)));
    };
    addEventListener('popstate', onBack);
    return () => removeEventListener('popstate', onBack);
  }, []);

  useLayoutEffect(() => {
    const back = stack.length < depth.current;
    depth.current = stack.length;
    scrollTo(0, back ? (scroll.current[stack.length] ?? 0) : 0);
  }, [stack.length]);

  const push = useCallback((page: P) => {
    scroll.current[depth.current] = scrollY;
    history.pushState({ depth: depth.current + 1 }, '');
    morph('push', () => setStack((old) => [...old, page]));
  }, []);
  const back = useCallback(() => history.back(), []);
  /** Vuelve a la raíz junto con otro cambio, como el de pestaña: se ven como uno solo. */
  const leave = useCallback((also: () => void) => {
    scroll.current = []; // se llega arriba, no a donde se había quedado
    if (depth.current > 0) {
      tabbing.current = true;
      history.go(-depth.current);
    }
    morph('tab', () => { setStack((old) => (old.length ? [] : old)); also(); }, () => scrollTo(0, 0));
  }, []);
  return { page: stack.at(-1) ?? null, under: stack.at(-2) ?? null, push, back, leave };
}
