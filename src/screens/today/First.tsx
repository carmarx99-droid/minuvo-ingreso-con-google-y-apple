import { useEffect, useRef, useState } from 'react';
import { LIBRARY, type Idea } from '../../content/library.ts';
import type { LocalTime, Scene as SceneId, Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { calm } from '../../ui/motion.ts';
import { Pet } from '../../ui/Pet.tsx';
import { Scene } from '../../ui/scenes.tsx';

const t = es.first;

/** Hoy cuando todavía no hay nada: una sola idea de dos minutos, lista al llegar, y las categorías debajo para cambiarla. */
export function First({ style, scene, time, onStart, onOwn }: { style: Style; scene: SceneId; time: LocalTime; onStart: (idea: Idea) => void; onOwn: () => void }) {
  const [chosen, setChosen] = useState(LIBRARY[0]!.id);
  /** Por dónde va cada categoría: al volver a una, sigue donde estaba. */
  const [turns, setTurns] = useState<Record<string, number>>({});
  const area = LIBRARY.find((a) => a.id === chosen)!;
  const turn = turns[area.id] ?? 0;
  const idea = area.ideas[turn % area.ideas.length]!;
  // Al tocar una categoría, la idea y su botón vuelven a la vista. Al llegar, nada se mueve solo.
  const card = useRef<HTMLElement>(null);
  const last = useRef(chosen);
  useEffect(() => {
    if (last.current !== chosen) card.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    last.current = chosen;
  }, [chosen]);
  return (
    <main>
      {style === 'companion' && <Scene id={scene} lit={0} time={time}><Pet className="companion-figure" stage={0} mood="happy" bloom={false} size={112} /></Scene>}
      <div className="page first">
      <section className="first-head">
        <h2>{t.title}</h2>
      </section>
      <section className="card first-idea" ref={card}>
        <div aria-live="polite">
          <div key={idea.micro}>
            <h3>{idea.micro}</h3>
            <p className="note">{t.part(idea.title)}</p>
          </div>
        </div>
        <Button kind="primary" wide onPress={() => onStart(idea)}>{t.start}</Button>
        <Button wide onPress={() => setTurns({ ...turns, [area.id]: turn + 1 })}>{t.other}</Button>
        <Button kind="text" onPress={onOwn}>{t.own}</Button>
      </section>
      <section>
        <h2 className="quiet-head">{t.pick}</h2>
        <div className="chips" role="group" aria-label={t.pick}>
          {LIBRARY.map((a) => (
            <button key={a.id} type="button" className="chip" aria-pressed={a.id === chosen} onClick={() => setChosen(a.id)}>{a.label}</button>
          ))}
        </div>
      </section>
      </div>
    </main>
  );
}
