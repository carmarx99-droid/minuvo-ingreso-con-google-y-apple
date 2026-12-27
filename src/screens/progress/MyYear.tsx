import { useState } from 'react';
import { LIMITS, PLANS, readPace, type Activity, type Pace } from '../../domain/index.ts';
import { simulator as t } from '../../i18n/simulator.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Ideas } from '../../ui/Ideas.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { YearOf } from '../../ui/Simulator.tsx';
import { yearPlan } from './yearPlan.ts';

/** «Tu año con 10 minutos»: primero lo que la persona escribe; Leer e Idioma son guías que se pueden cambiar. */
export function MyYear({ onHabit }: { onHabit: (name: string, minutes: number) => void }) {
  const plan = yearPlan.use();
  const { chosen, minutes } = plan;
  const mine = plan[chosen];
  const guide = chosen === 'own' ? null : t.guides[chosen];
  const [open, setOpen] = useState(false);
  const change = (next: Partial<Activity>) => yearPlan.set({ ...plan, [chosen]: { ...mine, ...next } });
  const name = mine.name.trim();
  const touched = guide && (mine.name !== guide.name || JSON.stringify(mine.measure) !== JSON.stringify(guide.measure));
  return (
    <div className="sim">
      <h2 className="sim-title">{t.title(minutes)}</h2>
      <Segments label={t.aim} options={PLANS.map((p) => [p, t.plans[p]] as const)} value={chosen} onChange={(p) => { yearPlan.set({ ...plan, chosen: p }); setOpen(false); }} />
      <div className="sim-mine" key={chosen}>
        <Field label={guide ? t.askGuide : t.ask} placeholder={guide?.name ?? t.example} value={mine.name} onChange={(n) => change({ name: n })} maxLength={LIMITS.name} enterKeyHint="done" />
        {!guide && !name && <Ideas label={t.examples} options={t.ideas.map((i) => i.name)} onPick={(n) => change(t.ideas.find((i) => i.name === n)!)} />}
      </div>
      <YearOf of={mine} minutes={minutes} onMinutes={(m) => yearPlan.set({ ...plan, minutes: m })}>
        {open ? <PaceForm key={chosen} measure={mine.measure} hours={!guide} onChange={(measure) => change({ measure })} onClose={() => setOpen(false)} />
          : (name || guide) && <Button kind="text" onPress={() => setOpen(true)}>{mine.measure ? t.pace : t.paceAdd}</Button>}
        {touched && <Button kind="text" onPress={() => { change(guide); setOpen(false); }}>{t.reset}</Button>}
        {name && <Button kind="primary" wide onPress={() => onHabit(name, minutes)}>{t.start(name, minutes)}</Button>}
      </YearOf>
    </div>
  );
}

const read = (text: string) => Number(text.replace(',', '.'));
/** Tantas cosas cada tantos minutos. Mientras falte algo se siguen mostrando horas, o lo último que sí se entendió. */
function PaceForm({ measure, hours, onChange, onClose }: { measure: Pace | null; hours: boolean; onChange: (measure: Pace | null) => void; onClose: () => void }) {
  const [draft, setDraft] = useState({ count: String(measure?.count ?? 1), unit: measure?.unit ?? '', every: String(measure?.every ?? 60) });
  const set = (part: Partial<typeof draft>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    const good = readPace({ count: read(next.count), every: read(next.every), unit: next.unit });
    if (good) onChange(good);
  };
  return (
    <div className="sim-pace">
      <div className="sim-pace-row">
        <Field label={t.count} type="number" value={draft.count} onChange={(count) => set({ count })} />
        <Field label={t.unitLabel} placeholder={t.unitExample} value={draft.unit} onChange={(unit) => set({ unit })} maxLength={LIMITS.unit} enterKeyHint="done" />
      </div>
      <Field label={t.every} hint={t.paceHint} type="number" value={draft.every} onChange={(every) => set({ every })} />
      <div className="actions">
        <Button onPress={onClose}>{t.ready}</Button>
        {hours && measure && <Button kind="text" onPress={() => { onChange(null); onClose(); }}>{t.onlyHours}</Button>}
      </div>
    </div>
  );
}
