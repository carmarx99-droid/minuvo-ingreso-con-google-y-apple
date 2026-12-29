import { useEffect, useRef, useState } from 'react';
import type { Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { paintEdges } from '../../ui/appearance.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { BackIcon } from '../../ui/icons.tsx';
import { PetName } from '../../ui/PetName.tsx';
import { Effort, Guilt } from './Demos.tsx';
import { Ground, sky } from './Scene.tsx';

const t = es.entry.tour;
const SLIDES = [[t.guilt, Guilt], [t.effort, Effort]] as const;
/** Brote crece y florece al terminar. */
const STAGES = [1, 3] as const;
const MOODS = ['calm', 'happy'] as const;
/** Amanece con el recorrido: la luz de cada lámina, y entre una y otra lo que se haya deslizado. */
const LIGHT = [0.06, 1] as const;
const dawn = (x: number) => {
  const i = Math.min(LIGHT.length - 2, Math.max(0, Math.floor(x)));
  return LIGHT[i]! + (LIGHT[i + 1]! - LIGHT[i]!) * (x - i);
};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Paso 2. Dos láminas que se deslizan con el dedo o con «Siguiente». No avanzan solas; lo demás se descubre usando la app. */
export function Tour({ style, title, onBack, onDone }: { style: Style; title: React.RefObject<HTMLHeadingElement | null>; onBack: (() => void) | null; onDone: () => void }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const heads = useRef<(HTMLHeadingElement | null)[]>([]);
  const [at, setAt] = useState(0);
  const [cheer, setCheer] = useState(0);
  const tapped = useRef(false);

  useEffect(() => {
    if (tapped.current) heads.current[at]?.focus({ preventScroll: true });
    tapped.current = false;
  }, [at]);

  useEffect(paintEdges, []);
  const onScroll = () => {
    const el = track.current;
    if (!el?.clientWidth) return;
    const x = el.scrollLeft / el.clientWidth;
    root.current?.style.setProperty('--e', dawn(x).toFixed(3)); // directo: se mueve con el dedo, sin volver a dibujar las láminas
    paintEdges();
    setAt(Math.min(SLIDES.length - 1, Math.max(0, Math.round(x))));
  };
  const go = (n: number) => {
    const el = track.current;
    if (n < 0) return onBack?.();
    if (n >= SLIDES.length) return onDone();
    tapped.current = true;
    el?.scrollTo({ left: n * el.clientWidth, behavior: calm() ? 'instant' : 'smooth' });
  };
  // Al girar el teléfono o cambiar el tamaño, la lámina que se veía sigue siendo la misma.
  const now = useRef(at);
  useEffect(() => { now.current = at; }, [at]);
  useEffect(() => {
    const keep = () => track.current?.scrollTo({ left: now.current * track.current.clientWidth, behavior: 'instant' });
    addEventListener('resize', keep);
    return () => removeEventListener('resize', keep);
  }, []);

  return (
    <main ref={root} className="entry" data-at="tour" style={sky(dawn(0))}>
      <h1 ref={title} tabIndex={-1} className="sr-only">{t.label}</h1>
      <div className="tour-top">
        <p className="tour-bar"><span className="sr-only">{t.step(at + 1, SLIDES.length)}</span>{SLIDES.map((_, i) => <i key={i} data-on={i <= at || undefined} />)}</p>
        <div className="tour-nav">
          {at > 0 || onBack ? <Button kind="text" icon={<BackIcon />} label={es.back} onPress={() => go(at - 1)} /> : <span />}
          <Button kind="text" onPress={onDone}>{t.skip}</Button>
        </div>
      </div>
      <div ref={track} className="tour-track" onScroll={onScroll}>
        {SLIDES.map(([text, Demo], i) => (
          <section key={text.title} className="tour-slide" inert={i !== at} aria-labelledby={`tour-${i}`}>
            <h2 id={`tour-${i}`} ref={(el) => { heads.current[i] = el; }} tabIndex={-1}>{text.title}</h2>
            <p>{text.text}</p>
            <Demo onCheer={() => setCheer((n) => n + 1)} />
          </section>
        ))}
      </div>
      <Ground>
        {style === 'companion' && <Brote stage={STAGES[at]!} mood={MOODS[at]!} bloom={at === SLIDES.length - 1} cheer={cheer} size={140} />}
        {style === 'companion' && <PetName />}
      </Ground>
      <div className="entry-foot">
        <Button kind="primary" wide onPress={() => go(at + 1)}>{at === SLIDES.length - 1 ? t.end : t.next}</Button>
      </div>
    </main>
  );
}
