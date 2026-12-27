import { useState } from 'react';
import { consent } from '../../data/consent.ts';
import { login, useLogin } from '../../data/providers.ts';
import { es } from '../../i18n/es.ts';
import { installMode, isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { Agree } from './Agree.tsx';

const t = es.entry.link;

/** Abrió el enlace de un correo que este teléfono no pidió. Pudo enviarlo otra persona: solo entra si dice que es suyo. */
export function LinkIn() {
  const { link } = useLogin();
  const [given] = useState(consent.given);
  const who = link && (
    <>
      <p>{t.who(link.email)}</p>
      {isIos() && installMode() !== 'installed' && <p className="note">{t.safari}</p>}
    </>
  );
  return (
    <Sheet open={link !== null} title={t.title} onClose={login.dropLink}>
      {given ? <>{who}<Button kind="primary" wide onPress={login.follow}>{t.enter}</Button></> : <Agree action={t.enter} onAgree={login.follow}>{who}</Agree>}
      <Button kind="text" onPress={login.dropLink}>{t.drop}</Button>
    </Sheet>
  );
}
