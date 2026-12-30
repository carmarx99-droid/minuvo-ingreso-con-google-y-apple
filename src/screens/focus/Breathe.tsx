import { BREATHS } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { session } from '../../session/engine.ts';
import { focusPrefs, setPrefs } from '../../session/prefs.ts';
import { Button } from '../../ui/Button.tsx';
import { Segments } from '../../ui/Segments.tsx';

const t = es.breathe;
const TIMES = BREATHS.map((m) => [String(m), `${m} min`] as const);

export function Breathe({ onStart }: { onStart: () => void }) {
  const { breath } = focusPrefs.use();
  return (
    <main className="page">
      <section className="session" data-block="sky">
        <div className="breath" data-phase="rest"><i /></div>
      </section>
      <section className="session-setup">
        <Segments label={es.focus.minutes} options={TIMES} value={String(breath)} onChange={(m) => setPrefs({ breath: Number(m) })} />
        <p className="note">{t.note}</p>
        <Button kind="primary" wide onPress={() => {
          session.begin({ kind: 'breathe', title: null, steps: [{ title: t.title, seconds: breath * 60, item_id: null }] });
          onStart();
        }}>{es.focus.start}</Button>
      </section>
    </main>
  );
}
