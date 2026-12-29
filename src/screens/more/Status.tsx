import { useEffect, useState } from 'react';
import { STORE } from '../../config/store.ts';
import { es } from '../../i18n/es.ts';
import { applyUpdate, appStatus, install, installMode, type AppStatus } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = es.look;

/** Para comprobar desde el teléfono, sin herramientas, que quedó bien instalada. */
export function Status() {
  const { run } = useShell();
  const [status, setStatus] = useState<AppStatus | null>(null);
  const mode = installMode();
  useEffect(() => { void appStatus().then(setStatus); }, []);
  const say = (ok: boolean) => (ok ? t.yes : t.no);
  return (
    <main className="page">
      {status && (
        <section>
          <ul className="group">
            <Row title={t.version} note={status.version} />
            {!STORE && <Row title={t.installed} note={say(status.installed)} />}
            <Row title={t.offline} note={say(status.offline)} />
            <Row title={t.kept} note={say(status.kept)} />
          </ul>
          {status.update && <Button kind="primary" wide onPress={() => run(applyUpdate)}>{t.update}</Button>}
        </section>
      )}
      {(mode === 'prompt' || mode === 'ios') && (
        <section>
          <h2>{t.install}</h2>
          <p className="note">{mode === 'ios' ? t.installIos : t.installNote}</p>
          {mode === 'prompt' && <Button onPress={() => run(install)}>{t.installNow}</Button>}
        </section>
      )}
    </main>
  );
}
