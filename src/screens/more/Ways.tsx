import { useEffect, useState } from 'react';
import { inAppBrowser } from '../../domain/index.ts';
import { PROVIDER_ICONS, SHOWN, SHOWN_IN_IPHONE, type Provider } from '../../config/providers.ts';
import { STORE } from '../../config/store.ts';
import { consent } from '../../data/consent.ts';
import { login, useLogin, type Login } from '../../data/providers.ts';
import { es } from '../../i18n/es.ts';
import { isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { MailIcon } from '../../ui/icons.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { Agree } from '../legal/Agree.tsx';

const t = es.entry;
export const problemText = ({ problem, provider }: Login): string | null => (problem ? t.problems[problem](provider ? t[provider] : '') : null);

type Way = Provider | 'email';
const labelOf = (way: Way) => (way === 'email' ? t.email : t.with(t[way]));

/** Las formas de entrar. Antes de la primera se pide la autorización de datos; si un proveedor no está activo, se dice aquí mismo. */
export function Ways({ onEmail }: { onEmail: () => void }) {
  const now = useLogin();
  const [asking, setAsking] = useState<Way | null>(null);
  /** Google no deja entrar desde el navegador de una red social: se dice y queda el correo. */
  const [inside] = useState(() => (STORE ? null : inAppBrowser(navigator.userAgent)));
  useEffect(() => login.prepare(), []);
  const { step, provider } = now;
  const who = provider ? t[provider] : '';
  if (step === 'waiting' || step === 'entering')
    return (
      <div className="ways" data-busy>
        <p role="status">{step === 'waiting' ? t.waiting(who) : t.entering}</p>
        {step === 'waiting' && <Button kind="text" onPress={login.cancel}>{t.cancel}</Button>}
      </div>
    );
  const go = (way: Way) => (way === 'email' ? onEmail() : login.start(way));
  const press = (way: Way) => {
    const off = way !== 'email' && now.on?.[way] === false; // no se pide autorizar algo que no se puede usar
    if (consent.given() || off) return go(way);
    if (way !== 'email') login.prepare(true); // para salir directo desde el botón de la hoja
    setAsking(way);
  };
  const busy = step === 'leaving';
  const problem = problemText(now);
  return (
    <div className="ways">
      {inside && <InApp app={inside} />}
      {!inside && (STORE && isIos() ? SHOWN_IN_IPHONE : SHOWN).map((p) => {
        const icon = PROVIDER_ICONS[p];
        return (
          <Button key={p} wide disabled={busy} onPress={() => press(p)} {...(icon ? { icon: <img src={icon} alt="" width="20" height="20" /> } : {})}>
            {busy && p === provider ? t.opening(who) : labelOf(p)}
          </Button>
        );
      })}
      <Button wide icon={<MailIcon />} disabled={busy} onPress={() => press('email')}>{t.email}</Button>
      {problem && <p className={now.problem === 'off' ? 'notice' : 'field-error'} role="alert">{problem}</p>}
      <Sheet open={asking !== null} title={es.consent.title} onClose={() => setAsking(null)}>
        {asking && <Agree action={labelOf(asking)} onAgree={() => { setAsking(null); go(asking); }} />}
      </Sheet>
    </div>
  );
}

function InApp({ app }: { app: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(location.origin + location.pathname).then(() => setCopied(true), () => undefined); };
  return (
    <>
      <p className="notice">{es.inApp.note(app)}</p>
      <Button kind="text" onPress={copy}>{copied ? es.inApp.copied : es.inApp.copy}</Button>
    </>
  );
}
