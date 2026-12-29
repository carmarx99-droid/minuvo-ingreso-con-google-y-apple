import { useState } from 'react';
import { account } from '../../../data/account.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { Button } from '../../../ui/Button.tsx';
import { Segments } from '../../../ui/Segments.tsx';
import { Data } from './Data.tsx';
import { Events } from './Events.tsx';
import { People } from './People.tsx';
import { useRemote, type Overview } from './shared.ts';
import { State } from './State.tsx';
import { Usage } from './Usage.tsx';
import './admin.css';

const TABS = [['people', t.tabs.people], ['events', t.tabs.events], ['state', t.tabs.state], ['data', t.tabs.data]] as const;
const STATS = ['users', 'grace', 'canceled', 'refunded'] as const;
const overview = () => account.admin<Overview>('admin_overview');

/** Compras y usuarios. Solo la ve quien administra; si alguien más llegara aquí, el servidor no le respondería nada. */
export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('people');
  const { data, failed, busy, again } = useRemote(overview);
  return (
    <main className="page">
      <section className="card admin-sum" aria-busy={busy}>
        <p className="admin-main"><strong>{data ? data.plus : '–'}</strong> {t.plus}</p>
        <dl>{STATS.map((k) => <div key={k}><dt>{t.stats[k]}</dt><dd>{data ? data[k] : '–'}</dd></div>)}</dl>
        {failed && <p className="field-error" role="alert">{t.hooks.down}. <Button kind="text" onPress={again}>{t.retry}</Button></p>}
      </section>
      {data !== null && data.unclaimed > 0 && <p className="note">{t.unclaimed(data.unclaimed)}</p>}
      {data !== null && data.waiting > 0 && <p className="notice">{t.waiting(data.waiting)}</p>}
      <Usage />
      <Segments label={t.label} options={TABS} value={tab} onChange={setTab} />
      {tab === 'people' && <People onChanged={again} />}
      {tab === 'events' && <Events />}
      {tab === 'state' && <State />}
      {tab === 'data' && <Data products={data?.products ?? []} onSaved={again} />}
    </main>
  );
}
