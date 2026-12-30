import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import type { DayState, Item, LocalDate, Note, UUID } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { GoalIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = es.mission;
/** Cuántas propone para no convertir la elección en otra lista. */
const OFFER = 4;

export interface MissionRowProps {
  mission: Item | null;
  done: boolean;
  onCheck: () => void;
  onOpen: () => void;
  onPick: () => void;
}
/** Módulo «Misión del día», nivel esencial. */
export function MissionRow({ mission, done, onCheck, onOpen, onPick }: MissionRowProps) {
  return (
    <section>
      <div className="head-line">
        <h2 className="quiet-head">{t.title}</h2>
        {mission && !done && <Button kind="text" onPress={onPick}>{t.change}</Button>}
      </div>
      <ul className="group">
        {mission
          ? <Row title={mission.title} check={{ checked: done, onChange: onCheck }} onOpen={onOpen} />
          : <Row icon={<GoalIcon />} title={t.pick} note={t.pickNote} onOpen={onPick} />}
      </ul>
    </section>
  );
}

export interface MissionPickerProps {
  today: LocalDate;
  day: DayState | undefined;
  /** Tareas pendientes, sin la misión actual. */
  tasks: Item[];
  notes: AppData['notes'];
  onClose: () => void;
}
/** Contenido de la hoja: escribirla o tomar una que ya existe. */
export function MissionPicker({ today, day, tasks, notes, onClose }: MissionPickerProps) {
  const { notify, run } = useShell();
  const [title, setTitle] = useState('');
  const [tried, setTried] = useState(false);
  const before = day?.mission_id ?? null;
  const put = (mission_id: UUID | null) => repo.setDay({ mission_id }, today);

  const write = () => {
    setTried(true);
    if (!title.trim()) return;
    run(async () => {
      const { id } = await repo.newMission(title, today);
      onClose();
      notify(t.saved, () => run(async () => { await put(before); await repo.removeItem(id); }));
    });
  };
  const choose = (id: UUID | null) => run(async () => {
    await put(id);
    onClose();
    notify(id ? t.saved : t.cleared, () => run(() => put(before)));
  });
  const fromNote = (note: Note) => run(async () => {
    const undo = await repo.noteTo(note, 'mission', today);
    onClose();
    notify(t.saved, () => run(undo));
  });

  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); write(); }}>
      <Field label={t.field} placeholder={t.example} hint={t.hint} value={title} onChange={setTitle} maxLength={200} enterKeyHint="done"
        {...(tried && !title.trim() ? { error: t.missing } : {})} />
      <Button kind="primary" wide submit>{t.save}</Button>
      {tasks.length > 0 && (
        <div className="field">
          <h3>{t.fromTasks}</h3>
          <ul className="group">{tasks.slice(0, OFFER).map((x) => <Row key={x.id} title={x.title} onOpen={() => choose(x.id)} />)}</ul>
        </div>
      )}
      {notes.length > 0 && (
        <div className="field">
          <h3>{t.fromNotes}</h3>
          <ul className="group">{notes.slice(0, OFFER).map((x) => <Row key={x.id} title={x.text} onOpen={() => fromNote(x)} />)}</ul>
        </div>
      )}
      {before && <Button kind="text" onPress={() => choose(null)}>{t.clear}</Button>}
    </form>
  );
}
