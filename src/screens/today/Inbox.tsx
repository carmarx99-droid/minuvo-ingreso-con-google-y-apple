import { useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import type { LocalDate, Note } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Row } from '../../ui/Row.tsx';
import { AskSensitive } from '../legal/Agree.tsx';
import { CapturePreview, useCapture, useSaveCapture, type CaptureRoutes, type Planned } from '../Capture.tsx';
import { useShell } from '../shared.ts';

const t = es.inbox;

/** Módulo «Pendientes e ideas», nivel esencial. Contenido de la hoja. `start` llega de un enlace: se muestra escrito, y la persona decide si lo guarda. */
export function Inbox({ today, notes, mission, start, routes, onEdit }: {
  today: LocalDate; notes: AppData['notes']; mission: boolean; start: string; routes: CaptureRoutes; onEdit: (capture: Planned) => void;
}) {
  const { notify, run } = useShell();
  const [text, setText] = useState(start);
  const [open, setOpen] = useState<string | null>(null);

  /** Aquí se anota para después: solo se propone algo si dijo cuándo, cuánto o cómo se siente. */
  const found = useCapture(text, routes);
  const capture = found?.kind === 'task' && found.on === null ? null : found;
  const keep = useSaveCapture(() => setText(''));
  const add = () => {
    if (!text.trim()) return;
    run(async () => { await repo.addNote(text); setText(''); });
  };
  const drop = (note: Note) => run(async () => {
    await repo.removeNote(note.id);
    notify(t.done, () => run(() => repo.restoreNote(note.id)));
  });
  const turn = (note: Note, kind: 'mission' | 'task' | 'habit') => run(async () => {
    const undo = await repo.noteTo(note, kind, today);
    setOpen(null);
    notify(t.moved[kind], () => run(undo));
  });

  return (
    <AskSensitive>
      <div className="form">
        <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (capture && capture.kind !== 'low') keep(capture); else add(); }}>
          <Field label={t.field} placeholder={t.example} value={text} onChange={setText} maxLength={300} enterKeyHint="done" />
          {capture ? (
            <>
              <CapturePreview capture={capture} routes={routes} onEdit={onEdit} />
              <Button wide onPress={add}>{es.capture.note}</Button>
            </>
          ) : <Button kind="primary" wide submit disabled={!text.trim()}>{t.save}</Button>}
        </form>
        {notes.length === 0 ? <p className="note">{t.empty}</p> : (
          <ul className="group">
            {notes.map((note) => (
              <Row key={note.id} title={note.text} check={{ checked: false, onChange: () => drop(note) }}
                expanded={open === note.id} onOpen={() => setOpen(open === note.id ? null : note.id)}>
                <span className="note">{t.into}</span>
                <div className="actions">
                  {mission && <Button onPress={() => turn(note, 'mission')}>{t.mission}</Button>}
                  <Button onPress={() => turn(note, 'task')}>{t.task}</Button>
                  <Button onPress={() => turn(note, 'habit')}>{t.habit}</Button>
                </div>
              </Row>
            ))}
          </ul>
        )}
      </div>
    </AskSensitive>
  );
}
