import { useState, type ReactNode } from 'react';
import { useAccount } from '../../data/account.ts';
import type { Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { stayHere } from '../../link.ts';
import { Button } from '../../ui/Button.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { SheetNotice } from '../../ui/sheetNotice.ts';
import { SignIn } from '../more/SignIn.tsx';
import { Welcome } from './Welcome.tsx';

const t = es.entry;

/** Lo primero al abrir la app: una sola pantalla, y de ahí a Hoy. Nada necesita internet, salvo entrar a una cuenta. Plus se ofrece después, cuando ya la usó. */
export function Entry({ style, toast, onDone }: { style: Style; toast: ReactNode; onDone: () => void }) {
  const { asked } = useAccount();
  // Si el iPhone cerró la app mientras miraba el correo, vuelve a donde se escribe el código.
  const [open, setOpen] = useState<'email' | 'ios' | null>(asked ? 'email' : null);
  const close = () => setOpen(null);

  return (
    <>
      <Welcome style={style} onEmail={() => setOpen('email')} onIos={() => setOpen('ios')} onExplore={onDone} />
      <SheetNotice value={open && toast}>
        <Sheet open={open === 'email'} title={t.emailTitle} onClose={close}>
          <SignIn onIn={close} />
          <p className="note">{es.account.privacy}</p>
        </Sheet>
        <Sheet open={open === 'ios'} title={t.ios.title} onClose={close}>
          <p>{t.ios.note}</p>
          <ol className="steps">{t.ios.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <Button wide onPress={() => { stayHere(); onDone(); }}>{t.ios.stay}</Button>
        </Sheet>
      </SheetNotice>
      {!open && toast}
    </>
  );
}
