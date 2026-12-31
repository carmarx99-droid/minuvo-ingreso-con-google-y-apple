import { useEffect, useState } from 'react';
import { GUARANTEE_DAYS, PRICES } from '../../config/plans.ts';
import { useAccount } from '../../data/account.ts';
import { count } from '../../data/count.ts';
import { channel } from '../../data/channel.ts';
import { consent } from '../../data/consent.ts';
import { launch } from '../../data/launch.ts';
import { STORE } from '../../config/store.ts';
import { FOUNDER_SEATS, founderOpen, founderSoon, payLink, priceFacts } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { CheckIcon, ShieldIcon } from '../../ui/icons.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';

const t = es.plan.offers;
const facts = /* @__PURE__ */ priceFacts(PRICES);
export type Billing = 'year' | 'month' | 'founder';
const priceOf = (plan: Billing, founder: number) => t.money(plan === 'founder' ? founder : PRICES[plan]);

/** El plan marcado: el que eligió; si no, el Pase Fundador mientras se pueda pagar y queden cupos, y si no, el anual. */
export function useBilling(): [Billing, (plan: Billing) => void] {
  const open = founderOpen(launch.use());
  const [picked, setPicked] = useState<Billing | null>(null);
  const fallback: Billing = open ? 'founder' : 'year';
  return [picked === null || (picked === 'founder' && !open) ? fallback : picked, setPicked];
}

/** Los planes que hoy se pueden pagar. Con cupos, el Pase Fundador va primero; lo que se cobra se lee siempre junto al equivalente. */
export function PlanCards({ value, onChange }: { value: Billing; onChange: (plan: Billing) => void }) {
  const links = launch.use();
  const { founder_price, founder_left } = links;
  const plans: Billing[] = founderOpen(links) ? ['founder', 'year', 'month'] : ['year', 'month'];
  return (
    <fieldset className="plans">
      <legend className="sr-only">{t.label}</legend>
      {plans.map((plan) => (
        <label key={plan} className="plan-card" data-plan={plan}>
          <input type="radio" name="plan" value={plan} checked={value === plan} onChange={() => onChange(plan)} />
          <i aria-hidden="true"><CheckIcon /></i>
          <span className="plan-text">
            <span className="plan-name">{t[plan]}{plan === 'year' && <em>{t.save(facts.percent)}</em>}{plan === 'founder' && founder_left !== null && <em>{t.founderLeft(founder_left, FOUNDER_SEATS)}</em>}</span>
            <span className="plan-price"><b>{priceOf(plan, founder_price)}</b> {t.per[plan]}</span>
            <span className="note">{plan === 'year' ? t.instead(t.money(facts.twelve)) : plan === 'month' ? t.monthNote : t.founderNote}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
/** El Pase Fundador antes de tener enlace: se ve bajo el botón de comprar y su garantía, y al tocarlo dice que se abre pronto. */
export function FounderSoon() {
  const links = launch.use();
  const [open, setOpen] = useState(false);
  if (STORE || !founderSoon(links)) return null;
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" className="plan-card" data-soon onClick={() => setOpen(true)}>
        <span className="plan-text">
          <span className="plan-name">{t.founder}<em>{t.founderSoon}</em></span>
          <span className="plan-price"><b>{priceOf('founder', links.founder_price)}</b> {t.per.founder}</span>
          <span className="note">{t.founderNote}</span>
        </span>
      </button>
      <Sheet open={open} title={t.founderSoon} onClose={close}>
        <p>{t.pending.founder}</p>
        <Button kind="primary" wide onPress={close}>{t.back}</Button>
      </Sheet>
    </>
  );
}
export const Guarantee = () => (
  <p className="guarantee"><ShieldIcon /><span><strong>{t.guarantee(GUARANTEE_DAYS)}.</strong> {t.guaranteeNote}</span></p>
);
/** Cómo se cobra lo elegido y qué sigue después de pagar, en una sola nota. */
export function Renewal({ plan, after }: { plan: Billing; after: string }) {
  const { founder_price } = launch.use();
  return <p className="note">{t.renews[plan](priceOf(plan, founder_price))} {after}</p>;
}

/**
 * Lleva al pago del plan elegido, en Hotmart. La primera vez confirma que es mayor de edad.
 * Sin enlace todavía, lo dice con calma: nunca hay un botón muerto ni una página que no existe.
 */
export function Buy({ plan, onFree, onGo }: { plan: Billing; onFree?: () => void; onGo?: () => void }) {
  const links = launch.use();
  const { user } = useAccount();
  const from = channel.use();
  const to = payLink(links[plan], { email: user?.email, channel: from });
  const [adult, setAdult] = useState(consent.isAdult);
  const [yes, setYes] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => { void launch.refresh(); }, []);
  const close = () => setOpen(false);
  return (
    <>
      {to && adult ? <Pay to={to} onGo={() => onGo?.()}>{t.choose[plan]}</Pay> : <Button kind="primary" wide onPress={() => setOpen(true)}>{t.choose[plan]}</Button>}
      <Sheet open={open && !to} title={t.pendingTitle} onClose={close}>
        <p>{t.pending[plan]}</p>
        <p>{t.pendingNote}</p>
        <Button kind="primary" wide onPress={() => { close(); onFree?.(); }}>{t.enter}</Button>
        <Button wide onPress={close}>{t.back}</Button>
      </Sheet>
      <Sheet open={open && to !== ''} title={es.consent.age.title} onClose={close}>
        <p>{es.consent.age.note}</p>
        <div className="checks"><Check checked={yes} onChange={(on) => { setYes(on); if (on) consent.confirmAdult(); }}>{es.consent.age.check}</Check></div>
        <LegalLinks />
        {yes ? <Pay to={to} onGo={() => { close(); setAdult(true); onGo?.(); }}>{es.consent.age.go}</Pay> : <Button kind="primary" wide disabled onPress={() => undefined}>{es.consent.age.go}</Button>}
      </Sheet>
    </>
  );
}
const Pay = ({ to, onGo, children }: { to: string; onGo?: () => void; children: string }) => (
  <a className="btn" data-kind="primary" data-wide href={to} target="_blank" rel="noopener noreferrer" onClick={() => { count('tap_buy'); onGo?.(); }}>{children}</a>
);
