import { hasCloud, useAccount } from '../../data/account.ts';
import { APP_NAME } from '../../config/brand.ts';
import { STORE } from '../../config/store.ts';
import type { AppData } from '../../data/hooks.ts';
import { rating } from '../../data/rating.ts';
import { repo } from '../../data/store.ts';
import { BUILT, daysBetween, hadLife, levelOf, LEVELS, localDateOf, reviewWeek, trialUsed, upcoming, type LocalDate, type ModulePrefs } from '../../domain/index.ts';
import { es, plainDate } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { tienda } from '../../i18n/tienda.ts';
import { hint } from '../../native/index.ts';
import type { ConnectorPage } from './connectors/Connectors.tsx';
import type { Appearance } from '../../ui/appearance.ts';
import { Brote } from '../../ui/Brote.tsx';
import { CalendarIcon, CloudIcon, GoalIcon, InboxIcon, InfoIcon, ListIcon, LookIcon, PiecesIcon, PlugIcon, ReviewIcon, SaveIcon, ShieldIcon, StarIcon, StrictIcon, TimerIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { LegalLinks } from '../legal/LegalLinks.tsx';
import { useShell } from '../shared.ts';
import { accountState } from './Account.tsx';

const t = es.more;
const OPTIONS = LEVELS.map((level) => [level, t.levels[level]] as const);

/** Desde cuántos días antes se anuncia una fecha en su fila. */
const SOON = 30;

export type MorePage = 'browse' | 'calendar' | 'goals' | 'goal' | 'weekly' | 'modules' | 'plan' | 'look' | 'account' | 'backup' | 'status' | 'admin' | 'alerts' | 'strict' | ConnectorPage;
export interface MoreProps {
  today: LocalDate;
  timeZone: string;
  data: AppData;
  look: Appearance;
  /** Firmó un reto que empieza mañana. */
  waiting: boolean;
  onPage: (page: MorePage) => void;
  onInbox: () => void;
  onDress: () => void;
  onRate: () => void;
}

export function More({ today, timeZone, data, look, waiting, onPage, onInbox, onDress, onRate }: MoreProps) {
  const { notify, run } = useShell();
  const { active, modules } = data;
  const account = useAccount();
  const { stars: rated } = rating.use();
  const level = levelOf(modules);
  const setLevel = (next: ModulePrefs, text?: string) => run(async () => {
    await repo.setProfile({ modules: next });
    if (text) notify(text, () => setLevel(modules));
  });
  const count = data.items.filter((i) => i.kind === 'habit' || !data.logs.some((l) => l.item_id === i.id)).length;
  const next = upcoming(data.dates, today)[0];
  const goals = data.goals.filter((g) => g.achieved_on === null).length;
  const week = reviewWeek(today, data.reviewDay);
  const reviewed = data.weekly.some((r) => r.week === week && r.closed_at !== null);
  const { feed, on, links } = data.connectors;
  const connected = [feed !== null || links.google === 'on' || links.outlook === 'on', on, links.notion === 'on'].filter(Boolean).length;
  const worn = Object.values(data.look.wearing).at(-1);

  return (
    <main className="page">
      <section>
        <h2 className="quiet-head">{t.level}</h2>
        <Segments label={t.level} options={OPTIONS} value={level}
          onChange={(next) => setLevel({ level: next, changes: {} }, t.levelSet(t.levels[next]))} />
        <p className="note">{!level ? t.custom : level === 'full' && data.locked ? t.fullFree : t.levelNotes[level]}</p>
        <ul className="group">
          <Row icon={<PiecesIcon />} title={t.one} value={t.count(active.size, BUILT.length)} onOpen={() => onPage('modules')} />
          <Row icon={<StarIcon />} title={es.plan.title} value={data.plus ? es.plan.on : data.giftUntil ? es.plan.giftRow(plainDate(data.giftUntil, today)) : es.plan.see} onOpen={() => onPage('plan')} />
        </ul>
      </section>
      <section>
        <h2 className="quiet-head">{t.system}</h2>
        <ul className="group">
          <Row icon={<ListIcon />} title={active.has('systems') ? es.browse.withSystems : es.browse.title}
            {...(count ? { value: String(count) } : {})} onOpen={() => onPage('browse')} />
          {active.has('calendar') && (
            <Row icon={<CalendarIcon />} title={es.calendar.title} {...(next && next.left <= SOON ? { note: es.calendar.soon(next.mark.title, next.left) } : {})} onOpen={() => onPage('calendar')} />
          )}
          {active.has('goals') && <Row icon={<GoalIcon />} title={es.goals.title} {...(goals ? { value: String(goals) } : {})} onOpen={() => onPage('goals')} />}
          {active.has('weekly') && (
            <Row icon={<ReviewIcon />} title={es.weekly.title} value={!reviewed && hadLife(data, week) ? es.weekly.ready : es.weekdays[data.reviewDay]} onOpen={() => onPage('weekly')} />
          )}
          {active.has('inbox') && (
            <Row icon={<InboxIcon />} title={es.inbox.title} {...(data.notes.length ? { value: String(data.notes.length) } : {})} onOpen={onInbox} />
          )}
          <Row icon={<StrictIcon />} title={estricto.name} {...(waiting ? { value: estricto.row.soon } : data.plus ? {} : { value: trialUsed(data.pacts) ? estricto.row.plus : estricto.row.trial })} onOpen={() => onPage('strict')} />
        </ul>
      </section>
      <section>
        <h2 className="quiet-head">{t.app}</h2>
        <ul className="group">
          {look.style === 'companion' && (
            <Row icon={<span className="row-pet"><Brote stage={0} mood="calm" bloom={false} still size={30} /></span>}
              title={data.look.name || es.companion.defaultName} {...(worn ? { value: es.companion.pieces[worn] } : {})} onOpen={onDress} />
          )}
          <Row icon={<LookIcon />} title={es.look.title} value={es.look.ambients[look.ambient][0]} onOpen={() => onPage('look')} />
          {hasCloud && <Row icon={<CloudIcon />} title={es.account.title} value={accountState(account)} onOpen={() => onPage('account')} />}
          {!data.plus ? <Row icon={<PlugIcon />} title={es.connectors.title} value={es.plan.title} onOpen={() => onPage('plan')} />
            : active.has('connectors') && <Row icon={<PlugIcon />} title={es.connectors.title} {...(connected ? { value: es.connectors.active(connected) } : {})} onOpen={() => onPage('connectors')} />}
          {STORE && <Row icon={<TimerIcon />} title={tienda.alerts.title} note={tienda.alerts.row} onOpen={() => onPage('alerts')} />}
          <Row icon={<SaveIcon />} title={es.backup.title}
            value={data.backupAt ? es.backup.ago(daysBetween(localDateOf(data.backupAt, timeZone), today)) : es.backup.never} onOpen={() => onPage('backup')} />
          {STORE ? <Row icon={<StarIcon />} title={es.rating.row(APP_NAME)} onOpen={() => hint((phone) => phone.rate())} /> : rating.on && <Row icon={<StarIcon />} title={es.rating.row(APP_NAME)} {...(rated !== null ? { value: es.rating.stars(rated) } : {})} onOpen={onRate} />}
          <Row icon={<InfoIcon />} title={es.look.status} onOpen={() => onPage('status')} />
          {!STORE && account.admin && <Row icon={<ShieldIcon />} title={es.admin.title} onOpen={() => onPage('admin')} />}
        </ul>
        <LegalLinks />
      </section>
    </main>
  );
}
