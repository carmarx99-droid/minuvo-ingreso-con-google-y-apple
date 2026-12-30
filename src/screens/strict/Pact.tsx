import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { clock, repo } from '../../data/store.ts';
import { addDays, endOf, localDateOf, quitsAt, sameWords, type Commitment, type Instant, type LocalDate } from '../../domain/index.ts';
import { plainDate } from '../../i18n/es.ts';
import { estricto, leftText } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';
import { daysText } from './shared.tsx';
import { Past } from './Sign.tsx';

const t = estricto.pact;

/** Lo que se firmó, a la vista siempre, y la única puerta de salida. */
export function Pact({ pact, data, today, now }: { pact: Commitment; data: AppData; today: LocalDate; now: Instant }) {
  const { notify, run } = useShell();
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const quit = quitsAt(pact);
  return (
    <main className="page">
      <section>
        <h2>{estricto.sign.term(pact.days)}</h2>
        <p>{t.range(plainDate(pact.starts_on, today), plainDate(addDays(endOf(pact), -1), today))}</p>
        <p className="note">{t.signed(plainDate(localDateOf(pact.created_at, clock.timeZone), today))}</p>
      </section>
      <section>
        <h2 className="quiet-head">{t.habits}</h2>
        <ul className="group">{pact.habits.map((h) => <Row key={h.id} title={h.title} value={daysText(h.weekdays)} />)}</ul>
      </section>
      <section>
        <h2 className="quiet-head">{t.rules}</h2>
        <ol className="strict-rules">{estricto.sign.rules.slice(1).map((r) => <li key={r}>{r}</li>)}</ol>
      </section>
      <section>
        <h2 className="quiet-head">{t.quit}</h2>
        {quit !== null ? (
          <>
            <p role="status"><strong>{t.asked(leftText(Date.parse(quit) - Date.parse(now)))}</strong></p>
            <p className="note">{t.askedNote}</p>
            <Button kind="primary" wide onPress={() => run(async () => { await repo.keepPact(pact.id); setAsking(false); setText(''); notify(t.kept); })}>{t.keep}</Button>
          </>
        ) : asking ? (
          <form className="form" noValidate onSubmit={(e) => {
            e.preventDefault();
            if (sameWords(text, t.phrase)) run(() => repo.askQuit(pact.id));
            else setWrong(true);
          }}>
            <p className="note">{t.quitNote}</p>
            <p className="quit-phrase">{t.phrase}</p>
            <Field label={t.field} value={text} onChange={(v) => { setText(v); setWrong(false); }} maxLength={60} enterKeyHint="done" {...(wrong ? { error: t.wrong } : {})} />
            <Button wide submit>{t.ask}</Button>
            <Button kind="text" onPress={() => setAsking(false)}>{t.keep}</Button>
          </form>
        ) : (
          <>
            <p className="note">{t.quitNote}</p>
            <Button wide onPress={() => setAsking(true)}>{t.quit}</Button>
          </>
        )}
      </section>
      <Past data={data} today={today} now={now} />
    </main>
  );
}
