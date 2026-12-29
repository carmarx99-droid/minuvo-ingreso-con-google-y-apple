import { useState, type ReactNode } from 'react';
import type { Provider } from '../../config/providers.ts';
import { account, hasCloud } from '../../data/account.ts';
import { consent } from '../../data/consent.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { ProviderButton } from '../../ui/ProviderButton.tsx';
import { LegalLinks } from './LegalLinks.tsx';

const t = es.consent;

/** Mayoría de edad y autorización de datos, antes de crear una cuenta. Nada viene marcado, y lo sensible va aparte y es opcional. */
export function Agree({ action, provider, onAgree, children }: { action: string; provider?: Provider; onAgree: () => void; children?: ReactNode }) {
  const [adult, setAdult] = useState(false);
  const [data, setData] = useState(false);
  const [sensitive, setSensitive] = useState(false);
  const [tried, setTried] = useState(false);
  const [asked] = useState(() => consent.sensitive()?.on !== true);
  const missing = tried && !(adult && data);
  return (
    <form className="form agree" noValidate onSubmit={(e) => {
      e.preventDefault();
      setTried(true);
      if (!adult || !data) return;
      consent.give();
      if (sensitive) consent.decide(true);
      onAgree();
    }}>
      {children}
      <p>{t.intro}</p>
      <div className="checks">
        <Check checked={adult} onChange={setAdult}>{t.adult}</Check>
        <Check checked={data} onChange={setData}>{t.data}</Check>
        {asked && <Check checked={sensitive} onChange={setSensitive}>{t.sensitive} <span className="note">{t.sensitiveNote}</span></Check>}
      </div>
      <LegalLinks />
      {missing && <p className="field-error" role="alert">{t.missing}</p>}
      {provider ? <ProviderButton submit provider={provider}>{action}</ProviderButton> : <Button kind="primary" wide submit>{action}</Button>}
    </form>
  );
}

/** Antes de escribir el primer cierre, la primera nota o la primera revisión. Se responde una vez; sin marcar nada, todo se queda en el teléfono. */
export function AskSensitive({ children }: { children: ReactNode }) {
  const decided = consent.useSensitive() !== null;
  const [yes, setYes] = useState(false);
  if (decided || !hasCloud) return children;
  return (
    <form className="form agree" noValidate onSubmit={(e) => { e.preventDefault(); account.decideSensitive(yes); }}>
      <h3>{t.ask.title}</h3>
      <p>{t.ask.note}</p>
      <div className="checks"><Check checked={yes} onChange={setYes}>{t.ask.check}</Check></div>
      <LegalLinks />
      <Button kind="primary" wide submit>{t.ask.go}</Button>
      <p className="note">{t.ask.hint}</p>
    </form>
  );
}
