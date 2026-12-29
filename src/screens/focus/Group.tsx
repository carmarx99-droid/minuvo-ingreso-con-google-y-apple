import { useEffect, useRef, useState } from 'react';
import { STORE } from '../../config/store.ts';
import { useAccount } from '../../data/account.ts';
import { home } from '../../data/home.ts';
import type { AppData } from '../../data/hooks.ts';
import { nick, RoomError, type RoomProblem } from '../../data/room.ts';
import { CODE_LENGTH, isArmed, isOver, isParty, isWithered, liftedOf, linkTo, PLANTS, ROOM_MINUTES, roomCode, seatOf, type Room, type Run } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { inApp } from '../../native/index.ts';
import { useAwake } from '../../session/awake.ts';
import { isActive, session, useRun } from '../../session/engine.ts';
import { useSensor } from '../../session/facedown.ts';
import { group, useLive, useSeat, type Live } from '../../session/room.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { copyText } from '../../ui/copyText.ts';
import { Field } from '../../ui/Field.tsx';
import { FaceDownIcon, LinkIcon } from '../../ui/icons.tsx';
import { Linked } from '../../ui/Linked.tsx';
import { nextMove } from '../../ui/Pet.tsx';
import { Petals } from '../../ui/Petals.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';

const t = es.group;
const TIMES = ROOM_MINUTES.map((m) => [String(m), t.length(m)] as const);
/** La sala de muestra: se ve antes de tener Plus, y dice que es un ejemplo. */
const SAMPLE = [{ tint: 'lilac', wearing: { neck: 'bowtie' } }, { tint: 'sky', wearing: { head: 'beanie' } }, { tint: 'green', wearing: { face: 'glasses' } }] as const;

/** Enfoque en grupo: abrir una sala o entrar con un código. Ya adentro, la espera. */
export function Group({ data, code, onReady, onPlan, onAccount }: { data: AppData; /** El de la invitación con la que se abrió la app. */ code: string; onReady: () => void; onPlan: () => void; onAccount: () => void }) {
  const at = useSeat();
  const run = useRun();
  if (isActive(run)) return <main className="page"><section><p className="note" role="status">{t.busyNow}</p></section></main>;
  return at ? <Lobby data={data} onReady={onReady} /> : <Enter invited={code} plus={data.plus} onPlan={onPlan} onAccount={onAccount} />;
}

/** Unirse es de todos; crear, de Plus. La base lo vuelve a comprobar. */
function Enter({ invited, plus, onPlan, onAccount }: { invited: string; plus: boolean; onPlan: () => void; onAccount: () => void }) {
  const { user } = useAccount();
  const canOpen = plus && user !== null;
  const joinFirst = invited !== '' || !canOpen;
  const [name, setName] = useState(() => nick.get() || PLANTS[Math.floor(Math.random() * PLANTS.length)]!);
  const [minutes, setMinutes] = useState<number>(25);
  const [code, setCode] = useState(invited);
  const [wrong, setWrong] = useState<'code' | null>(null);
  const [problem, setProblem] = useState<RoomProblem | null>(null);
  const [busy, setBusy] = useState(false);
  const go = (work: (name: string) => Promise<void>) => {
    nick.set(name);
    setBusy(true);
    setProblem(null);
    work(name).catch((e: unknown) => { setProblem(e instanceof RoomError ? e.problem : 'offline'); setBusy(false); });
  };
  const join = (
    <section key="join">
      <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (code.length !== CODE_LENGTH) setWrong('code'); else go((as) => group.join(code, as)); }}>
        <Field label={t.code} {...(invited ? {} : { hint: t.have })} value={code} onChange={(v) => { setCode(roomCode(v)); setWrong(null); }} enterKeyHint="go" {...(wrong === 'code' ? { error: t.badCode } : {})} />
        <Button wide submit disabled={busy} kind={joinFirst ? 'primary' : 'plain'}>{t.join}</Button>
      </form>
    </section>
  );
  const create = !canOpen ? (
    <section key="create">
      {!plus && (
        <figure className="room-sample">
          <div aria-hidden="true">{SAMPLE.map((look, i) => <span key={look.tint}><Brote stage={2} mood="calm" bloom={false} look={look} size={72} />{t.sampleNames[i]}</span>)}</div>
          <figcaption className="note">{t.sample}</figcaption>
        </figure>
      )}
      {!plus && <p>{t.tomorrow}</p>}
      <p className="note">{plus ? t.enter : t.plus}</p>
      <Button wide onPress={plus ? onAccount : onPlan}>{plus ? es.links.enter : es.plan.see}</Button>
    </section>
  ) : (
    <section key="create" className="form">
      <Segments label={t.minutes} options={TIMES} value={String(minutes)} onChange={(m) => setMinutes(Number(m))} />
      <Button kind={joinFirst ? 'plain' : 'primary'} wide disabled={busy} onPress={() => go((as) => group.open(minutes, as))}>{t.create}</Button>
    </section>
  );
  return (
    <main className="page">
      <section className="form">
        <p className="note">{t.intro}</p>
        <Names value={name} onChange={setName} />
        {problem && <p className="field-error" role="alert">{t.problems[problem]}</p>}
      </section>
      {joinFirst ? [join, create] : [create, join]}
      <section><p className="note">{t.privacy}</p></section>
    </main>
  );
}

