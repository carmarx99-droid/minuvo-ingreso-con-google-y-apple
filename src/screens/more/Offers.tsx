import { useEffect, useState } from 'react';
import { GUARANTEE_DAYS, PRICES } from '../../config/plans.ts';
import { useAccount } from '../../data/account.ts';
import { channel } from '../../data/channel.ts';
import { consent } from '../../data/consent.ts';
import { launch } from '../../data/launch.ts';
import { payLink, priceFacts } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { CheckIcon, ShieldIcon } from '../../ui/icons.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';

const t = es.plan.offers;
const facts = priceFacts(PRICES);
export type Billing = 'year' | 'month' | 'founder';
const priceOf = (plan: Billing, founder: number) => t.money(plan === 'founder' ? founder : PRICES[plan]);

/** Los planes. El anual va primero y marcado; lo que se cobra se lee siempre junto al equivalente. El Pase Fundador solo aparece si tiene enlace. */
export function PlanCards({ value, onChange }: { value: Billing; onChange: (plan: Billing) => void }) {
  const { founder, founder_price } = launch.use();
  const plans: Billing[] = founder ? ['year', 'month', 'founder'] : ['year', 'month'];
  return (
    <fieldset className="plans">
      <legend className="sr-only">{t.label}</legend>
      {plans.map((plan) => (
        <label key={plan} className="plan-card" data-plan={plan}>
          <input type="radio" name="plan" value={plan} checked={value === plan} onChange={() => onChange(plan)} />
          <i aria-hidden="true"><CheckIcon /></i>
          <span className="plan-text">
            <span className="plan-name">{t[plan]}{plan === 'year' && <em>{t.save(facts.percent)}</em>}</span>
            <span className="plan-price"><b>{priceOf(plan, founder_price)}</b> {t.per[plan]}</span>
            <span className="note">{plan === 'year' ? t.equals(t.money(facts.perMonth), t.money(facts.perDay)) : plan === 'month' ? t.monthNote : t.founderNote}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
export const Guarantee = () => (
  <p className="guarantee"><ShieldIcon /><span><strong>{t.guarantee(GUARANTEE_DAYS)}.</strong> {t.guaranteeNote}</span></p>
);
/** Cómo se cobra lo elegido, en una línea. */
export function Renewal({ plan }: { plan: Billing }) {
  const { founder_price } = launch.use();
  return <p className="note">{t.renews[plan](priceOf(plan, founder_price))}</p>;
}

/**
 * Lleva al pago del plan elegido, en Hotmart. La primera vez confirma que es mayor de edad.
 * Sin enlace todavía, lo dice con calma: nunca hay un botón muerto ni una página que no existe.
 */
export function Buy({ plan, onFree }: { plan: Billing; onFree?: () => void }) {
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
      {to && adult ? <Pay to={to}>{t.choose[plan]}</Pay> : <Button kind="primary" wide onPress={() => setOpen(true)}>{t.choose[plan]}</Button>}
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
        {yes ? <Pay to={to} onGo={() => { close(); setAdult(true); }}>{es.consent.age.go}</Pay> : <Button kind="primary" wide disabled onPress={() => undefined}>{es.consent.age.go}</Button>}
      </Sheet>
    </>
  );
}
const Pay = ({ to, onGo, children }: { to: string; onGo?: () => void; children: string }) => (
  <a className="btn" data-kind="primary" data-wide href={to} target="_blank" rel="noopener noreferrer" onClick={onGo}>{children}</a>
);
