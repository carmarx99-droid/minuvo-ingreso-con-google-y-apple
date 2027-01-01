import { AMBIENTS, HOURS, LIGHTS, SCENES, toneOf, type LocalTime, type Palette } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import type { Appearance } from '../../ui/appearance.ts';
import { feedbackOn } from '../../ui/feedback.ts';
import { Row } from '../../ui/Row.tsx';
import { Scene } from '../../ui/scenes.tsx';
import { StylePicker } from '../StylePicker.tsx';

const t = es.look;
/** «Luz del Día» se muestra con sus cinco momentos. */
const Swatch = ({ palettes }: { palettes: readonly Palette[] }) => (
  <span className="swatch" aria-hidden="true">{palettes.map((p) => <i key={p} data-palette={p} data-tone={toneOf(p)} />)}</span>
);

export function Look({ look, time, onLook }: { look: Appearance; time: LocalTime; onLook: (next: Appearance) => void }) {
  const feedback = feedbackOn.use();
  return (
    <main className="page">
      <section>
        <h2 className="quiet-head">{t.ambient}</h2>
        <div className="ambients" role="group" aria-label={t.ambient}>
          {AMBIENTS.map((id) => (
            <button key={id} type="button" className="ambient" aria-pressed={look.ambient === id} onClick={() => onLook({ ...look, ambient: id })}>
              <Swatch palettes={id === 'daylight' ? HOURS : [id]} />
              <strong>{t.ambients[id][0]}</strong>
              <span className="note">{t.ambients[id][1]}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2 className="quiet-head">{es.style.label}</h2>
        <StylePicker value={look.style} onChange={(style) => onLook({ ...look, style })} />
      </section>
      {look.style === 'companion' && (
        <section>
          <h2 className="quiet-head">{t.scene}</h2>
          <div className="ambients" data-pairs role="group" aria-label={t.scene}>
            {SCENES.map((id) => (
              <button key={id} type="button" className="ambient scene-pick" aria-pressed={look.scene === id} onClick={() => onLook({ ...look, scene: id })}>
                <Scene id={id} lit={LIGHTS} time={time} still />
                <strong>{t.scenes[id]}</strong>
              </button>
            ))}
          </div>
          <p className="note">{t.sceneNote}</p>
        </section>
      )}
      <section>
        <ul className="group" data-settings>
          <Row title={t.readable} note={t.readableNote}
            check={{ checked: look.readable, onChange: (readable) => onLook({ ...look, readable }) }} />
          <Row title={t.feedback} note={t.feedbackNote}
            check={{ checked: feedback, onChange: feedbackOn.set }} />
        </ul>
      </section>
    </main>
  );
}
