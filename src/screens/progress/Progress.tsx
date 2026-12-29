import { useMemo } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { featuredWeek, indexPast, weekView, type Identity, type LocalDate } from '../../domain/index.ts';
import { dateRange, es, plainDate } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { PlayIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { Identities } from './Identity.tsx';
import { Preview } from './Preview.tsx';
import { MyYear } from './MyYear.tsx';
import { Patterns } from './Patterns.tsx';
import { RhythmCard } from './Rhythm.tsx';
import { Year } from './Year.tsx';

export type ProgressPage = 'week';
export interface ProgressProps {
  today: LocalDate;
  data: AppData;
  onPage: (page: ProgressPage) => void;
  onIdentity: (identity: Identity | null) => void;
  onPlus: () => void;
  /** Convierte lo simulado en un hábito. */
  onHabit: (name: string, minutes: number) => void;
}

/** La pestaña Progreso. Solo lee: resume lo que producen las otras. Muestra los módulos encendidos. */
export function Progress(props: ProgressProps) {
  return props.data.locked ? <Preview today={props.today} data={props.data} onPlus={props.onPlus} /> : <Full {...props} />;
}

function Full({ today, data, onPage, onIdentity, onHabit, onPlus }: ProgressProps) {
  const { active } = data;
  const index = useMemo(() => indexPast(data), [data]);
  const week = useMemo(() => weekView(data, index, featuredWeek(data, today), today), [data, index, today]);
  return (
    <main className="page">
      {active.has('week') && (
        <section>
          <ul className="group">
            <Row icon={<PlayIcon />} title={es.week.title} note={week.empty ? es.week.none : week.open ? es.week.open : dateRange(week.from, week.to)}
              onOpen={() => onPage('week')} />
          </ul>
        </section>
      )}
      {data.giftUntil && (
        <section>
          <p className="note">{data.giftUntil === today ? es.plan.giftLast : es.plan.giftUntil(plainDate(data.giftUntil, today))}</p>
          <Button kind="text" onPress={onPlus}>{es.plan.giftPlans}</Button>
        </section>
      )}
      {active.has('pixels') && <Year today={today} data={data} index={index} />}
      {active.has('simulator') && (
        <section>
          <div className="card">
            <MyYear onHabit={onHabit} />
          </div>
        </section>
      )}
      {active.has('patterns') && <Patterns today={today} data={data} index={index} />}
      {active.has('rhythm') && <RhythmCard today={today} index={index} />}
      {active.has('identity') && <Identities today={today} data={data} onOpen={onIdentity} />}
    </main>
  );
}
