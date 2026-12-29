import { account } from '../../../data/account.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { useRemote } from './shared.ts';

interface Row { channel: string; event: string; n: number }
const counts = () => account.admin<Row[]>('admin_counts');
const EVENTS = Object.keys(t.counted) as (keyof typeof t.counted)[];

/** El conteo sin identificadores: cuántas veces pasó cada cosa, y por qué enlace llegaron. */
export function Usage() {
  const { data } = useRemote(counts);
  if (!data) return null;
  const total = (event: string) => data.filter((r) => r.event === event).reduce((n, r) => n + r.n, 0);
  const by = (event: string) => data.filter((r) => r.event === event && r.channel !== 'directo').map((r) => `${t.channels[r.channel] ?? r.channel} ${r.n}`).join(' · ');
  return (
    <section className="card admin-sum admin-usage">
      <h2 className="quiet-head">{t.usage}</h2>
      {data.length === 0 ? <p className="note">{t.usageNone}</p> : (
        <dl>{EVENTS.map((event) => <div key={event}><dt>{t.counted[event]}{by(event) && <span className="note"> ({by(event)})</span>}</dt><dd>{total(event)}</dd></div>)}</dl>
      )}
    </section>
  );
}
