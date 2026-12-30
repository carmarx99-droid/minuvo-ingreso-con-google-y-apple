import { useState } from 'react';
import { useAccount } from '../../data/account.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { startExtras } from '../../data/strict.ts';
import { addDays, dayNumber, endOf, openDayOf, recordOf, stageOf, TERMS, TRIAL_DAYS, trialUsed, type Commitment, type Instant, type LocalDate, type Proof, type UUID } from '../../domain/index.ts';
import { es, plainDate } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { morph, morphSave } from '../../ui/motion.ts';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';
import { SignedRows } from './Proof.tsx';
import { DayPicker, HoldButton, rulesOf } from './shared.tsx';

const t = estricto.sign;
const p = estricto.proof;
const KINDS = (['none', 'photo', 'code'] as const).map((k) => [k, p.kinds[k]] as const);
const EVERY = [0, 1, 2, 3, 4, 5, 6];

export interface SignProps {
  data: AppData;
  today: LocalDate;
  now: Instant;
  onPlus: () => void;
}
/** Más → Modo Estricto, fuera de un reto: firmar, esperar a mañana y ver los anteriores. */
export function Sign(props: SignProps) {
  const { data, today, now } = props;
  const waiting = data.pacts.find((c) => stageOf(c, now, today) === 'waiting');
  return (
    <main className="page">
      {waiting ? <Waiting pact={waiting} today={today} /> : <Form {...props} />}
      <Past data={data} today={today} now={now} />
    </main>
  );
}

function Waiting({ pact, today }: { pact: Commitment; today: LocalDate }) {
  const { notify, run } = useShell();
  const w = estricto.waiting;
  return (
    <section>
      <h2>{w.title(pact.days)}</h2>
      <p>{estricto.pact.range(plainDate(pact.starts_on, today), plainDate(addDays(endOf(pact), -1), today))}</p>
      <SignedRows habits={pact.habits} />
      <p className="note">{w.note}</p>
      <Button wide onPress={() => run(async () => { await morphSave('swap', () => repo.cancelPact(pact.id)); notify(w.cancelled); })}>{w.cancel}</Button>
    </section>
  );
}

