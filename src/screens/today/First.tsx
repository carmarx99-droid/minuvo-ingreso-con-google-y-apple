import { useEffect, useRef, useState } from 'react';
import { LIBRARY, type Idea } from '../../content/library.ts';
import type { LocalTime, Scene as SceneId, Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { calm } from '../../ui/motion.ts';
import { Pet } from '../../ui/Pet.tsx';
import { Scene } from '../../ui/scenes.tsx';

const t = es.first;

/** Hoy cuando todavía no hay nada: se toca una categoría y aparece una sola idea de dos minutos, lista para empezar. */
export function First({ style, scene, time, onStart, onOwn }: { style: Style; scene: SceneId; time: LocalTime; onStart: (idea: Idea) => void; onOwn: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  /** Por dónde va cada categoría: al volver a una, sigue donde estaba. */
  const [turns, setTurns] = useState<Record<string, number>>({});
  const area = LIBRARY.find((a) => a.id === chosen);
  const turn = area ? (turns[area.id] ?? 0) : 0;
  const idea = area?.ideas[turn % area.ideas.length];
  // En un teléfono chico, los tres botones quedan a la vista sin tener que buscarlos.
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }, [chosen]);
  return (
    <main>
      {style === 'companion' && <Scene id={scene} lit={0} time={time}><Pet className="companion-figure" stage={0} mood={idea ? 'happy' : 'calm'} bloom={false} size={112} /></Scene>}
      <div className="page first">
      <section className="first-head">
        <h2>{t.title}</h2>
        {!idea && <p className="note">{t.pick}</p>}
      </section>
      <div className="chips" role="group" aria-label={t.pick}>
        {LIBRARY.map((a) => (
          <button key={a.id} type="button" className="chip" aria-pressed={a.id === chosen} onClick={() => setChosen(a.id)}>{a.label}</button>
        ))}
      </div>
      {area && idea && (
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
      )}
      </div>
    </main>
  );
}
