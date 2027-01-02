import { useRef } from 'react';
import { addDays, pendingOn, unmoved, type Item, type ItemLog, type LocalDate, type Move } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { useFly } from '../../ui/fly.ts';
import { AnchorIcon } from '../../ui/icons.tsx';

const t = es.today.frontier;

export interface FrontierProps {
  today: LocalDate;
  items: Item[];
  logs: ItemLog[];
  anchors: ReadonlySet<string>;
  /** Lo que la pila tiene movido ahora, y lo que movería. */
  stood: Move[];
  moves: Move[];
  /** Solo al soltar la pila: mientras se arrastra no hay nada que confirmar. */
  onConfirm?: (() => void) | undefined;
  onCancel: () => void;
}

/** Qué queda en hoy y qué en mañana, antes de guardar nada. */
export function Frontier({ today, items, logs, anchors, stood, moves, onConfirm, onCancel }: FrontierProps) {
  const original = unmoved(items, stood);
  const leaving = new Set(moves.map((m) => m.id));
  const here = pendingOn(original, logs, today).filter((i) => !leaving.has(i.id));
  const tomorrow = addDays(today, 1);
  const done = new Set(logs.filter((l) => l.deleted_at === null).map((l) => l.item_id));
  const there = original.filter((i) => leaving.has(i.id) || (i.kind === 'task' && i.deleted_at === null && i.paused_at === null && i.due_on === tomorrow && !done.has(i.id)));
  const sides = [['today', t.today(here.length), here], ['tomorrow', t.tomorrow(there.length), there]] as const;
  const board = useRef<HTMLDivElement>(null);
  useFly(board, moves.map((m) => m.id).join(), 70);
  const back = stood.filter((m) => !leaving.has(m.id)).length;
  return (
    <div className="frontier" role="group" aria-label={t.title} ref={board}>
      <p className="frontier-sum">{moves.length ? t.lighter(moves.length) : t.back(back)}</p>
      {sides.map(([id, title, list]) => (
        <div key={id} className="frontier-side" data-side={id}>
          <h3>{title}</h3>
          <ul>
            {list.map((i) => (
              <li key={i.id} data-fly={i.id}>
                <span>{i.title}</span>
                {leaving.has(i.id) && <small className="frontier-why">{t.why}</small>}
                {anchors.has(i.id) && <span className="anchor"><AnchorIcon />{es.today.anchor.tag}</span>}
              </li>
            ))}
            {list.length === 0 && <li className="note">{t.none}</li>}
          </ul>
        </div>
      ))}
      {onConfirm && (
        <>
          <p className="note">{t.note}</p>
          <Button kind="primary" wide onPress={onConfirm}>{t.confirm}</Button>
          <Button kind="text" onPress={onCancel}>{t.cancel}</Button>
        </>
      )}
    </div>
  );
}
