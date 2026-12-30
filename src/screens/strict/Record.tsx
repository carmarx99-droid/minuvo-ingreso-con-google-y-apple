import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { addDays, dutiesOn, fullLogs, recordOf, type Commitment, type LocalDate, type Stage } from '../../domain/index.ts';
import { longDate, plainDate, shortDay } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Row } from '../../ui/Row.tsx';
import { useThumb } from '../../ui/thumb.ts';
import { Numbers, Square, type Cell } from './shared.tsx';

const t = estricto.record;
const words: Record<Cell, string> = { ...t.verdicts, now: t.now, ahead: t.ahead };

/** Un cuadro por día. Tocar uno ya cerrado dice qué se hizo y qué no. */
export function Days({ pact, stage, data, today }: { pact: Commitment; stage: Stage; data: AppData; today: LocalDate }) {
  const [picked, setPicked] = useState<LocalDate | null>(null);
  const record = recordOf(pact, stage, data.allItems, data.logs, today);
  const by = new Map(record.days.map((d) => [d.day, d]));
  const days = Array.from({ length: pact.days }, (_, i) => addDays(pact.starts_on, i));
  const stateOf = (day: LocalDate): Cell => by.get(day)?.verdict ?? (stage === 'active' && day === today ? 'now' : 'ahead');
  const shown = picked === null ? record.days.at(-1) : by.get(picked);
  /** El marco se desliza de un día a otro. */
  const grid = useThumb<HTMLDivElement>(shown?.day, '[aria-pressed="true"]');
  const duties = shown ? dutiesOn(pact, data.allItems, fullLogs(data.logs), shown.day) : [];
  return (
    <>
      <section>
        <h2 className="quiet-head">{t.grid}</h2>
        <div ref={grid} className="strict-grid" role="group" aria-label={t.grid}>
          <i className="thumb" aria-hidden="true" />
          {days.map((day, i) => {
            const state = stateOf(day);
            return (
              <button key={day} type="button" disabled={state === 'ahead' || state === 'now'} aria-pressed={day === shown?.day} aria-label={`${estricto.day(i + 1, pact.days)}, ${shortDay(day)}: ${words[state]}`} onClick={() => setPicked(day)}>
                <Square state={state} />
              </button>
            );
          })}
        </div>
        <ul className="strict-legend note">{(['kept', 'failed', 'free'] as const).map((v) => <li key={v}><Square state={v} />{t.verdicts[v]}</li>)}</ul>
      </section>
      {shown ? (
        <section aria-live="polite">
          <div key={shown.day} className="strict-detail" data-picked={picked !== null || undefined}>
          <h2 className="strict-day">{longDate(shown.day)}</h2>
          <p>{t.result(shown.verdict, shown.done, shown.planned)}</p>
          {duties.length > 0 && (
            <ul className="group">
              {duties.map(({ item, done, late }) => <Row key={item.id} title={item.title} {...(late ? { note: t.late(plainDate(late, today)) } : {})} value={done ? t.done : t.missed} />)}
            </ul>
          )}
          </div>
        </section>
      ) : <p className="note">{t.start}</p>}
    </>
  );
}

/** «Registro»: lo que fue Progreso, durante el reto. Sale de las marcas; no se puede editar. */
export function Record(props: { pact: Commitment; data: AppData; today: LocalDate }) {
  const record = recordOf(props.pact, 'active', props.data.allItems, props.data.logs, props.today);
  return (
    <main className="page">
      <section>
        <Numbers record={record} />
        <p className="note">{t.shareNote}</p>
      </section>
      <Days {...props} stage="active" />
    </main>
  );
}
