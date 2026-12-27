import { account } from '../../../data/account.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { Button } from '../../../ui/Button.tsx';
import { momentOf, useRemote, type Done, type Sent } from './shared.ts';

const load = () => account.admin<{ events: Sent[]; actions: Done[] }>('admin_events');
/** Lo que necesita que alguien lo mire. */
const helpFor = ({ outcome, product }: Sent) => (outcome === 'unknown_offer' ? t.unknownOffer(product ?? '?') : outcome === 'review' ? t.review : null);

/** Los últimos avisos de Hotmart, con lo que hizo la app con cada uno, y los cambios hechos desde este panel. */
export function Events() {
  const { data, failed, busy, again } = useRemote(load);
  return (
    <>
      <section>
        <h2 className="quiet-head">{t.eventsTitle}</h2>
        {data === null ? <p className="note" role="status">{failed ? t.hooks.down : t.checking}</p>
          : data.events.length === 0 ? <p className="note">{t.noEvents}</p>
            : (
              <ul className="group admin-events">
                {data.events.map((e) => (
                  <li key={e.id} data-warn={helpFor(e) !== null || undefined}>
                    <p className="admin-event"><strong>{t.event(e.event)}</strong> <span>{t.outcome(e.outcome)}</span></p>
                    <p>{e.email ?? t.noEmail}{e.value && `, ${e.currency ?? ''} ${e.value}`}</p>
                    <p className="note">{momentOf(e.received_at)}</p>
                    {helpFor(e) && <p className="note">{helpFor(e)}</p>}
                  </li>
                ))}
              </ul>
            )}
        <Button wide disabled={busy} onPress={again}>{t.refresh}</Button>
      </section>
      {data !== null && data.actions.length > 0 && (
        <section>
          <h2 className="quiet-head">{t.actions}</h2>
          <ul className="group admin-events">
            {data.actions.map((a, i) => <li key={i}><p>{t.action(a.action, a.email, a.detail)}</p><p className="note">{momentOf(a.at)}</p></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
