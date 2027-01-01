import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import {
  activeDates, bloomOf, canPause, companion, canReopen, elapsed, growth, inLobby, isArmed, isPaused, plantSize, remaining, type Item, type Run, type UUID,
} from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { isIos } from '../../pwa.ts';
import { useAwake } from '../../session/awake.ts';
import { useSensor } from '../../session/facedown.ts';
import { session } from '../../session/engine.ts';
import { focusPrefs } from '../../session/prefs.ts';
import { prepare, retry, useSound } from '../../session/sound.ts';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { buzz, sound as chirp } from '../../ui/feedback.ts';
import { InboxIcon } from '../../ui/icons.tsx';
import { morph } from '../../ui/motion.ts';
import { Pet } from '../../ui/Pet.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Ring } from '../../ui/Ring.tsx';
import { useShell } from '../shared.ts';
import { Boxed, petOf } from './Boxed.tsx';
import { Breath } from './Breath.tsx';
import { Circle, Lobby, useWithered } from './Group.tsx';
import { isTicking, leftOf, useTick } from './shared.ts';
import { SoundPicker } from './SoundPicker.tsx';

const t = es.focus;
const r = es.routines;

export interface SessionProps {
  run: Run;
  data: AppData;
  /** null si el módulo de pendientes está apagado. */
  onNote: (() => void) | null;
  /** Es la primera acción de esta persona: al hacerla se ofrece repetirla. */
  first: UUID | null;
  /** Cierra la sesión y vuelve a donde empezó. */
  onClose: () => void;
  /** Sin Plus: lleva a la vista previa de la semana. */
  onWeek?: () => void;
}

export const Session = (props: SessionProps) => (props.run.over_at !== null ? <Finished {...props} />
  : inLobby(props.run) ? <Lobby data={props.data} />
  : isArmed(props.run) || props.run.box === 'up' ? <Boxed key={`${props.run.box}:${props.run.quit_at}`} run={props.run} data={props.data} onClose={props.onClose} /> : <Running {...props} />);

/** Lo que se dibuja crece con toda la sesión, no con cada paso. */
const fullSize = (run: Run) => plantSize(run.steps.reduce((n, s) => n + s.seconds, 0));

function useMark(run: Run, data: AppData, first: UUID | null) {
  const { notify, run: work } = useShell();
  const find = (id: UUID | null | undefined) => data.items.find((i) => i.id === id) ?? null;
  const done = (id: UUID) => data.logs.some((l) => l.item_id === id && l.local_date === run.local_date);
  const mark = (id: UUID) => work(async () => {
    if (done(id)) return; // ya estaba: no cambia cómo se hizo
    if (data.strict) feel('on');
    else {
      feel('on');
      chirp('pop');
      buzz('done');
    }
    await repo.mark(id, run.level, run.local_date, true); // la sesión cuenta para el día en que empezó
    if (id === first) notify(es.first.keepAsk, () => work(async () => { await repo.repeatDaily(id); notify(es.first.kept); }), es.first.keepYes);
    else notify(es.today.marked, () => work(() => repo.unmark(id, run.local_date, true)));
  });
  return { find, done, mark };
}

