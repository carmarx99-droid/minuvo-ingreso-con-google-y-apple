import { useState } from 'react';
import { suggestMicro } from '../../content/library.ts';
import { EVERY_DAY } from '../../data/repo.ts';
import { repo } from '../../data/store.ts';
import { habitStarted, taskRule, type Commitment, type Item, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';
import { DayPicker, daysText } from './shared.tsx';

const t = estricto.item;
const KINDS = [['task', t.task], ['habit', t.habit]] as const;

/** La hoja de agregar y de ver algo durante el reto. App la monta de nuevo cada vez que se abre. */
export function StrictEditor({ pact, item, today, onClose }: { pact: Commitment; item: Item | null; today: LocalDate; onClose: () => void }) {
  const { notify, run } = useShell();
  const [kind, setKind] = useState<'task' | 'habit'>('task');
  const [title, setTitle] = useState(item?.title ?? '');
  const [due, setDue] = useState(item ? (item.due_on ?? '') : today);
  const [days, setDays] = useState<number[]>(EVERY_DAY);
  const [tried, setTried] = useState(false);
  const remove = item && (
    <Button kind="danger" onPress={() => run(async () => {
      await repo.removeItem(item.id);
      onClose();
      notify(es.editor.removed, () => run(() => repo.restoreItem(item.id)));
    })}>{t.remove}</Button>
  );

  if (item?.kind === 'habit') return (
    <div className="form">
      <h3>{item.title}</h3>
      <p className="note">{daysText(item.history.findLast((s) => s.from <= today || !habitStarted(item, today))?.weekdays ?? [])}</p>
      {habitStarted(item, today) ? <p>{t.habitLocked}</p> : <><p className="note">{t.fromTomorrow}</p>{remove}</>}
    </div>
  );
  const locked = item !== null && taskRule(item, { paused: true }, pact, today) === 'arrived';
  if (item && locked) return (
    <div className="form">
      <h3>{item.title}</h3>
      <p>{t.locked}</p>
      {item.due_on === today && <p className="note">{t.removeCounts}</p>}
      {remove}
    </div>
  );

  const habit = kind === 'habit';
  const invalid = !title.trim() || (habit && days.length === 0) || (due !== '' && due < today);
  const save = () => {
    setTried(true);
    if (invalid) return;
    run(async () => {
      const input = { title: title.trim(), micro_action: item?.micro_action ?? suggestMicro(title) };
      if (item) await repo.editItem(item.id, { ...input, due_on: due || null });
      else await (habit ? repo.addHabit({ ...input, weekdays: days }) : repo.addTask({ ...input, due_on: due || null }));
      onClose();
      notify(es.editor.saved);
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      {!item && <Segments label={t.kind} options={KINDS} value={kind} onChange={setKind} />}
      <Field label={t.name} value={title} onChange={setTitle} maxLength={200} enterKeyHint="done" {...(tried && !title.trim() ? { error: t.nameMissing } : {})} />
      {habit ? (
        <div className="field">
          <span className="field-name">{t.days}</span>
          <DayPicker label={t.days} value={days} onChange={setDays} />
          <p className="note">{days.length === 0 ? t.daysMissing : t.fromTomorrow}</p>
        </div>
      ) : (
        <Field label={t.due} type="date" value={due} onChange={setDue} hint={due === '' ? t.dueNone : due <= today ? t.dueToday : t.dueLater}
          {...(tried && due !== '' && due < today ? { error: estricto.rules.past } : {})} />
      )}
      <Button kind="primary" wide submit>{es.save}</Button>
      {remove}
    </form>
  );
}