const SHOWN = 6;
/** Seis plantas a la vista, con la elegida siempre entre ellas. «Ver otras» trae las siguientes. */
function Names({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const [from, setFrom] = useState(() => Math.floor(Math.max(0, PLANTS.findIndex((p) => p === value)) / SHOWN) * SHOWN);
  return (
    <div className="room-names">
      <h2 className="field-name">{t.name}</h2>
      <div className="chips" role="group" aria-label={t.name}>
        {PLANTS.slice(from, from + SHOWN).map((p) => <button key={p} type="button" className="chip" aria-pressed={p === value} onClick={() => onChange(p)}>{p}</button>)}
        <Button kind="text" onPress={() => { const next = (from + SHOWN) % PLANTS.length; setFrom(next); onChange(PLANTS[next]!); }}>{t.otherNames}</Button>
      </div>
      <p className="note">{t.nameHint}</p>
    </div>
  );
}

const share = async (code: string): Promise<'shared' | boolean> => {
  const url = linkTo.group(home(), code);
  if (STORE) {
    if ((await inApp((phone) => phone.shareText(t.shareText(code), url)).catch(() => undefined)) !== undefined) return 'shared';
    return copyText(`${t.shareText(code)}\n${url}`);
  }
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: t.shareText(code), url });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'shared'; // cerró el menú
    }
  }
  return copyText(`${t.shareText(code)}\n${url}`);
};

/** La espera: empieza cuando todos están boca abajo, o con un toque de quien la creó. */
export function Lobby({ data, onReady }: { data: AppData; onReady?: () => void }) {
  const live = useLive();
  const run = useRun();
  const sensor = useSensor();
  const awake = useAwake();
  const { notify } = useShell();
  const { room } = live;
  if (!room) return (
    <main className="page"><section className="session"><p className="note" role="status">{live.lost ? t.problems.offline : t.finding}</p><Button kind="text" onPress={group.leave}>{t.leave}</Button></section></main>
  );
  const armed = run !== null && isArmed(run);
  /** El permiso del sensor y el sonido de la alarma tienen que nacer de este toque. */
  const ready = () => {
    session.begin({ kind: 'timer', title: t.title, steps: [{ title: '', seconds: room.minutes * 60, item_id: null }] }, true, room.code);
    onReady?.();
  };
  const late = room.started_at !== null;
  const several = room.members.length > 1;
  return (
    <main className="page">
      <section className="session">
        <p className="room-code" aria-label={t.room([...room.code].join(' '))}>{room.code}</p>
        <p className="note">{t.length(room.minutes)}</p>
        <Garden live={live} room={room} data={data} />
        {armed ? <><h2>{sensor === 'none' ? t.states.ready : t.turn}</h2><p className="note" role="status">{sensor === 'none' ? t.noSensor : several ? t.turnNote : t.alone}</p></>
          : <p className="note" role="status">{late ? t.late : several ? t.readyNote : t.alone}</p>}
        {armed && awake === 'denied' && <p className="note">{es.focus.boxSleepy}</p>}
        {live.lost && <p className="note" role="status">{t.problems.offline}</p>}
      </section>
      <section className="session-setup">
        {!armed && <Button kind="primary" wide icon={<FaceDownIcon />} onPress={ready}>{late ? t.lateStart : t.ready}</Button>}
        {armed && room.host && several && <><Button wide onPress={group.start}>{t.startNow}</Button><p className="note session-warn">{t.startNowNote}</p></>}
        {!late && <Button wide icon={<LinkIcon />} onPress={() => { void share(room.code).then((ok) => { if (ok !== 'shared') notify(ok ? t.copied : t.notCopied(room.code)); }); }}>{t.share}</Button>}
        <Button kind="text" onPress={group.leave}>{t.leave}</Button>
      </section>
    </main>
  );
}

/** Tocar las plantas saluda a toda la sala. */
function Garden({ live, room, data }: { live: Live; room: Room; data: AppData }) {
  const last = useRef<number | null>(null);
  return (
    <div className="room-garden">
      <Linked key={live.offset} room={room} offset={live.offset} move={live.move} pets={data.style === 'companion'} />
      {data.style === 'companion' && (
        <button type="button" className="garden-touch" aria-label={t.touch} onClick={() => { last.current = nextMove(last.current); group.touch(last.current); }} />
      )}
    </div>
  );
}

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names.at(-1)}` : (names[0] ?? ''));
function lineOf({ news, lost }: Live, room: Room, run: Run): string {
  const mine = seatOf(run, room.code);
  const out = room.members.filter((m) => m.state === 'out' && !m.me).map((m) => m.name);
  const up = liftedOf(room).filter((m) => !m.me).map((m) => m.name);
  if (lost) return t.lost;
  if (isParty(room)) return t.party;
  if (out.length) return t.out(list(out), out.length);
  if (mine === 'out') return t.outMe;
  if (up.length) return t.lifted(list(up), up.length);
  if (isOver(room)) return t.ended;
  if (run.over_at !== null) return t.waiting;
  return news?.kind === 'back' ? t.returned(news.name) : t.all;
}
/** La sala durante la sesión y al terminar. */
export function Circle({ run, data }: { run: Run; data: AppData }) {
  const live = useLive();
  const { room } = live;
  if (!room || room.code !== run.room) return <p className="note" role="status">{live.lost ? t.lost : t.finding}</p>;
  return (
    <>
      <Garden live={live} room={room} data={data} />
      <p className="note" role="status">{lineOf(live, room, run)}</p>
      {isParty(room) && run.over_at !== null && <Petals />}
    </>
  );
}
/** La planta de la sala se marchitó. */
export function useWithered(run: Run): boolean {
  const { room } = useLive();
  return room !== null && room.code === run.room && isWithered(room);
}

/** Se cerró la sala en la que estaba. Aparte, para que la consulta de cada dos segundos no vuelva a dibujar la app. */
export function RoomNotice() {
  const { gone } = useLive();
  const { notify } = useShell();
  useEffect(() => {
    if (!gone) return;
    notify(t.gone);
    group.seen();
  }, [gone, notify]);
  return null;
}
