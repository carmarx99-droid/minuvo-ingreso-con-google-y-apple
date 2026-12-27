import { useMemo, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { EACH_SIDE, goodDays, type Compared, type Index, type LocalDate } from '../../domain/index.ts';
import { decimal, es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Row } from '../../ui/Row.tsx';
import { TurnOnClosing } from './shared.tsx';

const t = es.patterns;
const FEW = 3;

/** Compara el ánimo con y sin cada hábito. Mientras no haya datos suficientes, dice cuántos faltan en vez de adivinar. */
export function Patterns({ today, data, index }: { today: LocalDate; data: AppData; index: Index }) {
  const [all, setAll] = useState(false);
  const { found, unclear, waiting } = useMemo(() => goodDays(index, today), [index, today]);
  const closing = data.active.has('closing');
  const none = found.length + unclear.length + waiting.length === 0;
  return (
    <section>
      <h2 className="quiet-head">{t.title}</h2>
      {found.map((c) => <Finding key={c.habit.id} c={c} />)}
      {found.length > 0 && <p className="note">{t.caution}</p>}
      {unclear.length > 0 && <p className="note">{unclear.length <= FEW ? t.unclear(unclear.map((c) => c.habit.title).join(', ')) : t.unclearMany(unclear.length)}</p>}
      {none ? <p className="note">{t.noHabits}</p> : found.length + unclear.length === 0 && <p className="note">{t.note(EACH_SIDE)}</p>}
      {!closing ? !none && <TurnOnClosing data={data} note={es.year.noClosing} /> : waiting.length > 0 && (
        <>
          <ul className="group" aria-label={t.collecting}>
            {(all ? waiting : waiting.slice(0, FEW)).map(({ habit, ...n }) => (
              <Row key={habit.id} title={habit.title} note={t.waiting(Math.min(n.with, EACH_SIDE), Math.min(n.without, EACH_SIDE), EACH_SIDE)} />
            ))}
          </ul>
          {!all && waiting.length > FEW && <Button kind="text" onPress={() => setAll(true)}>{t.more(waiting.length - FEW)}</Button>}
        </>
      )}
    </section>
  );
}

/** De 1 a 5 en la escala del ánimo. */
const place = (mean: number) => `${((mean - 1) / 4) * 100}%`;

function Finding({ c }: { c: Compared }) {
  const [low, high] = [Math.min(c.with.mean, c.without.mean), Math.max(c.with.mean, c.without.mean)];
  return (
    <article className="card finding">
      <div className="head-line">
        <h3>{c.habit.title}</h3>
        <b data-up={c.diff > 0 || undefined}>{t.diff(decimal(c.diff, true))}</b>
      </div>
      <div className="scale" aria-hidden="true">
        <i className="scale-gap" style={{ left: place(low), right: `calc(100% - ${place(high)})` }} />
        <i className="scale-dot" style={{ left: place(c.without.mean) }} />
        <i className="scale-dot" data-on style={{ left: place(c.with.mean) }} />
      </div>
      <p>{t.means(decimal(c.with.mean), decimal(c.without.mean))}</p>
      <p className="note">{t.days(c.with.n, c.without.n)}{c.diff < 0 ? ` ${t.lower}` : ''}</p>
    </article>
  );
}
