import { useState } from 'react';
import { account } from '../../../data/account.ts';
import { clock } from '../../../data/store.ts';
import { accessState, endOfDay, grantUntil, type Access, type Grant, type Instant } from '../../../domain/index.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { Button } from '../../../ui/Button.tsx';
import { Field } from '../../../ui/Field.tsx';
import { Sheet } from '../../../ui/Sheet.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';
import { dayOf, type Person } from './shared.ts';

const isEmail = (q: string) => /^\S+@\S+\.\S+$/.test(q);
const stranger = (email: string): Person => ({ email, account: false, since: null, plus: false, until: null, access: [] });

/** Buscar a alguien y dar, extender o quitar su Plus. */
export function People({ onChanged }: { onChanged: () => void }) {
  const [q, setQ] = useState('');
  const [found, setFound] = useState<{ q: string; list: Person[] } | null>(null);
  const { busy, error, setError, go } = useTask();
  const search = () => {
    const text = q.trim().toLowerCase();
    if (text.length < 3) return setError(t.searchShort);
    go(async () => {
      const list = await account.admin<Person[]>('admin_find', { q: text });
      setFound({ q: text, list: list.length || !isEmail(text) ? list : [stranger(text)] });
    });
  };
  const change = (person: Person) => {
    setFound((old) => old && { ...old, list: old.list.map((p) => (p.email === person.email ? person : p)) });
    onChanged();
  };
  return (
    <section>
      <form className="form" noValidate role="search" onSubmit={(e) => { e.preventDefault(); search(); }}>
        <Field label={t.search} type="email" placeholder={t.searchExample} value={q} onChange={(next) => { setQ(next); setError(null); }} maxLength={200} enterKeyHint="search" {...(error ? { error } : {})} />
        <Button kind="primary" wide submit disabled={busy}>{busy ? t.searching : t.go}</Button>
      </form>
      <div role="status">{found && found.list.length === 0 && <p className="note">{t.nobody(found.q)}</p>}</div>
      {found?.list.map((p) => <PersonCard key={p.email} person={p} onChange={change} />)}
    </section>
  );
}

const accessText = (a: Access, person: Person) => [
  `${t.sources[a.source]}${a.source === 'hotmart' ? `, ${t.kinds[a.kind]}` : ''}`, t.states[accessState(a, clock.now())].toLowerCase(),
  ...(a.valid_until && a.state !== 'revoked' ? [t.until(dayOf(a.valid_until))] : []), ...(a.buyer && a.buyer !== person.email ? [t.bought(a.buyer)] : []),
].join(', ');

function PersonCard({ person, onChange }: { person: Person; onChange: (person: Person) => void }) {
  const { notify } = useShell();
  const { busy, error, setError, go } = useTask();
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState('');
  const [asking, setAsking] = useState(false);
  const { email, plus, until, access } = person;
  const give = (to: Instant) => go(async () => {
    onChange(await account.admin<Person>('admin_plus', { mail: email, until: to }));
    setPicking(false);
    setDay('');
    notify(t.granted(dayOf(to)));
  });
  const add = (grant: Grant) => give(grantUntil(clock.now(), plus ? until : null, grant));
  const pick = () => {
    const to = endOfDay(day);
    if (!to || to <= clock.now()) return setError(t.dateWrong);
    give(to);
  };
  return (
    <article className="card admin-person">
      <div>
        <h3>{email}</h3>
        <p className={plus ? 'admin-on' : undefined}>{!plus ? t.shut : until ? t.open(dayOf(until)) : t.forever}</p>
        <p className="note">{person.account ? person.since && t.since(dayOf(person.since)) : access.length ? t.noAccount : t.unknown}</p>
      </div>
      {access.length > 0 && <ul className="admin-access">{access.map((a) => <li key={a.source + a.ref}>{accessText(a, person)}</li>)}</ul>}
      {!(plus && until === null) && (
        <>
          <h4>{plus ? t.extend : t.activate}</h4>
          <div className="actions">
            <Button kind={plus ? 'plain' : 'primary'} disabled={busy} onPress={() => add('30d')}>{t.month}</Button>
            <Button disabled={busy} onPress={() => add('1y')}>{t.year}</Button>
            <Button disabled={busy} pressed={picking} onPress={() => { setPicking(!picking); setError(null); }}>{t.pick}</Button>
          </div>
        </>
      )}
      {picking && (
        <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); pick(); }}>
          <Field label={t.date} type="date" value={day} onChange={(next) => { setDay(next); setError(null); }} />
          <Button kind="primary" wide submit disabled={busy || !day}>{t.save}</Button>
        </form>
      )}
      {plus && <div className="actions"><Button kind="danger" disabled={busy} onPress={() => setAsking(true)}>{t.revoke}</Button></div>}
      {error && !asking && <p className="field-error" role="alert">{error}</p>}
      <Sheet open={asking} title={t.revoke} onClose={() => setAsking(false)}>
        <div className="form">
          <p>{t.revokeNote(email)}</p>
          {access.some((a) => a.source === 'hotmart' && a.kind === 'subscription') && <p className="notice">{t.revokeCharge}</p>}
          <Button wide kind="danger" disabled={busy} onPress={() => go(async () => {
            onChange(await account.admin<Person>('admin_revoke', { mail: email }));
            setAsking(false);
            notify(t.revoked);
          })}>{t.revoke}</Button>
          {error && <p className="field-error" role="alert">{error}</p>}
        </div>
      </Sheet>
    </article>
  );
}