function Form({ data, today, onPlus }: SignProps) {
  const { notify, run } = useShell();
  const { user } = useAccount();
  const { plus } = data;
  const trial = !plus && !trialUsed(data.pacts);
  const habits = data.items.filter((i) => i.kind === 'habit');
  const [step, setStep] = useState(0);
  const [term, setTerm] = useState<number>(plus ? 30 : TRIAL_DAYS);
  /** Los que entran, con sus días. Lo pausado no entra solo. */
  const [chosen, setChosen] = useState<ReadonlyMap<UUID, number[]>>(() => new Map(habits.filter((h) => h.paused_at === null).map((h) => [h.id, h.weekdays ?? []])));
  const put = (id: UUID, days: number[] | null) => setChosen((old) => {
    const next = new Map(old);
    if (days) next.set(id, days);
    else next.delete(id);
    return next;
  });
  const [proofs, setProofs] = useState<ReadonlyMap<UUID, Proof>>(new Map());
  const [witness, setWitness] = useState<string | null>(null);
  const signed = habits.filter((h) => chosen.has(h.id));
  const terms = signed.map((h) => {
    const proof = proofs.get(h.id);
    return { id: h.id, title: h.title, weekdays: chosen.get(h.id)!, ...(proof ? { proof } : {}) };
  });
  const ready = signed.length > 0 && signed.every((h) => chosen.get(h.id)!.length > 0);
  const from = addDays(today, 1);
  const move = (to: number) => morph(to > step ? 'push' : 'back', () => setStep(to), () => scrollTo(0, 0));

  if (!plus && !trial) return (
    <section>
      <p>{t.intro}</p>
      <p>{t.trialUsed}</p>
      <Button kind="primary" wide onPress={onPlus}>{t.seePlus}</Button>
    </section>
  );
  return (
    <section className="strict-sign">
      <p className="note">{t.at(step + 1)}</p>
      <h2>{t.steps[step]}</h2>
      {step === 0 && (
        <>
          <p>{t.intro}</p>
          <div className="strict-terms" role="group" aria-label={t.steps[0]}>
            {(trial ? [TRIAL_DAYS, ...TERMS] : TERMS).map((n) => {
              const mine = n === TRIAL_DAYS || plus;
              return (
                <button key={n} type="button" className="strict-term" aria-pressed={mine ? term === n : undefined} onClick={() => (mine ? setTerm(n) : onPlus())}>
                  <strong>{t.term(n)}</strong>
                  <span className="note">{n === TRIAL_DAYS ? t.trial : mine ? '' : t.plus}</span>
                </button>
              );
            })}
          </div>
          <Button kind="primary" wide onPress={() => move(1)}>{t.next}</Button>
        </>
      )}
      {step === 1 && (
        <>
          <p>{habits.length ? t.which : t.none}</p>
          <ul className="group">
            {habits.map((h) => {
              const days = chosen.get(h.id);
              return (
                <Row key={h.id} title={h.title} check={{ checked: days !== undefined, onChange: (on) => put(h.id, on ? (h.weekdays ?? EVERY) : null) }} expanded={days !== undefined}>
                  {days && <DayPicker label={`${es.editor.days}: ${h.title}`} value={days} onChange={(next) => put(h.id, next)} />}
                  {days?.length === 0 && <p className="note" role="status">{t.noDays}</p>}
                </Row>
              );
            })}
          </ul>
          {habits.length > signed.length && <p className="note">{t.out}</p>}
          <p className="note">{t.tasks}</p>
          {signed.length === 0 && habits.length > 0 && <p className="note" role="status">{t.needOne}</p>}
          <Button kind="primary" wide disabled={!ready} onPress={() => move(2)}>{t.next}</Button>
          <Button kind="text" onPress={() => move(0)}>{t.back}</Button>
        </>
      )}
      {step === 2 && (
        <>
          <p>{t.harder}</p>
          <ul className="group">
            {signed.map((h) => (
              <Row key={h.id} title={h.title} expanded>
              <Segments label={`${p.label}: ${h.title}`} options={KINDS} value={proofs.get(h.id) ?? 'none'} onChange={(kind) => setProofs((old) => {
                const next = new Map(old);
                if (kind === 'none') next.delete(h.id);
                else next.set(h.id, kind);
                return next;
              })} />
              {proofs.has(h.id) && <p className="note" role="status">{p.notes[proofs.get(h.id)!]}</p>}
              </Row>
            ))}
          </ul>
          <ul className="group">
            <Row title={t.witness} note={t.witnessNote} check={{ checked: witness !== null, onChange: (on) => setWitness(on ? t.messageUsual : null) }} expanded={witness !== null}>
              <Field label={t.message} value={witness ?? ''} onChange={setWitness} maxLength={160} multiline rows={2} />
            </Row>
          </ul>
          <Button kind="primary" wide onPress={() => move(3)}>{t.next}</Button>
          <Button kind="text" onPress={() => move(1)}>{t.back}</Button>
        </>
      )}
      {step === 3 && (
        <>
          <p><strong>{t.summary(term, plainDate(from, today), plainDate(addDays(from, term - 1), today))}</strong></p>
          <SignedRows habits={terms} plain />
          <ol className="strict-rules">{rulesOf(terms, witness).map((r) => <li key={r}>{r}</li>)}</ol>
          <p className="strict-warn">{t.warn}</p>
          {!user && <p className="strict-warn">{t.noAccount}</p>}
          <HoldButton label={t.hold} busy={t.holding} onDone={() => run(async () => {
            await morphSave('push', async () => {
              await repo.signPact({ days: term, habits: terms }, plus);
              startExtras(witness?.trim() || null);
              scrollTo(0, 0);
            });
            notify(t.signed);
          })} />
          <Button kind="text" onPress={() => move(2)}>{t.back}</Button>
        </>
      )}
    </section>
  );
}

/** Lo ya terminado no se borra, tampoco lo abandonado. */
export function Past({ data, today, now }: Pick<SignProps, 'data' | 'today' | 'now'>) {
  const past = data.pacts.filter((c) => c.closed_at !== null);
  if (past.length === 0) return null;
  return (
    <section>
      <h2 className="quiet-head">{estricto.past.title}</h2>
      <ul className="group">
        {past.map((c) => {
          const stage = stageOf(c, now, today);
          const r = recordOf(c, stage, data.allItems, data.logs, today);
          return (
            <Row key={c.id} title={stage === 'quit' ? estricto.past.quit(dayNumber(c, openDayOf(c, stage, today)), c.days) : estricto.past.done(c.days)}
              note={estricto.past.note(r.kept, r.failed)} value={plainDate(c.starts_on, today)} />
          );
        })}
      </ul>
    </section>
  );
}
