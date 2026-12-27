import { useState } from 'react';
import { v4 } from 'uuid';
import { GOAL_IDEAS } from '../../content/goals.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { bloomOf, goalSize, GOAL_STEPS, goalView, sortGoals, tidyNumber, type Goal, type GoalStep, type GoalView, type LocalDate } from '../../domain/index.ts';
import { amountText, es, plainDate } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { ForwardIcon } from '../../ui/icons.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';

const t = es.goals;

const progressText = (goal: Goal, v: GoalView) =>
  goal.target !== null && v.value !== null ? t.progress(amountText(v.value), amountText(goal.target), goal.unit)
    : goal.steps.length ? t.steps(v.stepsDone, goal.steps.length) : t.noMeasure;
const dueText = (goal: Goal, v: GoalView, today: LocalDate) =>
  v.daysLeft === null || goal.achieved_on !== null ? null : v.daysLeft === 0 ? t.dueToday : v.daysLeft > 0 ? t.dueIn(v.daysLeft) : t.duePast(plainDate(goal.due_on!, today));

/** Decorativa: el avance va siempre en texto al lado. */
const Bar = ({ ratio }: { ratio: number | null }) => <span className="goal-bar" aria-hidden="true"><i style={{ width: `${(ratio ?? 0) * 100}%` }} /></span>;

/** Módulo «Metas». */
export function Goals({ today, data, onOpen, onNew }: { today: LocalDate; data: AppData; onOpen: (goal: Goal) => void; onNew: () => void }) {
  const { open, achieved } = sortGoals(data.goals);
  return (
    <main className="page">
      {data.goals.length === 0 && <p>{t.intro}</p>}
      {open.length > 0 && (
        <section>
          {open.map((goal) => {
            const v = goalView(goal, data.logs, today);
            const extra = v.ready ? t.ready : (dueText(goal, v, today) ?? (v.next && goal.target === null ? t.next(v.next.title) : null));
            return (
              <button key={goal.id} type="button" className="card goal" onClick={() => onOpen(goal)}>
                <Plant size={goalSize(v.ratio)} bloom={bloomOf(goal.id)} width={46} />
                <span className="goal-text">
                  <b>{goal.name}</b>
                  <span>{progressText(goal, v)}</span>
                  <Bar ratio={v.ratio} />
                  {extra && <span className="note">{extra}</span>}
                </span>
                <ForwardIcon />
              </button>
            );
          })}
        </section>
      )}
      <Button kind={open.length ? 'plain' : 'primary'} onPress={onNew}>{t.create}</Button>
      {achieved.length > 0 && (
        <section>
          <h2 className="quiet-head">{t.achieved}</h2>
          <ul className="group">
            {achieved.map((goal) => <Row key={goal.id} title={goal.name} note={t.achievedOn(plainDate(goal.achieved_on!, today))} onOpen={() => onOpen(goal)} />)}
          </ul>
        </section>
      )}
    </main>
  );
}

/** Una meta por dentro: cuánto lleva, cómo sumar y sus pasos. */
export function GoalPage({ goal, data, today, onEdit }: { goal: Goal; data: AppData; today: LocalDate; onEdit: () => void }) {
  const { notify, run } = useShell();
  const v = goalView(goal, data.logs, today);
  const due = dueText(goal, v, today);
  const open = goal.achieved_on === null;
  const habit = goal.habit_id === null ? null : (data.items.find((i) => i.id === goal.habit_id)?.title ?? '');
  const achieve = (day: LocalDate | null) => run(async () => {
    const undo = await repo.changeGoal(goal.id, () => ({ achieved_on: day }));
    if (day) notify(t.achievedNow, () => run(undo));
  });

  return (
    <main className="page">
      <section className="goal-top">
        <Plant size={goalSize(v.ratio)} bloom={bloomOf(goal.id)} width={76} />
        <h2>{progressText(goal, v)}</h2>
        <Bar ratio={v.ratio} />
        {!open ? <p>{t.achievedOn(plainDate(goal.achieved_on!, today))}</p> : (due || v.perWeek !== null) && (
          <p className="note">{[due, v.perWeek !== null && t.pace(amountText(v.perWeek))].filter(Boolean).join('. ')}</p>
        )}
        {goal.why && <p className="goal-why">{goal.why}</p>}
      </section>
      {v.ready && (
        <section>
          <div className="card">
            <h2>{t.ready}</h2>
            <p>{t.readyNote}</p>
            <Button kind="primary" wide onPress={() => achieve(today)}>{t.achieve}</Button>
          </div>
        </section>
      )}
      {open && goal.target !== null && <Amount goal={goal} quiet={v.ready} habit={habit} />}
      <Steps goal={goal} today={today} open={open} />
      <section>
        <div className="actions">
          <Button onPress={onEdit}>{es.editor.editTitle}</Button>
          {!open && <Button onPress={() => achieve(null)}>{t.reopen}</Button>}
        </div>
        {open && !v.ready && <Button kind="text" onPress={() => achieve(today)}>{t.early}</Button>}
      </section>
    </main>
  );
}

