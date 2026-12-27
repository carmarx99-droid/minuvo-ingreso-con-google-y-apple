import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAccount } from '../../data/account.ts';
import type { Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { stayHere } from '../../link.ts';
import { Button } from '../../ui/Button.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { SheetNotice } from '../../ui/sheetNotice.ts';
import type { Billing } from '../more/Offers.tsx';
import { SignIn } from '../more/SignIn.tsx';
import { Offer } from './Offer.tsx';
import type { EntryStage } from './stage.ts';
import { Tour } from './Tour.tsx';
import { Welcome } from './Welcome.tsx';

const t = es.entry;

/** Lo primero al abrir la app: bienvenida, recorrido y planes. Todo se puede saltar y nada necesita internet, salvo entrar a una cuenta. */
export function Entry({ stage, style, toast, onStage, onDone }: {
  stage: Exclude<EntryStage, 'off'>; style: Style; toast: ReactNode; onStage: (stage: 'welcome' | 'tour' | 'offer') => void;
  /** `plan`: ya pagó y quiere revisar su compra. */
  onDone: (to?: 'plan') => void;
}) {
  const { user, asked } = useAccount();
  // Si el iPhone cerró la app mientras miraba el correo, vuelve a donde se escribe el código.
  const [sheet, setSheet] = useState<'email' | 'ios' | null>(asked ? 'email' : null);
  const [plan, setPlan] = useState<Billing>('year');
  const close = () => setSheet(null);
  const open = stage === 'tour' ? null : sheet === 'email' && stage !== 'welcome' ? null : sheet;

  const title = useRef<HTMLHeadingElement>(null);
  const last = useRef(stage);
  useEffect(() => {
    if (last.current !== stage) {
      scrollTo(0, 0);
      title.current?.focus({ preventScroll: true });
    }
    last.current = stage;
  }, [stage]);

  return (
    <>
      {stage === 'welcome' && <Welcome style={style} title={title} onEmail={() => setSheet('email')} onIos={() => setSheet('ios')} onExplore={() => onStage('tour')} />}
      {stage === 'tour' && <Tour style={style} title={title} onBack={user ? null : () => onStage('welcome')} onDone={() => onStage('offer')} />}
      {stage === 'offer' && (
        <Offer style={style} title={title} plan={plan} onPlan={setPlan} onFree={() => onDone()} onBought={() => onDone('plan')} />
      )}
      <SheetNotice value={open && toast}>
        <Sheet open={open === 'email'} title={t.emailTitle} onClose={close}>
          <SignIn onIn={close} />
          <p className="note">{es.account.privacy}</p>
        </Sheet>
        <Sheet open={open === 'ios'} title={t.ios.title} onClose={close}>
          <p>{t.ios.note}</p>
          <ol className="steps">{t.ios.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <Button wide onPress={() => { stayHere(); close(); onStage('tour'); }}>{t.ios.stay}</Button>
        </Sheet>
      </SheetNotice>
      {!open && toast}
    </>
  );
}
