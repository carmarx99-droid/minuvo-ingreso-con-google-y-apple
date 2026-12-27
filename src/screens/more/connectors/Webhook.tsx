import { useState } from 'react';
import { account } from '../../../data/account.ts';
import type { Relayed } from '../../../data/cloud.ts';
import type { AppData } from '../../../data/hooks.ts';
import { HOOK_MAX, hookUrl } from '../../../domain/index.ts';
import { es } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { Field } from '../../../ui/Field.tsx';
import { LinkIcon } from '../../../ui/icons.tsx';
import { Row } from '../../../ui/Row.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';
import { WithAccount } from './Connectors.tsx';

const c = es.connectors;
const t = c.webhook;
const said = ({ result, status = 0 }: Relayed) => (result === 'sent' ? null : result === 'failed' ? t.missed(status) : t[result]);

/** El aviso a la automatización de la persona. Solo la dirección se guarda en su cuenta; lo enviado, no. */
export function Webhook({ data, onAccount }: { data: AppData; onAccount: () => void }) {
  return (
    <WithAccount intro={t.intro} note={t.never} onAccount={onAccount}>
      <Editor key={data.connectors.hook ?? ''} data={data} />
    </WithAccount>
  );
}

function Editor({ data: { connectors: { hook, on }, hookLast } }: { data: AppData }) {
  const { notify } = useShell();
  const [url, setUrl] = useState(hook ?? '');
  const { busy, error, setError, go } = useTask();
  const same = hook !== null && url.trim() === hook;
  const save = () => {
    const to = hookUrl(url);
    if (!to) return setError(t.wrong);
    go(async () => { await account.connectors.setHook(to, true); notify(t.saved); });
  };
  const test = () => go(async () => {
    const problem = said(await account.connectors.test());
    if (problem) setError(problem);
    else notify(t.arrived);
  });
  const last = hookLast ? (hookLast.ok ? t.lastOk : hookLast.status === null ? t.limit : t.lastBad) : t.none;
  return (
    <main className="page">
      <section>
        {on ? <ul className="group"><Row icon={<LinkIcon />} title={c.on} note={last} /></ul> : <p>{t.intro}</p>}
        <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (!same || !on) save(); }}>
          <Field label={t.url} type="url" placeholder={t.urlExample} value={url} onChange={(next) => { setUrl(next); setError(null); }} maxLength={HOOK_MAX} enterKeyHint="done" {...(error ? { error } : {})} />
          {(!same || !on) && <Button kind="primary" wide submit disabled={busy || !url.trim()}>{busy ? t.saving : same ? t.turnOn : t.save}</Button>}
        </form>
        {same && (
          <div className="actions">
            <Button disabled={busy} onPress={test}>{t.test}</Button>
            {on && <Button kind="text" disabled={busy} onPress={() => go(async () => { await account.connectors.setHook(hook, false); notify(t.stopped); })}>{t.stop}</Button>}
            <Button kind="danger" disabled={busy} onPress={() => go(async () => { await account.connectors.setHook(null, false); notify(t.removed); })}>{t.remove}</Button>
          </div>
        )}
      </section>
      <section>
        <h2 className="quiet-head">{t.sends}</h2>
        <ul className="sends">{t.what.map((w) => <li key={w}>{w}</li>)}</ul>
        <p className="note">{t.never}</p>
      </section>
    </main>
  );
}