function Amount({ goal, quiet, habit }: { goal: Goal; quiet: boolean; habit: string | null }) {
  const { notify, run } = useShell();
  const [text, setText] = useState('1');
  const n = tidyNumber(Number(text));
  const valid = Number.isFinite(n) && n > 0;
  const add = (sign: 1 | -1) => {
    if (!valid) return;
    run(async () => {
      const undo = await repo.changeGoal(goal.id, (g) => ({ amount: tidyNumber(g.amount + sign * n) }));
      notify((sign > 0 ? t.added : t.taken)(amountText(n), goal.unit), () => run(undo));
    });
  };
  return (
    <section>
      <form className="goal-add" noValidate onSubmit={(e) => { e.preventDefault(); add(1); }}>
        <Field label={t.amount} type="number" value={text} onChange={setText} enterKeyHint="done" />
        <Button disabled={!valid} onPress={() => add(-1)}>{t.minus}</Button>
        <Button kind={quiet ? 'plain' : 'primary'} submit disabled={!valid}>{t.plus}</Button>
      </form>
      {habit !== null && <p className="note">{habit ? t.habitAdds(habit) : t.habitGone}</p>}
    </section>
  );
}

function Steps({ goal, today, open }: { goal: Goal; today: LocalDate; open: boolean }) {
  const { notify, run } = useShell();
  const [text, setText] = useState('');
  const [shown, setShown] = useState<string | null>(null);
  const [name, setName] = useState('');
  const change = (steps: (old: GoalStep[]) => GoalStep[], text?: string) => run(async () => {
    const undo = await repo.changeGoal(goal.id, (g) => ({ steps: steps(g.steps) }));
    if (text) notify(text, () => run(undo));
  });
  const add = () => {
    const title = text.trim();
    if (!title) return;
    change((old) => [...old, { id: v4(), title, done_on: null }]);
    setText('');
  };
  if (!open && goal.steps.length === 0) return null;
  return (
    <section>
      <h2 className="quiet-head">{t.stepsTitle}</h2>
      {goal.steps.length > 0 && (
        <ul className="group">
          {goal.steps.map((s) => (
            <Row key={s.id} title={s.title}
              check={{ checked: s.done_on !== null, onChange: (yes) => change((old) => old.map((x) => (x.id === s.id ? { ...x, done_on: yes ? today : null } : x)), yes ? t.stepDone : undefined) }}
              expanded={shown === s.id} onOpen={() => { setShown(shown === s.id ? null : s.id); setName(s.title); }}>
              <form className="step-edit" noValidate onSubmit={(e) => {
                e.preventDefault();
                const title = name.trim();
                if (title) change((old) => old.map((x) => (x.id === s.id ? { ...x, title } : x)));
                setShown(null);
              }}>
                <Field label={t.stepName} value={name} onChange={setName} maxLength={120} enterKeyHint="done" />
                <div className="actions">
                  <Button submit>{es.save}</Button>
                  <Button kind="danger" onPress={() => { setShown(null); change((old) => old.filter((x) => x.id !== s.id), t.stepDropped); }}>{es.editor.remove}</Button>
                </div>
              </form>
            </Row>
          ))}
        </ul>
      )}
      {open && goal.steps.length < GOAL_STEPS && (
        <form className="step-add" noValidate onSubmit={(e) => { e.preventDefault(); add(); }}>
          <Field label={t.stepField} placeholder={t.stepExample} value={text} onChange={setText} maxLength={120} enterKeyHint="done" />
          <Button submit disabled={!text.trim()}>{t.stepAdd}</Button>
        </form>
      )}
    </section>
  );
}

