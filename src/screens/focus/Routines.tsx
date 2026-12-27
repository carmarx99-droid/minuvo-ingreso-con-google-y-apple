import { useState } from 'react';
import type { AnyRoutine, AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import type { LocalDate, RoutineStep } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { session } from '../../session/engine.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { CloseIcon, UpIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = es.routines;
const STEP_MINUTES = [1, 2, 3, 5, 10, 15, 20, 25, 30, 45, 60, 90];
const MAX_STEPS = 12;
/** Un ejemplo conserva su clave al guardarse: si estaba abierto, sigue abierto. */
const keyOf = (r: AnyRoutine) => r.template ?? r.id ?? r.name;

export interface RoutinesProps {
  today: LocalDate;
  data: AppData;
  onEdit: (routine: AnyRoutine | null) => void;
  onStart: () => void;
}
export function Routines({ today, data, onEdit, onStart }: RoutinesProps) {
  const [open, setOpen] = useState<string | null>(null);
  const done = new Set(data.sessions.filter((s) => s.kind === 'routine' && s.local_date === today).map((s) => s.title));
  const start = (routine: AnyRoutine) => {
    session.begin({ kind: 'routine', title: routine.name, steps: routine.steps.map((s) => ({ title: s.title, seconds: s.minutes * 60, item_id: s.item_id })) });
    onStart();
  };
  return (
    <main className="page">
      <section>
        <p className="note">{t.note}</p>
        {data.routines.length > 0 && (
          <ul className="group">
            {data.routines.map((routine) => {
              const key = keyOf(routine);
              return (
                <Row key={key} title={routine.name} note={t.steps(routine.steps.length, routine.steps.reduce((n, s) => n + s.minutes, 0))}
                  {...(done.has(routine.name) ? { value: t.doneToday } : {})} expanded={open === key} onOpen={() => setOpen(open === key ? null : key)}>
                  <ol className="routine-steps">
                    {routine.steps.map((s, i) => <li key={i}><span>{s.title}</span><span className="note">{es.focus.time(s.minutes)}</span></li>)}
                  </ol>
                  <div className="actions">
                    <Button kind="primary" onPress={() => start(routine)}>{t.start}</Button>
                    <Button onPress={() => onEdit(routine)}>{t.edit}</Button>
                  </div>
                </Row>
              );
            })}
          </ul>
        )}
        <Button kind="text" onPress={() => onEdit(null)}>{t.create}</Button>
      </section>
    </main>
  );
}

const BLANK: RoutineStep = { title: '', minutes: 5, item_id: null };

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function RoutineEditor({ routine, habits, onClose }: { routine: AnyRoutine | null; habits: AppData['items']; onClose: () => void }) {
  const { notify, run } = useShell();
  const [name, setName] = useState(routine?.name ?? '');
  // La clave acompaña a cada paso al moverlo: si no, el teclado y el foco saltarían a otro.
  const [steps, setSteps] = useState(() => (routine?.steps ?? [BLANK]).map((s, key) => ({ ...s, key })));
  const [tried, setTried] = useState(false);
  const written = steps.filter((s) => s.title.trim());
  const set = (key: number, change: Partial<RoutineStep>) => setSteps(steps.map((s) => (s.key === key ? { ...s, ...change } : s)));
  const up = (i: number) => setSteps(steps.toSpliced(i - 1, 2, steps[i]!, steps[i - 1]!));

  const save = () => {
    setTried(true);
    if (!name.trim() || written.length === 0) return;
    run(async () => {
      await repo.saveRoutine({
        name, steps: written.map(({ title, minutes, item_id }) => ({ title, minutes, item_id })), template: routine?.template ?? null, ...(routine?.id ? { id: routine.id } : {}),
      });
      onClose();
      notify(t.saved);
    });
  };

  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={t.name} placeholder={t.nameExample} value={name} onChange={setName} maxLength={60} enterKeyHint="done"
        {...(tried && !name.trim() ? { error: t.nameMissing } : {})} />
      <ol className="step-list">
        {steps.map((s, i) => (
          <li key={s.key} className="card step">
            <span className="step-tools">
              {i > 0 && <Button kind="text" icon={<UpIcon />} label={t.up(i + 1)} onPress={() => up(i)} />}
              {steps.length > 1 && <Button kind="text" icon={<CloseIcon />} label={t.drop(i + 1)} onPress={() => setSteps(steps.filter((x) => x.key !== s.key))} />}
            </span>
            <Field label={t.step(i + 1)} placeholder={t.stepExample} value={s.title} onChange={(title) => set(s.key, { title })} maxLength={80} enterKeyHint="done"
              {...(tried && i === 0 && written.length === 0 ? { error: t.stepMissing } : {})} />
            <div className="step-options">
              <select className="field-input" aria-label={t.minutes(i + 1)} value={s.minutes} onChange={(e) => set(s.key, { minutes: Number(e.target.value) })}>
                {[...new Set([...STEP_MINUTES, s.minutes])].sort((a, b) => a - b).map((m) => <option key={m} value={m}>{es.focus.time(m)}</option>)}
              </select>
              {habits.length > 0 && (
                <select className="field-input" aria-label={t.habit(i + 1)} value={habits.some((h) => h.id === s.item_id) ? s.item_id! : ''}
                  onChange={(e) => set(s.key, { item_id: e.target.value || null })}>
                  <option value="">{t.noHabit}</option>
                  {habits.map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
                </select>
              )}
            </div>
          </li>
        ))}
      </ol>
      {steps.length < MAX_STEPS && (
        <Button kind="text" onPress={() => setSteps([...steps, { ...BLANK, key: Math.max(...steps.map((s) => s.key)) + 1 }])}>{t.add}</Button>
      )}
      <Button kind="primary" wide submit>{es.save}</Button>
      {routine && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const undo = await repo.removeRoutine(routine);
            onClose();
            notify(t.removed, () => run(undo));
          })}>{es.editor.remove}</Button>
        </div>
      )}
    </form>
  );
}
