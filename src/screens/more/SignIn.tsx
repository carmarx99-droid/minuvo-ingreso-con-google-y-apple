import { useEffect, useRef, useState } from 'react';
import { account, useAccount } from '../../data/account.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { useShell } from '../shared.ts';
import { useTask } from './task.ts';

const t = es.account;

/** Entrar con un código al correo. Lo usan Cuenta y la bienvenida. */
export function SignIn({ onIn }: { onIn: (joined: boolean) => void }) {
  const { asked, owner } = useAccount();
  return asked ? <Code email={asked} onIn={onIn} /> : <Email owner={owner?.email ?? null} />;
}

function Email({ owner }: { owner: string | null }) {
  const [email, setEmail] = useState(owner ?? '');
  const { busy, error, setError, go } = useTask();
  const send = () => {
    const to = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(to)) return setError(t.emailWrong);
    go(() => account.sendCode(to));
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
      <Field label={t.email} type="email" autoComplete="email" placeholder={t.emailExample} value={email} onChange={setEmail} maxLength={200} enterKeyHint="send"
        hint={t.noPassword} {...(error ? { error } : {})} />
      <Button kind="primary" wide submit disabled={busy}>{busy ? t.sending : t.send}</Button>
    </form>
  );
}

function Code({ email, onIn }: { email: string; onIn: (joined: boolean) => void }) {
  const { notify } = useShell();
  const [code, setCode] = useState('');
  const { busy, error, setError, go } = useTask();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  const enter = () => {
    if (!code.includes('token') && code.replace(/\D/g, '').length < 6) return setError(t.codeMissing);
    go(async () => onIn(await account.enter(email, code)));
  };
  return (
    <>
      <div>
        <h2 ref={title} tabIndex={-1}>{t.codeTitle}</h2>
        <p>{t.codeNote(email)}</p>
      </div>
      <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); enter(); }}>
        <Field label={t.code} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={setCode} enterKeyHint="go"
          hint={t.codeSpam} {...(error ? { error } : {})} />
        <Button kind="primary" wide submit disabled={busy}>{busy ? t.entering : t.enter}</Button>
        <div className="actions">
          <Button kind="text" disabled={busy} onPress={() => go(async () => { await account.sendCode(email); notify(t.resent); })}>{t.resend}</Button>
          <Button kind="text" disabled={busy} onPress={account.forgetCode}>{t.otherEmail}</Button>
        </div>
      </form>
    </>
  );
}