const MEASURES = [['number', t.byNumber], ['steps', t.bySteps]] as const;
const FROM = [['now', t.fromNow], ['always', t.fromAlways]] as const;

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function GoalEditor({ goal, data, today, onSaved, onRemoved, onClose }: {
  goal: Goal | null; data: AppData; today: LocalDate; onSaved: (goal: Goal) => void; onRemoved: () => void; onClose: () => void;
}) {
  const { notify, run } = useShell();
  const habits = data.items.filter((i) => i.kind === 'habit');
  const [name, setName] = useState(goal?.name ?? '');
  const [why, setWhy] = useState(goal?.why ?? '');
  const [measure, setMeasure] = useState<'number' | 'steps'>(goal && goal.target === null ? 'steps' : 'number');
  const [target, setTarget] = useState(goal?.target ? String(goal.target) : '');
  const [unit, setUnit] = useState(goal?.unit ?? '');
  const [habit, setHabit] = useState(goal?.habit_id ?? '');
  const [from, setFrom] = useState<'now' | 'always'>(goal?.habit_id && goal.counts_from === null ? 'always' : 'now');
  const [due, setDue] = useState(goal?.due_on ?? '');
  const [tried, setTried] = useState(false);
  const number = tidyNumber(Number(target));
  const byNumber = measure === 'number';
  const badNumber = byNumber && !(Number.isFinite(number) && number > 0);

  const save = () => {
    setTried(true);
    if (!name.trim() || badNumber) return;
    const linked = byNumber && habit !== '';
    // Al cambiar solo otra cosa, el hábito sigue contando desde el mismo día.
    const since = from === 'always' ? null : goal?.habit_id === habit && goal.counts_from !== null ? goal.counts_from : today;
    run(async () => {
      const saved = await repo.saveGoal({
        name, why, target: byNumber ? number : null, unit: byNumber ? unit : '', habit_id: linked ? habit : null, counts_from: linked ? since : null, due_on: due || null,
        ...(goal ? { id: goal.id } : {}),
      });
      onClose();
      notify(t.saved);
      if (!goal) onSaved(saved);
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={t.name} placeholder={t.nameExample} value={name} onChange={setName} maxLength={80} enterKeyHint="done"
        {...(tried && !name.trim() ? { error: t.nameMissing } : {})} />
      {!goal && name === '' && (
        <div className="field">
          <span className="field-name">{t.ideas}</span>
          <ul className="group ideas">
            {GOAL_IDEAS.map((idea) => (
              <Row key={idea.name} title={idea.name} onOpen={() => {
                setName(idea.name);
                setMeasure(idea.target === null ? 'steps' : 'number');
                setTarget(idea.target === null ? '' : String(idea.target));
                setUnit(idea.unit);
              }} />
            ))}
          </ul>
        </div>
      )}
      <Field label={t.why} placeholder={t.whyExample} value={why} onChange={setWhy} maxLength={200} enterKeyHint="done" />
      <div className="field">
        <span className="field-name">{t.measure}</span>
        <Segments label={t.measure} options={MEASURES} value={measure} onChange={setMeasure} />
      </div>
      {byNumber && (
        <>
          <div className="two">
            <Field label={t.target} type="number" value={target} onChange={setTarget} enterKeyHint="done" {...(tried && badNumber ? { error: t.targetMissing } : {})} />
            <Field label={t.unit} placeholder={t.unitExample} value={unit} onChange={setUnit} maxLength={20} enterKeyHint="done" />
          </div>
          {habits.length > 0 && (
            <div className="field">
              <label htmlFor="goal-habit">{t.habit}</label>
              <select id="goal-habit" className="field-input" value={habit} onChange={(e) => setHabit(e.target.value)}>
                <option value="">{t.noHabit}</option>
                {habits.map((h) => <option key={h.id} value={h.id}>{h.title}</option>)}
              </select>
            </div>
          )}
          {habit !== '' && (
            <div className="field">
              <span className="field-name">{t.from}</span>
              <Segments label={t.from} options={FROM} value={from} onChange={setFrom} />
            </div>
          )}
        </>
      )}
      <Field label={t.due} type="date" value={due} onChange={setDue} />
      <Button kind="primary" wide submit>{es.save}</Button>
      {goal && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const undo = await repo.removeGoal(goal.id);
            onClose();
            onRemoved();
            notify(t.removed, () => run(undo));
          })}>{es.editor.remove}</Button>
        </div>
      )}
    </form>
  );
}
