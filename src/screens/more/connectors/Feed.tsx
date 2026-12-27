import { useState } from 'react';
import { account } from '../../../data/account.ts';
import { feedUrl } from '../../../data/connectors.ts';
import type { AppData } from '../../../data/hooks.ts';
import { es } from '../../../i18n/es.ts';
import { isIos } from '../../../pwa.ts';
import { Button } from '../../../ui/Button.tsx';
import { copyText } from '../../../ui/copyText.ts';
import { Segments } from '../../../ui/Segments.tsx';
import { Sheet } from '../../../ui/Sheet.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';
import { Steps, WithAccount } from './Connectors.tsx';

const c = es.connectors;
const t = c.feed;
const APPS = [['apple', t.apps.apple], ['google', t.apps.google], ['outlook', t.apps.outlook]] as const;

/** La suscripción privada. El enlace es la llave: se puede cambiar o apagar en cualquier momento. */
export function Feed({ data, onAccount }: { data: AppData; onAccount: () => void }) {
  return (
    <WithAccount intro={t.intro} note={t.seen} onAccount={onAccount}>
      {data.connectors.feed ? <On url={feedUrl(data.connectors.feed)} /> : <Off />}
    </WithAccount>
  );
}

function Off() {
  const { notify } = useShell();
  const { busy, error, go } = useTask();
  return (
    <main className="page">
      <section>
        <p>{t.intro}</p>
        <p className="note">{t.seen}</p>
      </section>
      <section>
        <Button kind="primary" wide disabled={busy} onPress={() => go(async () => { await account.connectors.setFeed(true); notify(t.created); })}>{t.create}</Button>
        {error && <p className="field-error" role="alert">{error}</p>}
      </section>
    </main>
  );
}

function On({ url }: { url: string }) {
  const { notify } = useShell();
  const ios = isIos();
  const [app, setApp] = useState<(typeof APPS)[number][0]>('apple');
  const [asking, setAsking] = useState<'renew' | 'stop' | null>(null);
  const { busy, error, setError, go } = useTask();
  const close = () => { setAsking(null); setError(null); };
  const change = (on: boolean) => go(async () => {
    await account.connectors.setFeed(on);
    close();
    notify(on ? t.renewed : t.stopped);
  });
  return (
    <main className="page">
      <section>
        <div className="card">
          <h2 className="field-name">{t.link}</h2>
          <p className="code">{url}</p>
        </div>
        {ios && <a className="btn" data-kind="primary" data-wide href={url.replace(/^https?:/, 'webcal:')}>{t.subscribe}</a>}
        <Button kind={ios ? 'plain' : 'primary'} wide onPress={() => { void copyText(url).then((ok) => notify(ok ? c.copied : c.copyFailed)); }}>{c.copy}</Button>
        <p className="note">{t.seen}</p>
      </section>
      <section>
        <h2 className="quiet-head">{t.how}</h2>
        <Segments label={t.how} options={APPS} value={app} onChange={setApp} />
        <Steps list={t.steps[app]} />
        <p className="note">{t.slow}</p>
      </section>
      <section>
        <div className="actions">
          <Button kind="text" onPress={() => setAsking('renew')}>{t.renew}</Button>
          <Button kind="danger" onPress={() => setAsking('stop')}>{t.stop}</Button>
        </div>
      </section>
      <Sheet open={asking !== null} title={asking === 'stop' ? t.stop : t.renew} onClose={close}>
        <div className="form">
          <p>{asking === 'stop' ? t.stopNote : t.renewNote}</p>
          <Button wide kind={asking === 'stop' ? 'danger' : 'primary'} disabled={busy} onPress={() => change(asking !== 'stop')}>{asking === 'stop' ? t.stop : t.renew}</Button>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
      </Sheet>
    </main>
  );
}
