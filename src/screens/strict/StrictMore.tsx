import { STORE } from '../../config/store.ts';
import { hasCloud, useAccount } from '../../data/account.ts';
import type { AppData } from '../../data/hooks.ts';
import { daysBetween, localDateOf, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { tienda } from '../../i18n/tienda.ts';
import type { Appearance } from '../../ui/appearance.ts';
import { CalendarIcon, CloudIcon, GoalIcon, InboxIcon, InfoIcon, SaveIcon, StarIcon, StrictIcon, TimerIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';
import type { MorePage } from '../more/More.tsx';
import { accountState } from '../more/Account.tsx';

/** Más durante el reto. Cuenta, copia, plan, soporte y legales nunca se cierran. */
export function StrictMore({ data, today, timeZone, look, onLook, onPage, onInbox }: {
  data: AppData; today: LocalDate; timeZone: string; look: Appearance; onLook: (next: Appearance) => void; onPage: (page: MorePage) => void; onInbox: () => void;
}) {
  const account = useAccount();
  const t = estricto.more;
  return (
    <main className="page">
      <section>
        <ul className="group"><Row icon={<StrictIcon />} title={t.pact} onOpen={() => onPage('strict')} /></ul>
      </section>
      <section>
        <h2 className="quiet-head">{t.mine}</h2>
        <ul className="group">
          <Row icon={<InboxIcon />} title={es.inbox.title} {...(data.notes.length ? { value: String(data.notes.length) } : {})} onOpen={onInbox} />
          {data.active.has('calendar') && <Row icon={<CalendarIcon />} title={es.calendar.title} onOpen={() => onPage('calendar')} />}
          {data.active.has('goals') && <Row icon={<GoalIcon />} title={es.goals.title} onOpen={() => onPage('goals')} />}
        </ul>
      </section>
      <section>
        <h2 className="quiet-head">{t.app}</h2>
        <ul className="group">
          {hasCloud && <Row icon={<CloudIcon />} title={es.account.title} value={accountState(account)} onOpen={() => onPage('account')} />}
          <Row icon={<SaveIcon />} title={es.backup.title} value={data.backupAt ? es.backup.ago(daysBetween(localDateOf(data.backupAt, timeZone), today)) : es.backup.never} onOpen={() => onPage('backup')} />
          <Row icon={<StarIcon />} title={es.plan.title} value={data.plus ? es.plan.on : es.plan.see} onOpen={() => onPage('plan')} />
          {STORE && <Row icon={<TimerIcon />} title={tienda.alerts.title} onOpen={() => onPage('alerts')} />}
          <Row icon={<InfoIcon />} title={es.look.status} onOpen={() => onPage('status')} />
        </ul>
        <ul className="group" data-settings>
          <Row title={es.look.readable} note={es.look.readableNote} check={{ checked: look.readable, onChange: (readable) => onLook({ ...look, readable }) }} />
        </ul>
        <LegalLinks />
      </section>
    </main>
  );
}
