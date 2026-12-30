import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { activeDates, CALM, companion, isArmed, sameWords, waitLeft, type Run } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { useAwake } from '../../session/awake.ts';
import { session } from '../../session/engine.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { FaceDownIcon, MuteIcon } from '../../ui/icons.tsx';
import { Pet } from '../../ui/Pet.tsx';
import { Ring } from '../../ui/Ring.tsx';
import { Breath } from './Breath.tsx';
import { clockText, leftOf, useTick } from './shared.ts';

const t = es.focus;
const q = t.quit;

/** Cómo se llama la mascota; null en «Solo texto»: ahí la consecuencia es la planta. */
export const petOf = (data: AppData): string | null => (data.style === 'companion' ? data.look.name || es.companion.defaultName : null);

/** «Boca abajo»: antes de voltearlo, cuando lo levanta sin haber terminado, y cuando quiere terminar. */
export function Boxed({ run, data, onClose }: { run: Run; data: AppData; onClose: () => void }) {
  if (isArmed(run)) return <Armed onClose={onClose} />;
  return run.quit_at === null ? <Lifted run={run} warn={data.strict ? estricto.focus.warn : q.warn(petOf(data))} /> : <Quit run={run} data={data} />;
}

/** El foco llega al título de cada paso: es lo primero que se oye con un lector de pantalla. */
function useFocus() {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return ref;
}

function Armed({ onClose }: { onClose: () => void }) {
  const awake = useAwake();
  return (
    <main className="page">
      <section className="session">
        <Ring value={1} tone="wait"><span className="ring-icon"><FaceDownIcon /></span></Ring>
        <h2 ref={useFocus()} tabIndex={-1}>{t.boxArm}</h2>
        <p className="note">{t.boxArmNote}</p>
        {awake === 'denied' && <p className="note" role="status">{t.boxSleepy}</p>}
      </section>
      <section className="session-setup">
        <Button wide onPress={session.carryOn}>{t.boxSkip}</Button>
        <Button kind="text" onPress={onClose}>{t.boxCancel}</Button>
      </section>
    </main>
  );
}

/** Suena la alarma. Volver es un toque, y la calla; terminar pide más. */
function Lifted({ run, warn }: { run: Run; warn: string }) {
  return (
    <main className="page">
      <section className="session">
        <Ring value={1} tone="alert"><span className="ring-icon"><FaceDownIcon /></span></Ring>
        <h2 ref={useFocus()} tabIndex={-1} role="alert">{t.boxUp}</h2>
        <p className="note">{t.boxUpNote(leftOf(run, 0).text)}</p>
        {run.room && <p className="note">{es.group.upNote}</p>}
        <Button kind="text" icon={<MuteIcon />} onPress={session.carryOn}>{t.boxMute}</Button>
      </section>
      <section className="session-setup">
        <Button kind="primary" wide onPress={session.carryOn}>{t.boxBack}</Button>
        <p className="note session-warn">{warn}.</p>
        <Button wide onPress={session.stop}>{t.boxStop}</Button>
      </section>
    </main>
  );
}

/** Terminar antes: esperar, desbloquear con calma, o salir ya con su consecuencia. */
function Quit({ run, data }: { run: Run; data: AppData }) {
  const [calm, setCalm] = useState<number | null>(null);
  const at = useTick(true);
  const awake = useAwake();
  const pet = petOf(data);
  const left = waitLeft(run, at);
  const ready = left === 0;
  const text = clockText(left);
  const heading = useFocus();
  useEffect(() => { if (ready) heading.current?.focus(); }, [ready, heading]);
  if (calm !== null && !ready) return <Unlock ms={at - calm} />;
  return (
    <main className="page">
      <section className="session">
        <Ring value={1 - left / run.wait} tone={ready ? undefined : 'alert'}>
          {pet ? <span className="ring-pet"><Pet {...companion({ activeDays: activeDates(data.logs).size, doneToday: 0, rested: false, wilted: !ready })} size={128} /></span>
            : <span className="ring-icon"><FaceDownIcon /></span>}
        </Ring>
        <h2 ref={heading} tabIndex={-1}>{ready ? q.ready : data.strict ? estricto.focus.warn : q.warn(pet)}</h2>
        <p className="note">{ready ? q.readyNote : data.strict ? estricto.focus.note : q.note(pet)}</p>
      </section>
      <section className="session-setup">
        <Button kind="primary" wide onPress={session.carryOn}>{t.boxBack}</Button>
        {ready ? <Button wide onPress={session.part}>{q.end}</Button> : (
          <>
            <div className="quit-wait">
              <p>{q.wait} <b role="timer" aria-label={q.left(text.minutes, text.seconds)}>{text.text}</b></p>
              <p className="note">{q.waitNote}{awake === 'denied' && ` ${t.touch}`}</p>
            </div>
            <Button wide onPress={() => setCalm(at)}>{q.unlock}</Button>
            <p className="note session-warn">{q.unlockNote}</p>
            <Button kind="text" onPress={session.giveUp}>{data.strict ? estricto.focus.now : q.now(pet)}</Button>
          </>
        )}
      </section>
    </main>
  );
}

/** Un minuto de aire y una frase escrita a mano. Si sale de la app, empieza otra vez. */
function Unlock({ ms }: { ms: number }) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  const breathing = ms < CALM;
  const heading = useFocus();
  useEffect(() => { if (!breathing) heading.current?.focus(); }, [breathing, heading]);
  return (
    <main className="page">
      <section className="session">
        {breathing && <Breath ms={ms} />}
        <h2 ref={heading} tabIndex={-1}>{breathing ? q.breathe : q.write}</h2>
        {breathing ? <p className="clock" data-small role="timer">{clockText(CALM - ms).text}</p> : <p className="quit-phrase">{q.phrase}</p>}
      </section>
      <section className="session-setup">
        {!breathing && (
          <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (sameWords(text, q.phrase)) session.unlock(); else setWrong(true); }}>
            <Field label={q.field} value={text} onChange={(v) => { setText(v); setWrong(false); }} maxLength={80} enterKeyHint="done" {...(wrong ? { error: q.wrong } : {})} />
            <Button wide submit>{q.end}</Button>
          </form>
        )}
        <Button kind="primary" wide onPress={session.carryOn}>{t.boxBack}</Button>
      </section>
    </main>
  );
}