function Running({ run, data, first, onNote, onClose }: SessionProps) {
  const at = useTick(isTicking(run));
  const { find, mark } = useMark(run, data, first);
  const awake = useAwake();
  const sensor = useSensor();
  const { sound } = focusPrefs.use();
  useEffect(() => { prepare(sound); }, [sound]);
  const withered = useWithered(run);
  const paused = isPaused(run);
  const left = leftOf(run, at);
  const step = run.steps[run.index]!;
  const next = run.steps[run.index + 1];
  const waiting = run.kind === 'routine' && remaining(run, at) === 0;
  const item = find(step.item_id);
  const heading = useHeading(run.index);

  return (
    <main className="page" data-grid>
      <section className="session" data-block="sky" data-kind={run.kind}>
        {run.kind === 'breathe' ? <Breath ms={elapsed(run, at)} paused={paused} />
          : (
            // El anillo es el paso; la planta, toda la sesión. La mascota acompaña.
            <Ring value={1 - remaining(run, at) / run.length} big>
              <div className="ring-pair">
                {!data.strict && <Plant size={fullSize(run)} grown={growth(run, at)} bloom={bloomOf(run.room ?? run.id)} dry={run.dried || withered} width={84} />}
                {data.style === 'companion' && <Pet energy={data.days.find((d) => d.local_date === run.local_date)?.energy ?? 'low'} {...companion({ activeDays: activeDates(data.logs).size, doneToday: 0, rested: false, wilted: false })} size={104} />}
              </div>
            </Ring>
          )}
        {run.kind === 'routine' && <p className="note">{r.at(run.index + 1, run.steps.length)}</p>}
        {step.title && run.kind !== 'breathe' && <h2 ref={heading} tabIndex={-1}>{step.title}</h2>}
        <p className="clock" role="timer" data-small={run.kind === 'breathe' || undefined} aria-label={t.left(left.minutes, left.seconds)}>{left.text}</p>
        <p className="note">
          {paused ? t.paused : waiting ? r.waiting : run.kind === 'routine' ? (next ? r.next(next.title) : r.last) : run.dried ? (data.strict ? estricto.focus.left : t.dried) : run.box === 'down' ? t.boxDown : run.box ? (sensor === 'on' ? t.boxHeld : t.boxOpen) : run.strict ? (data.strict ? estricto.focus.out : t.strictOn) : ''}
        </p>
        {run.room && <Circle run={run} data={data} />}
        {run.strict && !run.box && !run.dried && awake === 'denied' && <p className="note">{data.strict ? estricto.focus.sleepy : t.sleepy}</p>}
      </section>

      <section className="session-setup">
        {run.kind === 'routine' && (
          <Button kind="primary" wide onPress={() => { if (item) mark(item.id); session.next(); }}>{r.done}</Button>
        )}
        {run.level === 'micro' && item && (
          <Button kind="primary" wide onPress={() => { mark(item.id); session.stop(); onClose(); }}>{es.today.done}</Button>
        )}
        <div className="actions session-actions">
          {canPause(run) && !waiting && <Button onPress={paused ? session.resume : session.pause}>{paused ? t.resume : t.pause}</Button>}
          {run.kind === 'routine' && <Button onPress={session.extend}>{r.more}</Button>}
          {run.kind === 'routine' && <Button onPress={session.next}>{r.skip}</Button>}
          {run.kind !== 'routine' && <Button onPress={session.stop}>{t.stop}</Button>}
        </div>
        {run.kind === 'routine' && <Button kind="text" onPress={session.stop}>{t.stop}</Button>}
      </section>

      <section>
        <SoundPicker value={sound} onChange={session.setSound} />
        <SoundNote key={sound} silent={sound === 'silence' || paused} strict={run.strict} />
        {onNote && <Button kind="text" icon={<InboxIcon />} onPress={onNote}>{t.note}</Button>}
      </section>
      {data.strict && run.dried && <Gone run={run} item={item} data={data} />}
      {run.box && createPortal(<div className="dim" data-on={run.box === 'down' || undefined} aria-hidden="true" onClick={session.lift} />, document.body)}
    </main>
  );
}

let answered: UUID | null = null;
/** Volvió después de salirse: antes de seguir, su propia regla en una pantalla negra. Una vez por sesión. */
function Gone({ run, item, data }: { run: Run; item: Item | null; data: AppData }) {
  const [open, setOpen] = useState(answered !== run.id);
  const g = estricto.focus;
  const cue = data.systems.find((s) => s.id === item?.system_id)?.cue;
  const back = () => { feel('on'); answered = run.id; morph('swap', () => setOpen(false)); };
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    feel('warn');
    box.current?.showModal();
  }, [open]);
  if (!open) return null;
  return createPortal(
    <dialog ref={box} className="strict-gone" aria-labelledby="strict-gone" onCancel={(e) => { e.preventDefault(); back(); }}>
      <h2 id="strict-gone">{g.gone}</h2>
      {item && <p className="strict-gone-what">{item.title}</p>}
      {cue && <p><small>{g.mine}</small>{cue}</p>}
      {item?.identity && <p><small>{g.who}</small>{item.identity}</p>}
      <p>{g.still}</p>
      <Button kind="primary" wide onPress={back}>{g.again}</Button>
    </dialog>, document.body);
}

