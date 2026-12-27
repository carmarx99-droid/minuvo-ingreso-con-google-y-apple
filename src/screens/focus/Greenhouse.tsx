import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { addMonths, bloomOf, monthOf, plants, plantSize, type FocusSession, type LocalDate } from '../../domain/index.ts';
import { es, longDate, longMonth } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { BackIcon, ForwardIcon } from '../../ui/icons.tsx';
import { Plant } from '../../ui/Plant.tsx';

const t = es.greenhouse;
const minutes = (s: FocusSession) => Math.floor(s.done_seconds / 60);
const describe = (s: FocusSession) => [es.focus.time(minutes(s)), longDate(s.local_date), s.title].filter(Boolean).join(', ');

export function Greenhouse({ today, sessions }: { today: LocalDate; sessions: AppData['sessions'] }) {
  const all = plants(sessions);
  const [month, setMonth] = useState(monthOf(today));
  const [picked, setPicked] = useState<string | null>(null);
  const here = all.filter((s) => monthOf(s.local_date) === month);
  const first = all[0] ? monthOf(all[0].local_date) : month;
  const chosen = here.find((s) => s.id === picked);
  const go = (n: number) => { setMonth(addMonths(month, n)); setPicked(null); };

  return (
    <main className="page">
      <section>
        <div className="month">
          <Button kind="text" icon={<BackIcon />} label={t.before} disabled={month <= first} onPress={() => go(-1)} />
          <h2>{longMonth(month)}</h2>
          <Button kind="text" icon={<ForwardIcon />} label={t.after} disabled={month >= monthOf(today)} onPress={() => go(1)} />
        </div>
        {here.length === 0 ? <p className="note greenhouse-note">{all.length ? t.empty : t.first}</p> : (
          <>
            <p className="greenhouse-note">{t.count(here.length, here.reduce((n, s) => n + minutes(s), 0))}</p>
            <p className="note greenhouse-note greenhouse-picked" role="status">{chosen ? `${describe(chosen)}${chosen.dried ? `. ${t.dried}` : ''}` : t.tap}</p>
            <div className="greenhouse" role="group" aria-label={t.title}>
              {here.map((s) => (
                <button key={s.id} type="button" className="pot" aria-pressed={s.id === picked} aria-label={`${describe(s)}${s.dried ? `. ${t.dried}` : ''}`}
                  onClick={() => setPicked(s.id === picked ? null : s.id)}>
                  <Plant size={plantSize(s.done_seconds)} bloom={bloomOf(s.id)} dry={s.dried} width={46} />
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
