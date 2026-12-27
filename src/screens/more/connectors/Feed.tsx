import { useState } from 'react';
import { account } from '../../../data/account.ts';
import { feedUrl, subscribeUrl } from '../../../data/connectors.ts';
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
type Calendar = (typeof APPS)[number][0];

/** La suscripción privada. El enlace es la llave: se puede cambiar o apagar en cualquier momento. */
export function Feed({ data, onAccount }: { data: AppData; onAccount: () => void }) {
  return (
    <WithAccount intro={t.intro} note={t.seen} onAccount={onAccount}>
      {data.connectors.feed ? <On url={feedUrl(data.connectors.feed)} /> : <Off />}
    </WithAccount>
  );
}

/** Primero el calendario de este teléfono; los demás quedan debajo. */
const order = () => (isIos() ? APPS : [APPS[1], APPS[2], APPS[0]]).map(([app]) => app);

function Off() {
  const { notify } = useShell();
  const { busy, error, go } = useTask();
  const connect = (app: Calendar) => go(async () => {
    const token = await account.connectors.setFeed(true);
    if (!token) return;
    const url = subscribeUrl(app, feedUrl(token));
    notify(t.created);
    // Si el navegador no deja abrirlo solo, la pantalla que sigue trae el mismo botón.
    if (app === 'apple') location.href = url;
    else open(url, '_blank', 'noreferrer');
  });
  return (
    <main className="page">
      <section>
        <p>{t.intro}</p>
      </section>
      <section>
        {order().map((app, i) => <Button key={app} kind={i ? 'plain' : 'primary'} wide disabled={busy} onPress={() => connect(app)}>{t.connect[app]}</Button>)}
        {error && <p className="field-error" role="alert">{error}</p>}
        <p className="note">{t.accept} {t.computer}</p>
        <p className="note">{t.seen}</p>
      </section>
    </main>
  );
}

function On({ url }: { url: string }) {
  const { notify } = useShell();
  const [app, setApp] = useState<Calendar>('apple');
  const [more, setMore] = useState(false);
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
        {order().map((to, i) => (
          <a key={to} className="btn" data-kind={i ? 'plain' : 'primary'} data-wide href={subscribeUrl(to, url)} {...(to === 'apple' ? {} : { target: '_blank', rel: 'noreferrer' })}>{t.connect[to]}</a>
        ))}
        <p className="note">{t.accept} {t.computer}</p>
        {!more && <div className="actions"><Button kind="text" onPress={() => setMore(true)}>{t.options}</Button></div>}
      </section>
      {more && (
        <>
          <section>
            <div className="card">
              <h2 className="field-name">{t.link}</h2>
              <p className="code">{url}</p>
            </div>
            <Button wide onPress={() => { void copyText(url).then((ok) => notify(ok ? c.copied : c.copyFailed)); }}>{c.copy}</Button>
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
        </>
      )}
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
