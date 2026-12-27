import { useState } from 'react';
import type { AnyPath, AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { isSameEveryDay, mayStart, PATH_DAYS, pathView, sortPaths, stretches, type LocalDate, type PathStep, type Tint } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { CloseIcon, UpIcon } from '../../ui/icons.tsx';
import { Petals } from '../../ui/Petals.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { TintPicker } from '../../ui/TintPicker.tsx';
import { useRise } from '../../ui/useRise.ts';
import { useShell } from '../shared.ts';
import { PathToday } from './PathCard.tsx';
import { Trail } from './Trail.tsx';

const t = es.paths;

/** Un camino por dentro: el paso de hoy y todos los demás. */
export function PathPage({ path, data, today, onEdit, onFlower, onShow }: {
  path: AnyPath; data: AppData; today: LocalDate; onEdit: () => void; onFlower: () => void;
  /** Cambia el camino que se ve aquí mismo. */
  onShow: (path: AnyPath) => void;
}) {
  const { notify, run } = useShell();
  const [open, setOpen] = useState<string | null>(null);
  const view = pathView(path, data.pathSteps, today);
  const on = path.started_on !== null;
  const { id } = path;
  const free = mayStart(sortPaths(data.paths, data.pathSteps, today).active, id, data.locked);
  const party = useRise(view.finished ? 1 : 0);
  const setStarted = (started_on: LocalDate | null) => repo.savePath({ ...path, started_on });

  return (
    <main className="page">
      <section className="trail-box">
        {path.note && <p>{path.note}</p>}
        <Trail view={view} path={path} data={data} />
        {party > 0 && <Petals key={party} />}
        <p className="note">{on || view.count > 0 ? t.count(view.count, view.steps.length) : t.length(view.steps.length)}</p>
      </section>
      <section className="path-now">
        {!on && !free ? <p className="note">{t.busy}</p> : !on ? <Button kind="primary" wide onPress={() => run(() => setStarted(today))}>{t.start}</Button>
          : view.finished ? <><h2>{t.finishedTitle}</h2><p className="note">{t.finishedNote}</p><Button kind="primary" wide onPress={onFlower}>{es.garden.see}</Button></>
            : id && <PathToday path={{ ...path, id }} data={data} today={today} heading="h2" />}
      </section>
      {!isSameEveryDay(path.steps) && (
        <section>
          <h2 className="quiet-head">{t.steps}</h2>
          <ul className="group">
            {stretches(view.steps).map(({ from, steps: [s, ...same] }) => {
              if (!s) return null;
              const i = from - 1;
              if (same.length) return <Row key={s.id} title={s.title} note={t.span(from, from + same.length)} value={t.count([s, ...same].filter((x) => x.done !== null).length, same.length + 1)} />;
              const now = on && s.id === view.next?.id;
              return (
                <Row key={s.id} title={s.title}
                  {...(id && (s.done !== null || now) ? {
                    check: {
                      checked: s.done !== null,
                      onChange: (yes) => run(async () => {
                        await (yes ? repo.doStep(id, s.id, today) : repo.undoStep(id, s.id));
                        if (yes) notify(t.saved, () => run(() => repo.undoStep(id, s.id)));
                      }),
                    },
                  } : { icon: <span className="step-n">{i + 1}</span> })}
                  {...(s.action || s.why ? { expanded: open === s.id, onOpen: () => setOpen(open === s.id ? null : s.id) } : {})}>
                  {s.why && <p className="note">{s.why}</p>}
                  {s.action && <p>{s.action}</p>}
                </Row>
              );
            })}
          </ul>
        </section>
      )}
      <section>
        <div className="actions">
          <Button onPress={onEdit}>{t.edit}</Button>
          {id && view.count > 0 && free && (
            <Button onPress={() => run(async () => {
              if (view.finished) {
                // La flor ya plantada se queda: se siembra otro igual.
                const again = await repo.savePath({ name: path.name, note: path.note, color: path.color, steps: path.steps.map(({ title, action, why }) => ({ title, action, why })), started_on: today });
                onShow(again);
                notify(t.restarted, () => run(async () => { onShow(path); await repo.removePath(again); }));
                return;
              }
              const undo = await repo.restartPath(id);
              notify(t.restarted, () => run(undo));
            })}>{t.restart}</Button>
          )}
        </div>
        {on && !view.finished && (
          <Button kind="text" onPress={() => run(async () => {
            const { started_on } = path;
            await setStarted(null);
            notify(t.paused, () => run(() => setStarted(started_on)));
          })}>{t.later}</Button>
        )}
      </section>
    </main>
  );
}

type Draft = Omit<PathStep, 'id'> & { key: number; id?: string };
const DAYS = Array.from({ length: PATH_DAYS }, (_, i) => i + 1);
const KINDS = [['same', t.same], ['different', t.different]] as const;

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function PathEditor({ path, today, onClose }: { path: AnyPath | null; today: LocalDate; onClose: () => void }) {
  const { notify, run } = useShell();
  const [name, setName] = useState(path?.name ?? '');
  const [note, setNote] = useState(path?.note ?? '');
  const [color, setColor] = useState<Tint>(path?.color ?? 'green');
  // Un camino nuevo empieza por lo más corto de llenar.
  const [kind, setKind] = useState<'same' | 'different'>(!path || isSameEveryDay(path.steps) ? 'same' : 'different');
  const [steps, setSteps] = useState<Draft[]>(() => (path?.steps ?? []).map((s, key) => ({ ...s, key })));
  const [what, setWhat] = useState(path && isSameEveryDay(path.steps) ? path.steps[0]!.title : '');
  const [days, setDays] = useState(path?.steps.length ?? 7);
  const [open, setOpen] = useState<number | null>(null);
  const [tried, setTried] = useState(false);

  const list: Draft[] = steps.length ? steps : [{ title: '', action: '', why: '', key: 0 }];
  const set = (key: number, change: Partial<PathStep>) => setSteps(list.map((s) => (s.key === key ? { ...s, ...change } : s)));
  const written = list.filter((s) => s.title.trim());
  const ready = name.trim() && (kind === 'same' ? what.trim() : written.length > 0);

  const save = () => {
    setTried(true);
    if (!ready) return;
    // El `id` de cada paso se conserva, también al pasar de una forma a la otra.
    const next = kind === 'same'
      ? Array.from({ length: days }, (_, i) => ({ ...(steps[i]?.id ? { id: steps[i].id } : {}), title: what, action: '', why: '' }))
      : written.map(({ id, title, action, why }) => ({ ...(id ? { id } : {}), title, action, why }));
    run(async () => {
      await repo.savePath({
        name, note, color, steps: next, template: path?.template ?? null, id: path?.id ?? null, started_on: path ? path.started_on : today,
      });
      onClose();
      notify(t.savedPath);
    });
  };

  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={t.name} placeholder={t.nameExample} value={name} onChange={setName} maxLength={60} enterKeyHint="done"
        {...(tried && !name.trim() ? { error: t.nameMissing } : {})} />
      <Field label={t.note} placeholder={t.noteExample} value={note} onChange={setNote} maxLength={140} enterKeyHint="done" />
      <TintPicker label={t.color} value={color} onChange={setColor} />
      <Segments label={t.kind} options={KINDS} value={kind} onChange={setKind} />
      {kind === 'same' ? (
        <>
          <Field label={t.what} placeholder={t.whatExample} value={what} onChange={setWhat} maxLength={80} enterKeyHint="done"
            {...(tried && !what.trim() ? { error: t.whatMissing } : {})} />
          <div className="field">
            <label htmlFor="path-days">{t.days}</label>
            <select id="path-days" className="field-input" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {DAYS.map((d) => <option key={d} value={d}>{t.length(d)}</option>)}
            </select>
          </div>
        </>
      ) : (
        <>
          <ol className="step-list">
            {list.map((s, i) => (
              <li key={s.key} className="card step">
                <span className="step-tools">
                  {i > 0 && <Button kind="text" icon={<UpIcon />} label={t.up(i + 1)} onPress={() => setSteps(list.toSpliced(i - 1, 2, s, list[i - 1]!))} />}
                  {list.length > 1 && <Button kind="text" icon={<CloseIcon />} label={t.drop(i + 1)} onPress={() => setSteps(list.filter((x) => x.key !== s.key))} />}
                </span>
                <Field label={t.step(i + 1)} placeholder={t.stepExample} value={s.title} onChange={(title) => set(s.key, { title })} maxLength={80} enterKeyHint="done"
                  {...(tried && i === 0 && written.length === 0 ? { error: t.stepMissing } : {})} />
                {open === s.key ? (
                  <>
                    <Field label={t.action} value={s.action} onChange={(action) => set(s.key, { action })} maxLength={300} multiline />
                    <Field label={t.why} value={s.why} onChange={(why) => set(s.key, { why })} maxLength={300} multiline />
                  </>
                ) : <button type="button" className="btn step-more" data-kind="text" aria-label={t.details(i + 1)} onClick={() => setOpen(s.key)}>{t.detailsShort}</button>}
              </li>
            ))}
          </ol>
          {list.length < PATH_DAYS && (
            <Button kind="text" onPress={() => setSteps([...list, { title: '', action: '', why: '', key: Math.max(...list.map((s) => s.key)) + 1 }])}>{t.addDay}</Button>
          )}
        </>
      )}
      <Button kind="primary" wide submit>{path ? es.save : t.saveStart}</Button>
      {path && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const undo = await repo.removePath(path);
            onClose();
            notify(t.removed, () => run(undo));
          })}>{es.editor.remove}</Button>
        </div>
      )}
    </form>
  );
}
