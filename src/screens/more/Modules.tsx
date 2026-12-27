import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { BUILT, FREE, TABS, toggleModule } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { StarIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = es.more;
const HOURS = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];

export function Modules({ data: { active, chosen, modules, closingFrom, locked }, onPlan }: { data: AppData; onPlan: () => void }) {
  const { run } = useShell();
  return (
    <main className="page">
      <p className="note">{t.keep}</p>
      {TABS.map((tab) => {
        const list = BUILT.filter((m) => m.tab === tab);
        return list.length > 0 && (
          <section key={tab}>
            <h2 className="quiet-head">{es.tabs[tab]}</h2>
            <ul className="group" data-settings>
              {list.map((m) => (locked && !FREE.has(m.id) ? (
                <Row key={m.id} icon={<StarIcon />} title={es.modules[m.id][0]} note={es.modules[m.id][1]} value={es.plan.title} onOpen={onPlan} />
              ) : (
                <Row key={m.id} title={es.modules[m.id][0]} note={es.modules[m.id][1]}
                  check={{ checked: chosen.has(m.id), onChange: () => run(() => repo.setProfile({ modules: toggleModule(modules, m.id) })) }} />
              )))}
            </ul>
            {tab === 'today' && active.has('closing') && (
              <div className="field">
                <label htmlFor="closing-from">{t.closingFrom}</label>
                <select id="closing-from" className="field-input" value={closingFrom} onChange={(e) => run(() => repo.setProfile({ closing_from: e.target.value }))}>
                  {[...new Set([closingFrom, ...HOURS])].sort().map((h) => <option key={h}>{h}</option>)}
                </select>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
