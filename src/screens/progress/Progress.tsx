import { useMemo } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { featuredWeek, indexPast, weekView, type Aim, type Identity, type LocalDate } from '../../domain/index.ts';
import { dateRange, es } from '../../i18n/es.ts';
import { simulator } from '../../i18n/simulator.ts';
import { PlayIcon } from '../../ui/icons.tsx';
import { Button } from '../../ui/Button.tsx';
import { Row } from '../../ui/Row.tsx';
import { Simulator } from '../../ui/Simulator.tsx';
import { Identities } from './Identity.tsx';
import { Patterns } from './Patterns.tsx';
import { RhythmCard } from './Rhythm.tsx';
import { Year } from './Year.tsx';

export type ProgressPage = 'week';
export interface ProgressProps {
  today: LocalDate;
  data: AppData;
  onPage: (page: ProgressPage) => void;
  onIdentity: (identity: Identity | null) => void;
  /** Convierte lo simulado en un hábito. */
  onHabit: (aim: Aim, minutes: number) => void;
}

/** La pestaña Progreso. Solo lee: resume lo que producen las otras. Muestra los módulos encendidos. */
export function Progress({ today, data, onPage, onIdentity, onHabit }: ProgressProps) {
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
      {active.has('pixels') && <Year today={today} data={data} index={index} />}
      {active.has('simulator') && (
        <section>
          <div className="card">
            <Simulator onStart={(aim, minutes) => <Button wide onPress={() => onHabit(aim, minutes)}>{simulator.start(aim, minutes)}</Button>} />
          </div>
        </section>
      )}
      {active.has('patterns') && <Patterns today={today} data={data} index={index} />}
      {active.has('rhythm') && <RhythmCard today={today} index={index} />}
      {active.has('identity') && <Identities today={today} data={data} onOpen={onIdentity} />}
    </main>
  );
}
