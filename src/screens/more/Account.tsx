import { useEffect, useState } from 'react';
import { STORE } from '../../config/store.ts';
import { account, useAccount } from '../../data/account.ts';
import { appleAsks } from '../../data/providers.ts';
import type { Problem } from '../../data/cloud.ts';
import { consent } from '../../data/consent.ts';
import { es } from '../../i18n/es.ts';
import { tienda } from '../../i18n/tienda.ts';
import { inApp } from '../../native/index.ts';
import { isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { CloudIcon, MailIcon, SaveIcon, ShieldIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { Agree } from '../legal/Agree.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';
import { useShell } from '../shared.ts';
import { SignIn } from './SignIn.tsx';
import { useTask } from './task.ts';
import { Ways } from './Ways.tsx';

const t = es.account;
type Live = ReturnType<typeof useAccount>;

/** Lo que dice la fila de Más. */
export function accountState({ user, owner, busy, problem, pending, needs }: Live): string {
  if (!user) return owner ? t.state.out : t.none;
  if (needs) return t.state.choose;
  if (owner && owner.id !== user.id) return t.state.choose;
  if (busy) return t.state.busy;
  return problem || pending.waiting + pending.refused > 0 ? t.state.waiting : t.state.ok;
}
export function Account({ onBackup }: { onBackup: () => void }) {
  const live = useAccount();
  const { user, owner } = live;
  if (!user) return <Outside owner={owner?.email ?? null} asked={live.asked !== null} />;
  if (live.needs) return <main className="page"><Agree action={es.consent.agree} onAgree={() => { void account.agree(); }}><h2>{es.consent.again}</h2></Agree></main>;
  if (owner && owner.id !== user.id) return <Choose owner={owner.email} user={user.email} busy={live.busy} problem={live.problem} />;
  return <Inside live={live} onBackup={onBackup} />;
}

function Outside({ owner, asked }: { owner: string | null; asked: boolean }) {
  const { notify } = useShell();
  const [mail, setMail] = useState(false);
  const writing = asked || mail;
  return (
    <main className="page">
      {!writing && (
        <section>
          <p>{owner ? t.back(owner) : t.intro}</p>
          {!owner && <p className="note">{t.optional}</p>}
          {STORE && !owner && <p className="note">{tienda.account.moving}</p>}
        </section>
      )}
      {writing
        ? (
          <section className="sign-in">
            <SignIn onIn={(joined) => { if (joined) notify(t.welcome); }} />
            {!asked && <Button kind="text" onPress={() => setMail(false)}>{t.ways}</Button>}
          </section>
        )
        : <section><Ways onEmail={() => setMail(true)} /></section>}
      {!asked && (
        <section>
          <p className="note">{t.privacy}</p>
          <LegalLinks />
          {STORE && <Wipe />}
        </section>
      )}
    </main>
  );
}

/** Sin cuenta, lo único guardado está aquí: también se puede borrar todo. */
function Wipe() {
  const [open, setOpen] = useState(false);
  const task = useTask();
  return (
    <>
      <div className="actions"><Button kind="danger" onPress={() => setOpen(true)}>{tienda.remove.phone}</Button></div>
      <Sheet open={open} title={tienda.remove.phone} onClose={() => setOpen(false)}>
        <div className="form">
          <p>{tienda.remove.phoneNote}</p>
          <Button wide kind="danger" disabled={task.busy} onPress={() => task.go(account.wipe)}>{tienda.remove.phoneYes}</Button>
          {task.error && <p className="field-error" role="alert">{task.error}</p>}
        </div>
      </Sheet>
    </>
  );
}

function Choose({ owner, user, busy, problem }: { owner: string; user: string; busy: boolean; problem: Problem | null }) {
  return (
    <main className="page">
      <section>
        <h2>{t.chooseTitle}</h2>
        <p>{t.chooseNote(owner, user)}</p>
        <ul className="group">
          <Row title={t.replace} note={t.replaceNote} onOpen={() => { void account.sync('replace'); }} />
          <Row title={t.add} note={t.addNote} onOpen={() => { void account.sync('add'); }} />
        </ul>
        {busy ? <p className="note" role="status">{t.busy}</p> : problem && <p className="field-error" role="alert">{t.problems[problem]}</p>}
      </section>
      <Button kind="text" onPress={() => { void account.leave(false); }}>{t.leave}</Button>
    </main>
  );
}

function ago(at: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(at)) / 60_000);
  if (minutes < 1) return t.last.now;
  if (minutes < 60) return t.last.minutes(minutes);
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? t.last.hours(hours) : t.last.days(Math.floor(hours / 24));
}
/** La hora, al medio minuto, para decir hace cuánto. */
function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function Inside({ live, onBackup }: { live: Live; onBackup: () => void }) {
  const { notify } = useShell();
  const { user, busy, problem, pending, syncedAt } = live;
  const now = Math.max(useClock(), syncedAt ? Date.parse(syncedAt) : 0);
  const [asking, setAsking] = useState<'leave' | 'remove' | null>(null);
  const [all, setAll] = useState(true);
  const task = useTask();
  const close = () => setAsking(null);
  const remove = () => task.go(async () => {
    // Apple exige cortar también el permiso que dio al entrar, y para eso pide confirmar otra vez. Si la cierra, no se borra nada.
    const said = STORE && isIos() && (await account.withApple()) ? await inApp(async (phone) => phone.apple(await appleAsks())) : undefined;
    if (said === null) return;
    await account.remove(all, said?.code);
    if (!all) notify(t.removed);
  });
  const quiet = problem === 'offline' ? t.quiet.offline : problem ? t.quiet.server : null;
  const status = busy ? t.busy : quiet ?? (pending.waiting ? t.waiting(pending.waiting) : t.ok);
  return (
    <main className="page">
      <section>
        <ul className="group">
          <Row icon={<MailIcon />} title={user?.email ?? ''} />
          <Row icon={<CloudIcon />} title={status} {...(syncedAt ? { note: ago(syncedAt, now) } : {})} />
        </ul>
        {pending.refused > 0 && <p className="notice">{t.refused(pending.refused)}</p>}
        <Button wide disabled={busy} onPress={() => { void account.sync(); }}>{t.sync}</Button>
        <p className="note">{t.auto}</p>
      </section>
      <Private />
      <section>
        <ul className="group">
          <Row icon={<SaveIcon />} title={es.backup.make} onOpen={onBackup} />
          <Row title={t.leave} onOpen={() => setAsking('leave')} />
          <Row title={t.remove} onOpen={() => setAsking('remove')} />
        </ul>
        <p className="note">{t.privacy}</p>
        <LegalLinks />
      </section>

      <Sheet open={asking === 'leave'} title={t.leave} onClose={close}>
        <div className="form">
          <p>{t.leaveNote}</p>
          {pending.waiting + pending.refused > 0 && <p className="notice">{t.leaveWaiting(pending.waiting + pending.refused)}</p>}
          <Button wide disabled={task.busy} onPress={() => task.go(async () => { await account.leave(false); notify(t.left); })}>{t.keep}</Button>
          <Button wide kind="danger" disabled={task.busy} onPress={() => task.go(() => account.leave(true))}>{t.erase}</Button>
          {task.error && <p className="field-error" role="alert">{task.error}</p>}
        </div>
      </Sheet>
      <Sheet open={asking === 'remove'} title={t.remove} onClose={close}>
        <div className="form">
          <p>{t.removeNote}</p>
          {STORE && <p className="notice">{tienda.remove.store}</p>}
          <div className="checks"><Check checked={all} onChange={setAll}>{t.removeAll} <span className="note">{t.removeKeep}</span></Check></div>
          <Button wide kind="danger" disabled={task.busy} onPress={remove}>{t.removeYes}</Button>
          {task.error && <p className="field-error" role="alert">{task.error}</p>}
        </div>
      </Sheet>
    </main>
  );
}

