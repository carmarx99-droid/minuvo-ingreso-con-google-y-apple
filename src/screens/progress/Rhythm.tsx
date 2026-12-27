import { useMemo } from 'react';
import { rhythm, RHYTHM_WEEKS, type Index, type LocalDate } from '../../domain/index.ts';
import { es, percent } from '../../i18n/es.ts';

const t = es.rhythm;

/** Una barra por día, con su nombre y su número: el gráfico ya es su versión en texto. */
export function RhythmCard({ today, index }: { today: LocalDate; index: Index }) {
  const { days, best, left } = useMemo(() => rhythm(index, today), [index, today]);
  const some = days.some((d) => d.mean !== null);
  return (
    <section>
      <h2 className="quiet-head">{t.title}</h2>
      {!some ? <p className="note">{t.none}</p> : (
        <div className="card">
          <p>{left > 0 ? t.left(left) : best.length ? `${t.best(best.map((d) => es.weekdays[d]!.toLowerCase()))} ${t.use}` : t.even}</p>
          <ul className="rhythm">
            {days.map(({ weekday, mean }) => (
              <li key={weekday} data-best={best.includes(weekday) || undefined}>
                <span className="rhythm-day">{es.weekdays[weekday]}</span>
                <span className="rhythm-bar" aria-hidden="true"><i style={{ width: `${(mean ?? 0) * 100}%` }} /></span>
                <span className="rhythm-n">{mean === null ? <><span aria-hidden="true">–</span><span className="sr-only">{t.noData}</span></> : percent(mean)}</span>
              </li>
            ))}
          </ul>
          <p className="note">{t.note(RHYTHM_WEEKS)}</p>
        </div>
      )}
    </section>
  );
}
