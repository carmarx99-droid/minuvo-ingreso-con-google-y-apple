import { alerts } from '../../data/alerts.ts';
import { ANCHORS, type AnchorId } from '../../domain/index.ts';
import { tienda } from '../../i18n/tienda.ts';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = tienda.alerts;
const ids = Object.keys(ANCHORS) as AnchorId[];

/** Solo en la app de las tiendas. Los pone el teléfono, y el permiso se pide al encender el primero. */
export function Alerts() {
  const { notify, run } = useShell();
  const { daily, timer } = alerts.use();
  const pick = (id: AnchorId | null) => run(async () => { notify((await alerts.daily(id)) ? (id ? t.on : t.stopped) : t.denied); });
  return (
    <main className="page">
      <section>
        <p className="note">{t.note}</p>
      </section>
      <section>
        <h2 className="quiet-head">{t.daily}</h2>
        <p>{t.after}</p>
        <div className="chips" role="group" aria-label={t.daily}>
          {ids.map((id) => <button key={id} type="button" className="chip" aria-pressed={daily === id} onClick={() => pick(id)}>{t.times(t.ended[id], ANCHORS[id])}</button>)}
          <button type="button" className="chip" aria-pressed={daily === null} onClick={() => pick(null)}>{t.off}</button>
        </div>
      </section>
      <section>
        <ul className="group" data-settings>
          <Row title={t.timer} note={t.timerNote} check={{ checked: timer, onChange: (on) => run(async () => { if (!(await alerts.timer(on))) notify(t.denied); }) }} />
        </ul>
      </section>
    </main>
  );
}
