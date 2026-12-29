import { useState } from 'react';
import { LIBRARY } from '../../content/library.ts';
import { es } from '../../i18n/es.ts';
import { CheckIcon } from '../../ui/icons.tsx';
import { Segments } from '../../ui/Segments.tsx';

const t = es.entry.tour;
export interface DemoProps {
  /** Algo salió bien: Brote da un saltito. */
  onCheer: () => void;
}

const BEFORE = 12;
/** Cinco días hechos, ayer vacío. Al marcar hoy, la cuenta sigue: doce, trece. */
export function Guilt({ onCheer }: DemoProps) {
  const [done, setDone] = useState(false);
  return (
    <div className="demo">
      <p className="demo-count"><b key={String(done)}>{done ? BEFORE + 1 : BEFORE}</b> {t.guilt.unit}</p>
      <div className="demo-week">
        {t.guilt.days.map((day, i) => <span key={i} data-done aria-hidden="true"><i><CheckIcon /></i>{day}</span>)}
        <span aria-hidden="true"><i />{t.guilt.yesterday}</span>
        <button type="button" aria-pressed={done} onClick={() => { if (!done) onCheer(); setDone(!done); }}><i><CheckIcon /></i>{t.guilt.today}</button>
      </div>
      <p className="note" aria-live="polite"><span className="sr-only">{t.guilt.week}. </span>{done ? t.guilt.after : t.guilt.hint}</p>
    </div>
  );
}

const HABITS = ['Leer 10 páginas', 'Entrenar', 'Ordenar 10 minutos'].map((title) => LIBRARY.flatMap((a) => a.ideas).find((i) => i.title === title)!);
/** Los mismos tres hábitos, en su versión completa o en la corta. */
export function Effort({ onCheer }: DemoProps) {
  const [low, setLow] = useState(false);
  return (
    <div className="demo">
      <Segments label={t.effort.label} options={[['normal', t.effort.normal], ['low', t.effort.low]]} value={low ? 'low' : 'normal'}
        onChange={(v) => { if (v === 'low' && !low) onCheer(); setLow(v === 'low'); }} />
      <ul className="demo-habits" aria-live="polite">
        {HABITS.map((h, i) => <li key={`${h.title}${low}`} style={{ animationDelay: `${i * 60}ms` }}><i /><span>{low ? h.micro : h.title}</span></li>)}
      </ul>
      <p className="note">{t.effort.note}</p>
    </div>
  );
}