/** Lo sensible va con su propia autorización, y se retira en el mismo lugar donde se ve. */
function Private() {
  const { notify } = useShell();
  const t = es.consent;
  const on = consent.useSensitive()?.on === true;
  const [open, setOpen] = useState(false);
  const [yes, setYes] = useState(false);
  const { busy, error, go } = useTask();
  const close = () => { setOpen(false); setYes(false); };
  return (
    <section>
      <ul className="group">
        <Row icon={<ShieldIcon />} title={t.row} value={on ? t.on : t.off} onOpen={() => setOpen(true)} />
      </ul>
      <Sheet open={open} title={t.row} onClose={close}>
        {on ? (
          <div className="form">
            <p>{t.onNote}</p>
            <p>{t.withdrawNote}</p>
            <Button wide kind="danger" disabled={busy} onPress={() => go(async () => { await account.withdrawSensitive(); close(); notify(t.withdrawn); })}>{t.withdraw}</Button>
            {error && <p className="field-error" role="alert">{error}</p>}
          </div>
        ) : (
          <form className="form agree" noValidate onSubmit={(e) => { e.preventDefault(); account.decideSensitive(true); close(); notify(t.given); }}>
            <p>{t.offNote}</p>
            <div className="checks"><Check checked={yes} onChange={setYes}>{t.ask.check} <span className="note">{t.sensitiveNote}</span></Check></div>
            <Button wide kind="primary" submit disabled={!yes}>{t.agree}</Button>
          </form>
        )}
      </Sheet>
    </section>
  );
}
