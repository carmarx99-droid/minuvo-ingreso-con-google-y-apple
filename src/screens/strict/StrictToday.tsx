import { useRef, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { held } from '../../data/strict.ts';
import { clock, repo } from '../../data/store.ts';
import { closesIn, dutiesOn, fullLogs, pendingOn, quitsAt, recordOf, verdictOf, type Commitment, type Instant, type Item, type LocalDate } from '../../domain/index.ts';
import { es, plainDate } from '../../i18n/es.ts';
import { estricto, leftText } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { useFly } from '../../ui/fly.ts';
import { morphSave } from '../../ui/motion.ts';
import { Row } from '../../ui/Row.tsx';
import { Ticked } from '../../ui/Tick.tsx';
import { useShell } from '../shared.ts';

const t = estricto.today;
/** Con menos de esto, se nombra lo que falta. */
const LATE = 4 * 3_600_000;

export interface StrictTodayProps {
  pact: Commitment;
  data: AppData;
  today: LocalDate;
  now: Instant;
  onItem: (item: Item) => void;
}
/** Hoy durante el reto: la lista entera, cuánto va y cuándo cierra. Nada más. */
export function StrictToday({ pact, data, today, now, onItem }: StrictTodayProps) {
  const { notify, run } = useShell();
  const duties = dutiesOn(pact, data.items, fullLogs(data.logs), today);
  const verdict = verdictOf(duties);
  const done = duties.filter((d) => d.done).length;
  const missing = duties.filter((d) => !d.done);
  const ms = closesIn(today, [held.get()?.zone ?? clock.timeZone, clock.timeZone], now);
  const left = leftText(ms);
  const quit = quitsAt(pact);
  const record = recordOf(pact, 'active', data.allItems, data.logs, today);
  const last = record.days.at(-1);
  /** Días cerrados seguidos sin ninguna marca. */
  const empty = record.days.length - 1 - record.days.findLastIndex((d) => d.done > 0);
  const away = record.days.slice(record.days.length - empty).filter((d) => d.verdict === 'failed').length;
  const seen = record.days.at(-1 - empty);
  const planned = new Set(duties.map((d) => d.item.id));
  const doneNow = new Set(data.logs.filter((l) => l.local_date === today).map((l) => l.item_id));
  const other = [...pendingOn(data.items, data.logs, today), ...data.items.filter((i) => doneNow.has(i.id))].filter((i) => !planned.has(i.id));

  /** Hacia dónde cambió la cuenta desde que se ve: al llegar nada se mueve. */
  const [count, setCount] = useState(done);
  const [way, setWay] = useState<'up' | 'down'>();
  if (done !== count) {
    setCount(done);
    setWay(done > count ? 'up' : 'down');
  }
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const page = useRef<HTMLElement>(null);
  useFly(page, [verdict, done, ms < LATE, quit !== null, ...duties.map((d) => d.item.id), '|', ...other.map((i) => i.id)].join());
  const keep = () => {
    feel('on');
    run(async () => { await morphSave('swap', () => repo.keepPact(pact.id)); notify(estricto.pact.kept); });
  };

  const toggle = (item: Item, was: boolean) => run(async () => {
    setFresh(new Set(was ? [] : [item.id]));
    await (was ? repo.unmark(item.id, today) : repo.mark(item.id, 'full', today));
    if (!was) notify(es.today.marked, () => run(() => repo.unmark(item.id, today)));
  });
  const why = (item: Item) => (item.kind === 'habit' ? t.any : item.due_on === null ? t.noDate : item.due_on < pact.starts_on ? t.before(plainDate(item.due_on, today)) : t.from(plainDate(item.due_on, today)));

  return (
    <main className="page" ref={page}>
      <section className="strict-status">
        {verdict === 'free' ? <p>{t.free}</p> : (
          <>
            <p className="strict-count"><span key={done} data-way={way} data-full={verdict === 'kept' || undefined}>{t.count(done, duties.length)}</span></p>
            <div className="strict-bar" role="progressbar" aria-label={t.list} aria-valuemin={0} aria-valuemax={duties.length} aria-valuenow={done}><i style={{ transform: `scaleX(${done / duties.length})` }} /></div>
            <p role="status" data-fly="estado">{verdict === 'kept' ? t.kept(duties.length) : ms < LATE ? t.pending(missing.map((d) => d.item.title), left) : t.missing(missing.length)}</p>
          </>
        )}
        {(verdict !== 'failed' || ms >= LATE) && <p className="note" data-fly="cierra">{t.closes(left)}</p>}
      </section>
      {duties.length > 0 && (
        <section>
          <h2 className="quiet-head" data-fly="lista">{t.list}</h2>
          <ul className="group">
            {duties.map(({ item, done: was }) => <Row key={item.id} title={item.title} fly={item.id} check={{ checked: was, onChange: () => toggle(item, was), fresh: fresh.has(item.id), firm: true, last: done === duties.length - 1 }} onOpen={() => onItem(item)} />)}
          </ul>
        </section>
      )}
      {quit !== null && (
        <section>
          <p><strong>{estricto.pact.asked(leftText(Date.parse(quit) - Date.parse(now)))}</strong></p>
          <Ticked onTap={keep}><Button wide onPress={keep}>{estricto.pact.keep}</Button></Ticked>
        </section>
      )}
      {last && (
        <section>
          <p className="strict-yesterday" data-fly="ayer">{empty > 1 && seen ? t.away(plainDate(seen.day), away) : t.yesterday(last.verdict, last.done, last.planned)}</p>
        </section>
      )}
      {other.length > 0 && (
        <section>
          <h2 className="quiet-head" data-fly="otras">{t.other}</h2>
          <ul className="group">
            {other.map((item) => <Row key={item.id} title={item.title} note={why(item)} fly={item.id} check={{ checked: doneNow.has(item.id), onChange: () => toggle(item, doneNow.has(item.id)), fresh: fresh.has(item.id), firm: true }} onOpen={() => onItem(item)} />)}
          </ul>
        </section>
      )}
    </main>
  );
}
