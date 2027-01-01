import { APP_DOMAIN, APP_NAME } from '../../config/brand.ts';
import { STORE } from '../../config/store.ts';
import { alerts } from '../../data/alerts.ts';
import { seen } from '../../data/nudge.ts';
import { addDays, ANCHORS, GIFT_AFTER, giftOpen, googleReminder, icsFile, type AnchorId, type LocalDate, type Nudge, type Seen } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { tienda } from '../../i18n/tienda.ts';
import { install, installMode, isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { SproutIcon } from '../../ui/icons.tsx';
import { useShell } from '../shared.ts';

const t = es.nudge;

export interface NudgeProps {
  kind: Nudge;
  today: LocalDate;
  /** Los días en que hizo algo. */
  dates: ReadonlySet<LocalDate>;
  state: Seen;
  /** Abrió su semana de regalo. */
  onGift: () => void;
  onPlus: () => void;
}

export function NudgeCard({ kind, today, dates, state, onGift, onPlus }: NudgeProps) {
  const later = () => seen.set({ no: today });
  if (kind === 'tomorrow') return <Tomorrow today={today} anchor={state.anchor} />;
  if (kind === 'week')
    return (
      <section className="card nudge" data-block="sky" aria-label={t.week}>
        <h2>{t.week}</h2>
        <ul className="pots" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <li key={i} data-on={i < dates.size || undefined}>{i < dates.size && <SproutIcon />}</li>)}
        </ul>
        <p className="note">{t.weekNote(Math.min(7, dates.size))}</p>
      </section>
    );
  if (kind === 'gift')
    return (
      <section className="card nudge" data-block="sky" aria-label={t.gift}>
        <h2>{t.gift}</h2>
        <p>{t.giftNote(dates.size)}</p>
        <Button kind="primary" wide onPress={() => { seen.set({ gift: today }); onGift(); }}>{t.giftGo}</Button>
        <p className="note">{t.giftLimit}</p>
        <Button kind="text" onPress={later}>{t.no}</Button>
      </section>
    );
  const ended = state.gift !== null && !giftOpen(state.gift, today);
  return (
    <section className="card nudge" data-block="sky" aria-label={ended ? t.ended : t.year}>
      <h2>{ended ? t.ended : t.year}</h2>
      <YearPeek today={today} dates={dates} />
      <p>{ended ? t.endedNote : t.yearNote}</p>
      <Button wide onPress={onPlus}>{t.see}</Button>
      <Button kind="text" onPress={later}>{t.no}</Button>
    </section>
  );
}

/** Celebra lo hecho: cuántos días lleva hacia su semana de regalo. */
export const TowardGift = ({ days, fresh }: { days: number; fresh?: boolean }) => (
  <div className="toward" data-fresh={fresh || undefined}>
    <ul className="pots" aria-hidden="true">
      {Array.from({ length: GIFT_AFTER }, (_, i) => <li key={i} data-on={i < days || undefined}>{i < days && <SproutIcon />}</li>)}
    </ul>
    <p><strong>{t.path(days, GIFT_AFTER)}</strong> <span className="note">{t.pathNote}</span></p>
  </div>
);

/** Los últimos 7 días pintados y lo que falta del año en gris. */
export function YearPeek({ today, dates, cells = 56 }: { today: LocalDate; dates: ReadonlySet<LocalDate>; cells?: number }) {
  const last = Array.from({ length: 7 }, (_, i) => dates.has(addDays(today, i - 6)));
  return (
    <>
      <p className="sr-only">{t.yearDays(last.filter(Boolean).length)}</p>
      <div className="year-peek" aria-hidden="true">
        {Array.from({ length: cells }, (_, i) => <i key={i} data-on={(i < 7 && last[i]) || undefined} data-later={i >= 7 || undefined} />)}
      </div>
    </>
  );
}

/** Primero a qué hábito suyo se ata; después, cómo acordarse. */
function Tomorrow({ today, anchor }: { today: LocalDate; anchor: AnchorId | null }) {
  const mode = installMode();
  const close = () => seen.set({ tomorrow: true });
  if (anchor === null)
    return (
      <section className="card nudge" data-block="sky" aria-label={t.ask}>
        <h2>{t.ask}</h2>
        <p>{t.askNote}</p>
        <div className="chips" role="group" aria-label={t.askNote}>
          {(Object.keys(ANCHORS) as AnchorId[]).map((id) => <button key={id} type="button" className="chip" onClick={() => seen.set({ anchor: id })}>{t.anchors[id]}</button>)}
        </div>
        <Button kind="text" onPress={close}>{t.no}</Button>
      </section>
    );
  if (STORE) return <Remind anchor={anchor} onClose={close} />;
  const ios = isIos();
  const to = ios ? `https://${APP_DOMAIN}/${icsFile(anchor)}`
    : googleReminder(anchor, today, t.event(APP_NAME), `${t.eventNote} ${location.origin}${location.pathname}`);
  return (
    <section className="card nudge" data-block="sky" aria-label={t.set(t.anchors[anchor])}>
      <h2>{t.set(t.anchors[anchor])}</h2>
      <p>{t.setNote}</p>
      <a className="btn" data-kind="primary" data-wide href={to} target="_blank" rel="noopener noreferrer">{t.remind(ANCHORS[anchor])}</a>
      {ios && <p className="note">{t.remindIos(ANCHORS[anchor])}</p>}
      {mode === 'prompt' && <Button wide onPress={() => { void install(); }}>{t.install}</Button>}
      {mode === 'ios' && <p className="note">{t.installIos}</p>}
      <Button kind="text" onPress={close}>{t.done}</Button>
    </section>
  );
}

/** En la app de las tiendas el aviso lo pone el propio teléfono. */
function Remind({ anchor, onClose }: { anchor: AnchorId; onClose: () => void }) {
  const { notify, run } = useShell();
  const { daily } = alerts.use();
  const w = tienda.alerts;
  return (
    <section className="card nudge" data-block="sky" aria-label={t.set(t.anchors[anchor])}>
      <h2>{t.set(t.anchors[anchor])}</h2>
      <p>{daily ? w.active(ANCHORS[daily]) : w.card}</p>
      {!daily && <Button kind="primary" wide onPress={() => run(async () => { notify((await alerts.daily(anchor)) ? w.on : w.denied); })}>{w.set(ANCHORS[anchor])}</Button>}
      <Button kind="text" onPress={onClose}>{t.done}</Button>
    </section>
  );
}
