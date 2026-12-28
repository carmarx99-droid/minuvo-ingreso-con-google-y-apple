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
import { useDoors } from './doors.ts';
import { Linked } from './Linked.tsx';

const c = es.connectors;
const t = c.feed;
const APPS = [['apple', t.apps.apple], ['google', t.apps.google], ['outlook', t.apps.outlook]] as const;
type Calendar = (typeof APPS)[number][0];

export function Feed({ data, onAccount }: { data: AppData; onAccount: () => void }) {
  return (
    <WithAccount intro={t.intro} note={t.private} onAccount={onAccount}>
      <Calendars data={data} />
    </WithAccount>
  );
}

/** Primero el calendario de este teléfono; los demás quedan debajo. */
const order = () => (isIos() ? APPS : [APPS[1], APPS[2], APPS[0]]).map(([app]) => app);

/**
 * Google y Outlook se conectan dando permiso. El iPhone, y los que el servidor no tenga listos, con una suscripción privada:
 * ese enlace es la llave, y se puede cambiar o apagar en cualquier momento.
 */
function Calendars({ data: { connectors: { feed, links } } }: { data: AppData }) {
  const { notify } = useShell();
  const { busy, error, go } = useTask();
  const { doors, waiting, enter } = useDoors(links);
  const [more, setMore] = useState(false);
  const linked = (['google', 'outlook'] as const).filter((app) => links[app]);
  const left = order().filter((app) => app === 'apple' || links[app] !== 'on');
  /** Se conecta dando permiso, y no con el enlace. */
  const byDoor = (app: Calendar) => app !== 'apple' && (doors === null || doors[app] !== undefined);
  const byLink = left.filter((app) => !byDoor(app));

  const subscribe = (app: Calendar | null) => go(async () => {
    const token = await account.connectors.setFeed(true);
    if (!token || !app) return;
    const url = subscribeUrl(app, feedUrl(token));
    notify(t.created);
    // Si el navegador no deja abrirlo solo, la pantalla que sigue trae el mismo botón.
    if (app === 'apple') location.href = url;
    else open(url, '_blank', 'noreferrer');
  });
  const button = (app: Calendar, i: number) => {
    const kind = i || linked.length ? 'plain' : 'primary';
    if (app !== 'apple' && byDoor(app)) return <Button key={app} kind={kind} wide disabled={!doors} onPress={() => enter(app)}>{links[app] === 'lost' ? c.permit.again[app] : t.connect[app]}</Button>;
    if (!feed) return <Button key={app} kind={kind} wide disabled={busy} onPress={() => subscribe(app)}>{t.connect[app]}</Button>;
    return <a key={app} className="btn" data-kind={kind} data-wide href={subscribeUrl(app, feedUrl(feed))} {...(app === 'apple' ? {} : { target: '_blank', rel: 'noreferrer' })}>{t.connect[app]}</a>;
  };
  return (
    <main className="page">
      <section>
        <p>{t.intro}</p>
      </section>
      {linked.length > 0 && <Linked kinds={linked} links={links} />}
      <section>
        {left.map(button)}
        {error && <p className="field-error" role="alert">{error}</p>}
        <p className="note" role="status">{waiting ? c.permit.waiting : t.accept}</p>
        {byLink.some((app) => app !== 'apple') && <p className="note">{t.computer}</p>}
        <p className="note">{t.own} {t.private}</p>
        {!more && (
          <div className="actions">
            {feed ? <Button kind="text" onPress={() => setMore(true)}>{t.options}</Button> : <Button kind="text" disabled={busy} onPress={() => { setMore(true); subscribe(null); }}>{t.make}</Button>}
          </div>
        )}
      </section>
      {more && feed && <Private url={feedUrl(feed)} onOff={() => setMore(false)} />}
    </main>
  );
}

/** El enlace privado, para agregarlo a mano en cualquier calendario. */
function Private({ url, onOff }: { url: string; onOff: () => void }) {
  const { notify } = useShell();
  const [app, setApp] = useState<Calendar>('apple');
  const [asking, setAsking] = useState<'renew' | 'stop' | null>(null);
  const { busy, error, setError, go } = useTask();
  const close = () => { setAsking(null); setError(null); };
  const change = (on: boolean) => go(async () => {
    await account.connectors.setFeed(on);
    close();
    notify(on ? t.renewed : t.stopped);
    if (!on) onOff();
  });
  return (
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
      <Sheet open={asking !== null} title={asking === 'stop' ? t.stop : t.renew} onClose={close}>
        <div className="form">
          <p>{asking === 'stop' ? t.stopNote : t.renewNote}</p>
          <Button wide kind={asking === 'stop' ? 'danger' : 'primary'} disabled={busy} onPress={() => change(asking !== 'stop')}>{asking === 'stop' ? t.stop : t.renew}</Button>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
      </Sheet>
    </>
  );
}