/** Lo que pasa con el sonido, dicho claro. Nunca detiene el tiempo. */
function SoundNote({ silent, strict }: { silent: boolean; strict: boolean }) {
  const state = useSound();
  const [helped, setHelped] = useState(false);
  if (silent || state === 'off') return null;
  if (state === 'stopped' || state === 'failed')
    return (
      <div className="notice sound-note" role="status">
        <p>{state === 'stopped' ? t.soundStopped : t.soundFailed}</p>
        <Button kind="text" onPress={retry}>{state === 'stopped' ? t.soundResume : t.soundRetry}</Button>
      </div>
    );
  return (
    <>
      {!strict && <p className="note">{t.lockable}</p>}
      {isIos() && (helped ? <p className="note" role="status">{t.noSoundHelp}</p>
        : <Button kind="text" onPress={() => { retry(); setHelped(true); }}>{t.noSound}</Button>)}
    </>
  );
}

function Finished({ run, data, first, onClose, onWeek }: SessionProps) {
  const { find, done, mark } = useMark(run, data, first);
  const heading = useHeading('over');
  const withered = useWithered(run);
  const seconds = Math.floor(elapsed(run, run.over_at ?? 0) / 1000);
  const short = seconds < 60;
  const pet = petOf(data);
  const item = run.kind === 'timer' ? find(run.steps[0]?.item_id) : null;
  const ask = item !== null && !done(item.id) && !data.pacts.some((c) => data.strict && c.closed_at === null && c.habits.some((h) => h.id === item.id && h.proof)); // lo que pide prueba se marca en Hoy
  const title = run.kind === 'routine' && run.title && run.index === run.steps.length - 1 ? r.finished(run.title) : t.ended(short ? `${seconds} s` : t.time(Math.floor(seconds / 60)));
  return (
    <main className="page">
      <section className="session" data-block="mint" data-win={!short || undefined}>
        {run.kind !== 'breathe' && !data.strict && <Plant size={plantSize(seconds)} grown={short ? 0 : 1} bloom={bloomOf(run.room ?? run.id)} dry={run.dried || withered} width={96} />}
        <h2 ref={heading} tabIndex={-1}>{title}</h2>
        <p className="note">
          {run.gave_up && pet ? t.quit.done(pet) : short ? t.short : run.kind === 'breathe' ? t.breathed : run.dried ? (data.strict ? estricto.focus.left : t.driedEnd) : data.strict ? t.counted : data.active.has('greenhouse') ? t.planted : t.counted}
        </p>
        {run.room && <Circle run={run} data={data} />}
      </section>
      <section className="session-setup">
        {ask && <Button kind="primary" wide onPress={() => { mark(item.id); onClose(); }}>{t.mark(item.title)}</Button>}
        <Button kind={ask ? 'plain' : 'primary'} wide onPress={onClose}>{ask ? t.keep : t.ok}</Button>
        {canReopen(run) && <Button kind="text" onPress={session.reopen}>{t.reopen}</Button>}
        {onWeek && !ask && (
          <>
            <p className="note">{es.preview.tomorrow}</p>
            <Button kind="text" onPress={onWeek}>{es.preview.week}</Button>
          </>
        )}
      </section>
    </main>
  );
}

/** Al cambiar de paso o al terminar, el foco va al título nuevo. */
function useHeading(key: string | number) {
  const ref = useRef<HTMLHeadingElement>(null);
  const last = useRef<string | number | null>(null);
  useEffect(() => {
    if (last.current !== null ? last.current !== key : key === 'over') ref.current?.focus();
    last.current = key;
  }, [key]);
  return ref;
}

/** El nombre de la pestaña mientras corre una sesión y se mira otra cosa. */
export function TabClock({ run }: { run: Run }) {
  const at = useTick(isTicking(run));
  return <><span className="sr-only">{t.tab} </span><span className="tab-clock">{leftOf(run, at).text}</span></>;
}
