import { account } from '../../../data/account.ts';
import type { Instant } from '../../../domain/index.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { decimal, es } from '../../../i18n/es.ts';
import { dayOf, useRemote } from './shared.ts';

interface Ratings { count: number; mean: number | null; latest: { stars: number; review: string; may_show: boolean; created_at: Instant }[] }
const load = () => account.admin<Ratings>('admin_ratings');

/** Lo que opinan. Solo se puede publicar una reseña que traiga el permiso. */
export function Ratings() {
  const { data, failed } = useRemote(load);
  return (
    <section>
      <h2 className="quiet-head">{t.ratings}</h2>
      {data === null ? <p className="note" role="status">{failed ? t.hooks.down : t.checking}</p>
        : data.count === 0 ? <p className="note">{t.noRatings}</p> : (
          <>
            <p>{t.mean(decimal(data.mean ?? 0), data.count)}</p>
            <ul className="group admin-state">
              {data.latest.map((r, i) => (
                <li key={i}><p>{es.rating.stars(r.stars)}{r.review && `: ${r.review}`}</p><p className="note">{dayOf(r.created_at)}{r.review && `. ${r.may_show ? t.mayShow : t.mayNotShow}`}</p></li>
              ))}
            </ul>
          </>
        )}
    </section>
  );
}
