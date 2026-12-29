import { useCallback, useEffect, useState } from 'react';
import { useAccount } from '../../data/account.ts';
import { count } from '../../data/count.ts';
import { consent } from '../../data/consent.ts';
import { shop, type Offer, type Period } from '../../data/shop.ts';
import type { Plan } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { tienda } from '../../i18n/tienda.ts';
import { hint } from '../../native/index.ts';
import { isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { CheckIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';
import { useShell } from '../shared.ts';

const t = tienda.shop;
const STORE_NAME = () => (isIos() ? 'App Store' : 'Google Play');

/**
 * Plus en la app de las tiendas: se compra con App Store o Google Play, y con el precio que ellas dan en la moneda de la persona.
 * No necesita cuenta. Junto al botón va todo lo que piden: cuánto, cada cuánto, cómo se cancela, la política y los términos.
 */
export function Shop({ onAccount }: { onAccount: () => void }) {
  const { notify } = useShell();
  const { user } = useAccount();
  const [offers, setOffers] = useState<Offer[] | 'busy' | 'offline'>('busy');
  const [period, setPeriod] = useState<Period>('year');
  const [doing, setDoing] = useState<'buy' | 'restore' | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [yes, setYes] = useState(false);
  const load = useCallback(() => { shop.offers().then(setOffers, () => setOffers('offline')); }, []);
  useEffect(load, [load]);

  const buy = async () => {
    setAsking(false);
    setDoing('buy');
    setSaid(null);
    count('tap_buy');
    // Al pagar, el plan llega solo y la app entera lo dice. Aquí solo se explica lo que no salió.
    const end = await shop.buy(period).catch(() => 'failed' as const);
    setDoing(null);
    if (end === 'pending') setSaid(t.pending);
    if (end === 'failed') setSaid(t.failed);
  };
  const restore = async () => {
    setDoing('restore');
    setSaid(null);
    const found = await shop.restore().catch(() => null);
    setDoing(null);
    if (found) notify(t.restored);
    else setSaid(found === null ? t.offline : t.nothing);
  };
  const list = Array.isArray(offers) ? offers : [];
  const year = list.find((o) => o.period === 'year'), month = list.find((o) => o.period === 'month');
  const chosen = list.find((o) => o.period === period) ?? list[0];
  const saved = year && month ? Math.round((1 - year.amount / (month.amount * 12)) * 100) : 0;
  return (
    <>
      <section>
        {offers === 'busy' && <p className="note" role="status">{t.loading}</p>}
        {offers === 'offline' && <><p className="notice" role="alert">{t.offline}</p><Button wide onPress={() => { setOffers('busy'); load(); }}>{t.retry}</Button></>}
        {Array.isArray(offers) && !chosen && <p className="notice" role="status">{t.none}</p>}
        {chosen && (
          <>
            <fieldset className="plans">
              <legend className="sr-only">{t.label}</legend>
              {list.map((o) => (
                <label key={o.period} className="plan-card" data-plan={o.period}>
                  <input type="radio" name="plan" value={o.period} checked={o === chosen} onChange={() => setPeriod(o.period)} />
                  <i aria-hidden="true"><CheckIcon /></i>
                  <span className="plan-text">
                    <span className="plan-name">{t[o.period]}{o.period === 'year' && saved > 0 && <em>{t.save(saved)}</em>}</span>
                    <span className="plan-price"><b>{o.price}</b> {t.per[o.period]}</span>
                    <span className="note">{o.period === 'month' ? t.monthNote : o.monthly && t.monthly(o.monthly)}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <Button kind="primary" wide disabled={doing !== null} onPress={() => { if (consent.isAdult()) void buy(); else setAsking(true); }}>{doing === 'buy' ? t.buying : t.choose[chosen.period]}</Button>
          </>
        )}
        {said && <p className="notice" role="status">{said}</p>}
        {chosen && <><p className="note">{t.renews[chosen.period](chosen.price, STORE_NAME())}</p><p className="note">{t.cancel(STORE_NAME())}</p></>}
        <p className="note">{t.noAccount}</p>
        <LegalLinks />
      </section>
      <section>
        <h2 className="quiet-head">{t.already}</h2>
        <ul className="group">
          <Row title={doing === 'restore' ? t.restoring : t.restore} onOpen={() => { if (!doing) void restore(); }} />
          {!user && <Row title={t.account} onOpen={onAccount} />}
        </ul>
      </section>
      <Sheet open={asking} title={es.consent.age.title} onClose={() => setAsking(false)}>
        <p>{es.consent.age.note}</p>
        <div className="checks"><Check checked={yes} onChange={setYes}>{es.consent.age.check}</Check></div>
        <LegalLinks />
        <Button kind="primary" wide disabled={!yes} onPress={() => { consent.confirmAdult(); void buy(); }}>{t.choose[period]}</Button>
      </Sheet>
    </>
  );
}

/** Para quien ya tiene Plus. Lo que no se compró en esta tienda no se administra aquí, y se dice sin decir dónde. */
export function Subscription({ plan }: { plan: Plan }) {
  const { notify } = useShell();
  const here = plan.source === (isIos() ? 'app_store' : 'google_play');
  if (plan.kind !== 'subscription' || plan.source === 'manual') return null;
  if (!here) return <p className="note">{t.elsewhere}</p>;
  return <Button wide onPress={() => { void shop.manageUrl().then((url) => { if (url) hint((phone) => phone.browse(url)); }, () => notify(t.offline)); }}>{t.manage}</Button>;
}
