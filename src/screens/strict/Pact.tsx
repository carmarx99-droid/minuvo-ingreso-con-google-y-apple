import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { clock, repo } from '../../data/store.ts';
import { extras } from '../../data/strict.ts';
import { addDays, canWin, endOf, localDateOf, quitsAt, recordOf, sameWords, stageOf, WIN_SHARE, type Commitment, type Instant, type LocalDate, type Term } from '../../domain/index.ts';
import { plainDate } from '../../i18n/es.ts';
import { estricto, leftText } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { Field } from '../../ui/Field.tsx';
import { morph, morphSave } from '../../ui/motion.ts';
import { Prizes } from '../../ui/Prizes.tsx';
import { Ticked } from '../../ui/Tick.tsx';
import { useShell } from '../shared.ts';
import { SignedRows } from './Proof.tsx';
import { rulesOf } from './shared.tsx';
import { Past } from './Sign.tsx';

const t = estricto.pact;

/** Lo que se firmó, a la vista siempre, y la única puerta de salida. */
export function Pact({ pact, data, today, now }: { pact: Commitment; data: AppData; today: LocalDate; now: Instant }) {
  const { notify, run } = useShell();
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const [misses, setMisses] = useState(0);
  const { witness } = extras.use();
  const quit = quitsAt(pact);
  const reachable = canWin(pact, recordOf(pact, stageOf(pact, now, today), data.allItems, data.logs, today));
  const open = (on: boolean) => {
    feel(on ? 'warn' : 'on');
    morph('swap', () => setAsking(on));
  };
  const ask = () => {
    if (sameWords(text, t.phrase)) {
      feel('seal');
      return run(() => morphSave('swap', () => repo.askQuit(pact.id)));
    }
    feel('wrong');
    setWrong(true);
    setMisses(misses + 1);
  };
  const keep = () => {
    feel('on');
    run(async () => { await morphSave('swap', async () => { await repo.keepPact(pact.id); setAsking(false); setText(''); }); notify(t.kept); });
  };
  return (
    <main className="page">
      <section>
        <h2>{estricto.sign.term(pact.days)}</h2>
        <p>{t.range(plainDate(pact.starts_on, today), plainDate(addDays(endOf(pact), -1), today))}</p>
        <p className="note">{t.signed(plainDate(localDateOf(pact.created_at, clock.timeZone), today))}</p>
      </section>
      <section>{reachable ? <Prizes days={pact.days as Term} look={data.look} pet={data.usual === 'companion'} /> : <p className="note">{estricto.prizes.out(WIN_SHARE)}</p>}</section>
      <section>
        <h2 className="quiet-head">{t.habits}</h2>
        <SignedRows habits={pact.habits} />
      </section>
      <section>
        <h2 className="quiet-head">{t.rules}</h2>
        <ol className="strict-rules">{rulesOf(pact.habits, witness).slice(1).map((r) => <li key={r}>{r}</li>)}</ol>
      </section>
      <section>
        <h2 className="quiet-head">{t.quit}</h2>
        {quit !== null ? (
          <>
            <p role="status"><strong>{t.asked(leftText(Date.parse(quit) - Date.parse(now)))}</strong></p>
            <p className="note">{t.askedNote}</p>
            <Ticked onTap={keep}><Button kind="primary" wide onPress={keep}>{t.keep}</Button></Ticked>
          </>
        ) : asking ? (
          <form className="form" noValidate onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}>
            <p className="note">{t.quitNote}</p>
            <p className="quit-phrase">{t.phrase}</p>
            <div key={misses} className={misses ? 'strict-no' : undefined}>
            <Field label={t.field} value={text} onChange={(v) => { setText(v); setWrong(false); }} maxLength={60} enterKeyHint="done" {...(wrong ? { error: t.wrong } : {})} />
            </div>
            <Ticked onTap={ask}><Button wide submit>{t.ask}</Button></Ticked>
            <Button kind="text" onPress={() => open(false)}>{t.keep}</Button>
          </form>
        ) : (
          <>
            <p className="note">{t.quitNote}</p>
            <Ticked onTap={() => open(true)}><Button wide onPress={() => open(true)}>{t.quit}</Button></Ticked>
          </>
        )}
      </section>
      <Past data={data} today={today} now={now} />
    </main>
  );
}
