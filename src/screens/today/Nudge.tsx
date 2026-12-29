import { APP_DOMAIN, APP_NAME } from '../../config/brand.ts';
import { launch } from '../../data/launch.ts';
import { seen } from '../../data/nudge.ts';
import { addDays, ANCHORS, googleReminder, icsFile, type AnchorId, type LocalDate, type Nudge, type Seen } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { install, installMode, isIos } from '../../pwa.ts';
import { Button } from '../../ui/Button.tsx';
import { SproutIcon } from '../../ui/icons.tsx';

const t = es.nudge;

export interface NudgeProps {
  kind: Nudge;
  today: LocalDate;
  /** Los días en que hizo algo. */
  dates: ReadonlySet<LocalDate>;
  state: Seen;
  onWeek: () => void;
  onPlus: () => void;
}

export function NudgeCard({ kind, today, dates, state, onWeek, onPlus }: NudgeProps) {
  const later = () => seen.set({ no: today });
  if (kind === 'tomorrow') return <Tomorrow today={today} anchor={state.anchor} />;
  if (kind === 'week')
    return (
      <section className="card nudge" aria-label={t.week}>
        <h2>{t.week}</h2>
        <ul className="pots" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <li key={i} data-on={i < dates.size || undefined}>{i < dates.size && <SproutIcon />}</li>)}
        </ul>
        <p className="note">{t.weekNote(Math.min(7, dates.size))}</p>
      </section>
    );
  if (kind === 'gift')
    return (
      <section className="card nudge" aria-label={t.gift}>
        <h2>{t.gift}</h2>
        <p>{t.giftNote(dates.size)}</p>
        <Button kind="primary" wide onPress={() => { seen.set({ gift: today }); onWeek(); }}>{t.giftGo}</Button>
        <Button kind="text" onPress={later}>{t.no}</Button>
      </section>
    );
  const last = Array.from({ length: 7 }, (_, i) => dates.has(addDays(today, i - 6)));
  return (
    <section className="card nudge" aria-label={t.year}>
      <h2>{t.year}</h2>
      <p className="sr-only">{t.yearDays(last.filter(Boolean).length)}</p>
      <div className="year-peek" aria-hidden="true">
        {Array.from({ length: 56 }, (_, i) => <i key={i} data-on={(i < 7 && last[i]) || undefined} data-later={i >= 7 || undefined} />)}
      </div>
      <p>{t.yearNote}</p>
      <Button wide onPress={onPlus}>{t.see}</Button>
      <Button kind="text" onPress={later}>{t.no}</Button>
    </section>
  );
}

/** Primero a qué hábito suyo se ata; después, cómo acordarse. */
function Tomorrow({ today, anchor }: { today: LocalDate; anchor: AnchorId | null }) {
  const { owner } = launch.use();
  const mode = installMode();
  const close = () => seen.set({ tomorrow: true });
  if (anchor === null)
    return (
      <section className="card nudge" aria-label={t.ask}>
        <h2>{t.ask}</h2>
        <p>{t.askNote}</p>
        <div className="chips" role="group" aria-label={t.askNote}>
          {(Object.keys(ANCHORS) as AnchorId[]).map((id) => <button key={id} type="button" className="chip" onClick={() => seen.set({ anchor: id })}>{t.anchors[id]}</button>)}
        </div>
        <Button kind="text" onPress={close}>{t.no}</Button>
      </section>
    );
  const ios = isIos();
  const to = ios ? `https://${owner.site || APP_DOMAIN}/${icsFile(anchor)}`
    : googleReminder(anchor, today, t.event(APP_NAME), `${t.eventNote} ${location.origin}${location.pathname}`);
  return (
    <section className="card nudge" aria-label={t.set(t.anchors[anchor])}>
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
