import { useState } from 'react';
import type { AppData } from '../data/hooks.ts';
import { repo } from '../data/store.ts';
import { consistency, type Item, type LocalDate, type System } from '../domain/index.ts';
import { es, plainDate } from '../i18n/es.ts';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { EditIcon } from '../ui/icons.tsx';
import { Row } from '../ui/Row.tsx';
import { useShell } from './shared.ts';

const t = es.browse;
/** Con menos días, un porcentaje dice más del azar que de la persona. */
const ENOUGH = 7;

function frequency(item: Item, done: boolean, today: LocalDate): string {
  if (item.paused_at !== null) return t.paused;
  if (item.kind === 'task') return done ? t.done : item.due_on !== null && item.due_on > today ? t.onDay(plainDate(item.due_on, today)) : t.once;
  if (item.weekdays === null) return t.any;
  if (item.weekdays.length === 7) return t.every;
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => item.weekdays?.includes(d)).map((d) => es.weekdaysShort[d]).join(' ');
}

export interface BrowseProps {
  today: LocalDate;
  data: AppData;
  onEdit: (item: Item) => void;
  onSystem: (system: System | null) => void;
}

export function Browse({ today, data, onEdit, onSystem }: BrowseProps) {
  const doneBefore = new Set(data.logs.filter((l) => l.local_date < today).map((l) => l.item_id));
  const doneToday = new Set(data.logs.filter((l) => l.local_date === today).map((l) => l.item_id));
  const grouped = data.active.has('systems');
  const systems = grouped ? data.systems : [];
  // Una tarea hecha se queda a la vista solo ese día.
  const items = data.items.filter((i) => i.kind === 'habit' || !doneBefore.has(i.id));
  const known = new Set(systems.map((s) => s.id));
  const loose = items.filter((i) => i.system_id === null || !known.has(i.system_id));
  const rows = (list: Item[]) => (
    <ul className="group">
      {list.map((i) => <Row key={i.id} title={i.title} note={frequency(i, doneToday.has(i.id), today)} onOpen={() => onEdit(i)} />)}
    </ul>
  );
  const block = (s: System) => {
    const inside = items.filter((i) => i.system_id === s.id);
    return (
      <section key={s.id}>
        <div className="system-head">
          <div>
            <h3>{s.name}</h3>
            {s.cue && <p className="note">{s.cue}</p>}
          </div>
          <Button kind="text" icon={<EditIcon />} label={`${t.editSystem}: ${s.name}`} onPress={() => onSystem(s)} />
        </div>
        {inside.length > 0 ? rows(inside) : <p className="note">{t.emptySystem}</p>}
      </section>
    );
  };

  const areaIds = new Set(data.areas.map((a) => a.id));
  const areas: { id: string; name: string | null; systems: System[] }[] = data.areas.map((a) => ({ id: a.id, name: a.name, systems: systems.filter((s) => s.area_id === a.id) }));
  areas.push({ id: '', name: areas.some((a) => a.systems.length > 0) ? t.noArea : null, systems: systems.filter((s) => s.area_id === null || !areaIds.has(s.area_id)) });

  const month = consistency(data.items.filter((i) => i.kind === 'habit'), data.logs, new Set(data.days.filter((d) => d.rested).map((d) => d.local_date)), today);

  return (
    <main className="page">
      {month.ratio !== null && month.planned >= ENOUGH && (
        <section>
          <h2 className="quiet-head">{t.consistency}</h2>
          <p className="figure">{Math.round(month.ratio * 100)} %</p>
          <p className="note">{t.consistencyNote(month.done, month.planned)}</p>
        </section>
      )}
      {areas.filter((a) => a.systems.length > 0).map((a) => (
        <section key={a.id} className="area">
          {a.name && <h2>{a.name}</h2>}
          {a.systems.map(block)}
        </section>
      ))}
      {(loose.length > 0 || systems.length === 0) && (
        <section>
          {systems.length > 0 && <h2>{t.loose}</h2>}
          {loose.length > 0 ? rows(loose) : <p className="note">{t.empty}</p>}
        </section>
      )}
      {grouped && <Button onPress={() => onSystem(null)}>{t.newSystem}</Button>}
    </main>
  );
}

export function SystemEditor({ system, areas, onClose }: { system: System | null; areas: AppData['areas']; onClose: () => void }) {
  const { notify, run } = useShell();
  const [name, setName] = useState(system?.name ?? '');
  const [cue, setCue] = useState(system?.cue ?? '');
  const [area, setArea] = useState(areas.find((a) => a.id === system?.area_id)?.name ?? '');
  const [tried, setTried] = useState(false);
  return (
    <form className="form" noValidate onSubmit={(e) => {
      e.preventDefault();
      setTried(true);
      if (!name.trim()) return;
      run(async () => {
        await repo.saveSystem({ ...(system ? { id: system.id } : {}), name, cue, area });
        onClose();
        notify(es.editor.saved);
      });
    }}>
      <Field label={t.name} placeholder={t.nameExample} value={name} onChange={setName} maxLength={80} enterKeyHint="done"
        {...(tried && !name.trim() ? { error: t.nameMissing } : {})} />
      <Field label={t.cue} placeholder={t.cueExample} hint={t.cueHint} value={cue} onChange={setCue} maxLength={120} enterKeyHint="done" />
      <Field label={t.area} placeholder={t.areaExample} value={area} onChange={setArea} maxLength={60} enterKeyHint="done" />
      {areas.length > 0 && (
        <div className="actions">
          {areas.map((a) => <Button key={a.id} pressed={a.name === area} onPress={() => setArea(a.name === area ? '' : a.name)}>{a.name}</Button>)}
        </div>
      )}
      <Button kind="primary" wide submit>{es.save}</Button>
      {system && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const inside = await repo.removeSystem(system.id);
            onClose();
            notify(t.removed, () => run(() => repo.restoreSystem(system.id, inside)));
          })}>
            {es.editor.remove}
          </Button>
        </div>
      )}
    </form>
  );
}
