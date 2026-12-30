import { useRef, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { extras, held, setExtra } from '../../data/strict.ts';
import { clock, repo } from '../../data/store.ts';
import { addDays, closesIn, dutiesOn, emergenciesOf, EMERGENCY_EVERY, endOf, fullLogs, localTimeOf, nextEmergency, pendingOn, quitsAt, recordOf, verdictOf, type Commitment, type Instant, type Item, type LocalDate } from '../../domain/index.ts';
import { es, plainDate } from '../../i18n/es.ts';
import { estricto, leftText } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { useFly } from '../../ui/fly.ts';
import { morph, morphSave } from '../../ui/motion.ts';
import { Row } from '../../ui/Row.tsx';
import { shareText } from '../../ui/shareText.ts';
import { Ticked } from '../../ui/Tick.tsx';
import { useShell } from '../shared.ts';
import { useProof } from './Proof.tsx';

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
  const mine = extras.use();
  const logs = fullLogs(data.logs, emergenciesOf(pact, data.logs));
  const duties = dutiesOn(pact, data.items, logs, today);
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

  /** Hoy, si está disponible o ya se está usando. */
  const next = nextEmergency(pact, data.logs, today);
  const used = next === today && data.logs.some((l) => l.local_date === today && l.level === 'micro');
  const emergency = next === today && (used || mine.emergency === today);
  const short = (item: Item) => emergency && planned.has(item.id);
  const proofOf = (item: Item) => (short(item) ? undefined : pact.habits.find((h) => h.id === item.id)?.proof);
  const ends = (item: Item) => planned.has(item.id) && done === duties.length - 1;
  const mark = (item: Item, proof?: { image: string | null }) => run(async () => {
    setFresh(new Set([item.id]));
    await repo.mark(item.id, short(item) ? 'micro' : 'full', today, false, proof);
    notify(es.today.marked, () => run(() => repo.unmark(item.id, today)));
  });
  const prove = useProof((item, image) => {
    feel(ends(item) ? 'complete' : 'on');
    mark(item, { image });
  });
  const toggle = (item: Item, was: boolean) => {
    const proof = proofOf(item);
    if (was) run(async () => { setFresh(new Set()); await repo.unmark(item.id, today); });
    else if (proof) prove.ask(item, proof);
    else mark(item);
  };
  /** La fila de algo por hacer: qué pide o qué basta hoy, y su marca. */
  const checkOf = (item: Item, was: boolean) => ({ checked: was, onChange: () => toggle(item, was), fresh: fresh.has(item.id), firm: true, last: ends(item), asks: proofOf(item) !== undefined });
  const asks = (item: Item) => {
    const proof = proofOf(item);
    return proof ? estricto.proof.asks[proof] : short(item) ? item.micro_action : '';
  };

  /** De noche, primero se deja listo el día siguiente. */
  const tomorrow = addDays(today, 1);
  const ahead = tomorrow < endOf(pact) ? dutiesOn(pact, data.items, logs, tomorrow).map((d) => d.item) : [];
  const tidying = mine.tidy !== today && ahead.length > 0 && localTimeOf(now, clock.timeZone) >= data.closingFrom && localTimeOf(now, clock.timeZone) >= '12:00';
  const failed = last?.verdict === 'failed' && mine.witness !== null && mine.told !== last.day ? last.day : null;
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
      {prove.field}
      {failed !== null && <Tell message={mine.witness!} day={failed} />}
      {tidying ? <Tidy items={ahead} onDone={() => morph('swap', () => setExtra({ tidy: today }))} /> : duties.length > 0 && (
        <section>
          <h2 className="quiet-head" data-fly="lista">{t.list}</h2>
          <ul className="group">
            {duties.map(({ item, done: was }) => <Row key={item.id} title={item.title} note={was ? '' : asks(item)} fly={item.id} check={checkOf(item, was)} onOpen={() => onItem(item)} />)}
          </ul>
        </section>
      )}
      {!tidying && missing.length > 0 && <Emergency on={emergency} used={used} next={next} today={today} />}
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
      {!tidying && other.length > 0 && (
        <section>
          <h2 className="quiet-head" data-fly="otras">{t.other}</h2>
          <ul className="group">
            {other.map((item) => <Row key={item.id} title={item.title} note={why(item)} fly={item.id} check={checkOf(item, doneNow.has(item.id))} onOpen={() => onItem(item)} />)}
          </ul>
        </section>
      )}
    </main>
  );
}

/** El día fallado se le cuenta a alguien. Va primero y se queda hasta enviarlo, pero no tapa el día de hoy. */
function Tell({ message, day }: { message: string; day: LocalDate }) {
  const { notify, run } = useShell();
  const w = estricto.witness;
  const send = () => run(async () => {
    const how = await shareText(message);
    if (!how) return;
    feel('seal');
    morph('swap', () => setExtra({ told: day }));
    notify(how === 'copied' ? w.copied : w.sent);
  });
  return (
    <section>
      <h2 className="quiet-head" data-fly="testigo">{w.title}</h2>
      <p className="quit-phrase">{message}</p>
      <Button kind="primary" wide onPress={send}>{w.send}</Button>
    </section>
  );
}

/** Treinta segundos: lo de mañana, uno por uno. Al terminar vuelve la lista de hoy. */
function Tidy({ items, onDone }: { items: readonly Item[]; onDone: () => void }) {
  const { notify } = useShell();
  const [ready, setReady] = useState<ReadonlySet<string>>(new Set());
  const toggle = (id: string) => {
    const next = new Set(ready);
    if (!next.delete(id)) next.add(id);
    setReady(next);
    if (items.every((i) => next.has(i.id))) { onDone(); notify(estricto.tidy.done); }
  };
  return (
    <section>
      <h2 className="quiet-head" data-fly="noche">{estricto.tidy.title}</h2>
      <p className="note">{estricto.tidy.note}</p>
      <ul className="group">
        {items.map((i) => <Row key={i.id} title={i.title} check={{ checked: ready.has(i.id), onChange: () => toggle(i.id), firm: true, fresh: ready.has(i.id), last: ready.size === items.length - 1 }} />)}
      </ul>
    </section>
  );
}

/** Uno cada 14 días. Pedirlo no lo gasta: lo gasta la primera marca. */
function Emergency({ on, used, next, today }: { on: boolean; used: boolean; next: LocalDate; today: LocalDate }) {
  const [asking, setAsking] = useState(false);
  const e = estricto.emergency;
  const open = (yes: boolean) => morph('swap', () => setAsking(yes));
  const use = (yes: boolean) => {
    feel(yes ? 'seal' : 'off');
    morph('swap', () => { setAsking(false); setExtra({ emergency: yes ? today : null }); });
  };
  return (
    <section>
      <h2 className="quiet-head" data-fly="emergencia">{e.title}</h2>
      {next !== today ? <p className="note">{e.next(plainDate(next, today))}</p> : on ? (
        <>
          <p role="status">{e.on}</p>
          {!used && <Button kind="text" onPress={() => use(false)}>{e.no}</Button>}
        </>
      ) : asking ? (
        <>
          <p>{e.note}</p>
          <p className="note">{e.sure(plainDate(addDays(today, EMERGENCY_EVERY), today))}</p>
          <Ticked onTap={() => use(true)}><Button wide onPress={() => use(true)}>{e.use}</Button></Ticked>
          <Button kind="text" onPress={() => open(false)}>{e.no}</Button>
        </>
      ) : <Button kind="text" onPress={() => open(true)}>{e.ask}</Button>}
    </section>
  );
}
