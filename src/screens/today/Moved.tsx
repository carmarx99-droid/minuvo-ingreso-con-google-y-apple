import type { Item, ItemLog, LocalDate, Move } from '../../domain/index.ts';
import { es, nearDay } from '../../i18n/es.ts';

const t = es.today.moved;
/** Cuántas de las que ya tenía ese día se nombran; las demás se cuentan. */
const OWN = 2;

export interface MovedProps {
  today: LocalDate;
  items: Item[];
  logs: ItemLog[];
  moves: Move[];
  onKeep: (item: Item) => void;
}

/** Los días que reciben lo que hoy no cabe, con lo que ya tenían. Mientras se arrastra la pila es un anticipo. */
export function Moved({ today, items, logs, moves, onKeep }: MovedProps) {
  const done = new Set(logs.map((l) => l.item_id));
  const moving = new Set(moves.map((m) => m.id));
  return (
    <section>
      <h2 className="quiet-head">{t.title}</h2>
      <div className="ahead">
        {[...new Set(moves.map((m) => m.to))].sort().map((day) => {
          const own = items.filter((i) => i.due_on === day && !moving.has(i.id) && !done.has(i.id));
          return (
            <div key={day} className="ahead-day">
              <h3>{nearDay(day, today)}</h3>
              <ul>
                {own.slice(0, OWN).map((i) => <li key={i.id} className="ahead-own">{i.title}</li>)}
                {own.length > OWN && <li className="note">{t.more(own.length - OWN)}</li>}
                {moves.filter((m) => m.to === day).map((m) => {
                  const item = items.find((i) => i.id === m.id)!;
                  return (
                    <li key={m.id} data-fly={m.id}>
                      <button type="button" className="ahead-moved" onClick={() => onKeep(item)}>
                        <span>{item.title}</span>
                        <span className="note">{t.from}</span>
                        <span className="sr-only">{t.keep}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="note">{t.note}</p>
    </section>
  );
}
