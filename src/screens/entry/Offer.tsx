import type { RefObject } from 'react';
import type { Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { CheckIcon } from '../../ui/icons.tsx';
import { Buy, Guarantee, PlanCards, Renewal, type Billing } from '../more/Offers.tsx';
import { Ground, sky, useSkyBar } from './Scene.tsx';

const t = es.entry.offer;

/** Paso 3. Los dos planes y, siempre a la vista, seguir gratis. */
export function Offer({ style, title, plan, onPlan, onFree, onBought }: {
  style: Style; title: RefObject<HTMLHeadingElement | null>; plan: Billing; onPlan: (plan: Billing) => void;
  onFree: () => void; onBought: () => void;
}) {
  useSkyBar('--sky-high');
  return (
    <main className="entry" data-at="offer" style={sky(1)}>
      <div className="sky">
        <div className="sky-text">
          <h1 ref={title} tabIndex={-1}>{t.title}</h1>
          <p>{t.note}</p>
        </div>
        <Ground>{style === 'companion' && <Brote stage={4} mood="happy" bloom size={104} />}</Ground>
      </div>
      <div className="entry-panel">
        <PlanCards value={plan} onChange={onPlan} />
        <Guarantee />
        <table className="compare">
          <caption>{t.compare}</caption>
          <thead><tr><td /><th scope="col">{t.free}</th><th scope="col">{t.plus}</th></tr></thead>
          <tbody>
            {t.rows.map(([name, free]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{free ? <><CheckIcon /><span className="sr-only">{t.yes}</span></> : <><i aria-hidden="true" /><span className="sr-only">{t.no}</span></>}</td>
                <td><CheckIcon /><span className="sr-only">{t.yes}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <Button kind="text" onPress={onBought}>{es.plan.offers.bought}</Button>
      </div>
      <div className="entry-foot">
        <Buy plan={plan} onFree={onFree} />
        <Renewal plan={plan} />
        <Button wide onPress={onFree}>{t.keepFree}</Button>
      </div>
    </main>
  );
}
