import { useEffect } from 'react';
import { count } from '../../data/count.ts';
import type { AppData } from '../../data/hooks.ts';
import { seen } from '../../data/nudge.ts';
import { activeDates, addDays, companion, GIFT_AFTER, type LocalDate } from '../../domain/index.ts';
import { es, longDate } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Pet } from '../../ui/Pet.tsx';
import { YearPeek } from '../today/Nudge.tsx';

const t = es.preview;

/** Progreso sin Plus: sus últimos 7 días de verdad, y el año que se iría pintando. */
export function Preview({ today, data, onPlus }: { today: LocalDate; data: AppData; onPlus: () => void }) {
  const { gift } = seen.use();
  useEffect(() => { count('saw_plus'); }, []);
  const dates = activeDates(data.logs);
  const week = lastDays(today);
  const done = week.filter((day) => dates.has(day)).length;
  const ready = gift === null && dates.size >= GIFT_AFTER;
  return (
    <main className="page">
      <section className="card nudge" data-block="deep" aria-label={t.days}>
        <h2>{t.days}</h2>
        {done > 0 && (
          <div className="done-top">
            <p className="figure" aria-hidden="true">{done}</p>
            {data.style === 'companion' && <Pet {...companion({ activeDays: dates.size, doneToday: dates.has(today) ? 1 : 0, rested: false })} size={96} />}
          </div>
        )}
        <LastDays week={week} dates={dates} />
        <p className="note">{t.daysNote(done)}</p>
      </section>
      <section>
        {ready && (
          <>
            <Button kind="primary" wide onPress={() => seen.set({ gift: today })}>{t.open}</Button>
            <p className="note">{t.openNote}</p>
          </>
        )}
        {!ready && <p className="note">{gift === null ? t.soon : es.nudge.endedNote}</p>}
      </section>
      <section className="card nudge" aria-label={t.year}>
        <h2>{t.year}</h2>
        <YearPeek today={today} dates={dates} cells={98} />
        <p>{t.yearNote}</p>
        <Button wide onPress={onPlus}>{es.nudge.see}</Button>
      </section>
    </main>
  );
}

/** Los siete días que terminan hoy. */
export const lastDays = (today: LocalDate): LocalDate[] => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
export const LastDays = ({ week, dates }: { week: LocalDate[]; dates: ReadonlySet<LocalDate> }) => (
  <ul className="preview-week">
    {week.map((day) => (
      <li key={day} data-on={dates.has(day) || undefined}>
        <i aria-hidden="true" />
        <span aria-hidden="true">{longDate(day).slice(0, 2)}</span>
        <span className="sr-only">{t.day(longDate(day), dates.has(day))}</span>
      </li>
    ))}
  </ul>
);
