import { useEffect, useRef, useState } from 'react';
import { suggestMicro } from '../../content/library.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { activeDates, companion, sow, TINTS, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Ideas } from '../../ui/Ideas.tsx';
import { calm } from '../../ui/motion.ts';
import { PetName } from '../../ui/PetName.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';
import { plantFor } from './Trail.tsx';

const t = es.paths.seed;
const DAYS = [7, 14, 21, 30] as const;
type Days = `${(typeof DAYS)[number]}`;

/** Una meta con las palabras de la persona: qué, en cuántos días y su primer paso. Nada viene escrito; lo demás son ideas para tocar y cambiar. */
export function Seed({ data, today, more, onSown }: { data: AppData; today: LocalDate; more: boolean; onSown?: () => void }) {
  const { notify, run } = useShell();
  const [goal, setGoal] = useState('');
  const [asked, setAsked] = useState<1 | 2 | 3>(1);
  const [days, setDays] = useState<Days | null>(null);
  const [step, setStep] = useState('');
  const [cheer, setCheer] = useState(0);
  const named = goal.trim(), ready = named && days && step.trim();

  // Lo que se acaba de abrir queda a la vista, sin buscarlo.
  const card = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (asked > 1) card.current?.querySelector(`[data-ask='${asked}']`)?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
  }, [asked]);

  const forward = () => { if (named && asked === 1) { setAsked(2); setCheer((n) => n + 1); } };
  const plant = () => run(async () => {
    if (!ready) return;
    const own = data.paths.filter((p) => p.id !== null).length;
    const saved = await repo.savePath({ name: named, note: '', color: TINTS[own % TINTS.length]!, steps: sow(step, Number(days)), template: null, id: null, started_on: today });
    setGoal(''); setAsked(1); setDays(null); setStep('');
    onSown?.();
    notify(t.sown, () => run(async () => { await repo.removePath(saved); }));
  });
  const small = [suggestMicro(named), ...t.small];

  return (
    <form ref={card} className="card seed" data-block="mint" noValidate onSubmit={(e) => { e.preventDefault(); if (ready) plant(); else forward(); }}>
      <div className="seed-top" aria-hidden="true">
        {data.style === 'companion' && (
          <div className="own-pet"><Brote {...companion({ activeDays: activeDates(data.logs).size, doneToday: 0, rested: false })} size={84} cheer={cheer}
            {...(ready ? { face: 5 } : named ? { face: 4 } : {})} move={goal.length > 0 && asked === 1 ? 4 : null} /><PetName /></div>
        )}
        {named && data.style === 'companion' && <span key={asked + (named.length > 5 ? 1 : 0)} className="seed-says">{t.heard[ready || asked === 3 ? 2 : named.length > 5 ? 1 : 0]}</span>}
        <Plant size={plantFor(Number(days ?? 7))} grown={ready ? 0.8 : asked === 3 ? 0.55 : asked === 2 ? 0.35 : Math.min(0.25, named.length / 60)} width={46} />
      </div>
      <div data-ask="1" className="seed-ask">
        <Field label={more ? t.askMore : t.ask} placeholder={t.example} value={goal} onChange={setGoal} maxLength={60} enterKeyHint="next" />
        {!named && <Ideas label={t.examples} options={t.ideas} onPick={(idea) => { setGoal(idea); setCheer((n) => n + 1); }} />}
      </div>
      {named && asked === 1 && <Button kind="primary" wide submit>{t.next}</Button>}
      {asked > 1 && (
        <div data-ask="2" className="seed-ask seed-in">
          <h3>{t.days}</h3>
          <Segments label={t.days} options={DAYS.map((d) => [`${d}`, String(d)] as const)} value={days} onChange={(d) => { setDays(d); setAsked(3); setCheer((n) => n + 1); }} />
          <p className="note">{t.daysNote}</p>
        </div>
      )}
      {asked > 2 && (
        <div data-ask="3" className="seed-ask seed-in">
          <Field label={t.step} placeholder={t.stepExample} hint={t.stepHint} value={step} onChange={setStep} maxLength={80} enterKeyHint="done" />
          {!step.trim() && <Ideas label={t.stepIdeas} options={small} onPick={setStep} />}
        </div>
      )}
      {ready && <div className="seed-in"><Button kind="primary" wide submit>{t.sow}</Button></div>}
    </form>
  );
}
