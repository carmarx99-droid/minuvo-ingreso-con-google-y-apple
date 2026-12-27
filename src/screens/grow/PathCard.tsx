import { useState } from 'react';
import type { AnyPath, AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { pathView, reword, waited, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { ForwardIcon } from '../../ui/icons.tsx';
import { useShell } from '../shared.ts';
import { Trail } from './Trail.tsx';

const t = es.paths;
/** Un ejemplo conserva su clave al guardarse. */
export const pathKey = (p: AnyPath) => p.template ?? p.id ?? p.name;

/** El paso que toca, o que ya se hizo hoy. `heading` es el nivel del título según dónde esté. */
export function PathToday({ path, data, today, heading: H }: { path: AnyPath & { id: string }; data: AppData; today: LocalDate; heading: 'h2' | 'h4' }) {
  const { notify, run } = useShell();
  const [more, setMore] = useState(false);
  const [change, setChange] = useState<string | null>(null);
  const view = pathView(path, data.pathSteps, today);
  const { next } = view;
  if (!next) return null;
  const reworded = () => run(async () => {
    const done = new Set(view.steps.filter((s) => s.done !== null).map((s) => s.id));
    await repo.savePath({ ...path, steps: reword(path.steps, next.id, change ?? '', done) });
    setChange(null);
    notify(t.changed, () => run(async () => { await repo.savePath(path); }));
  });
  if (view.doneToday && !more)
    return (
      <>
        <H>{t.done}</H>
        {change === null ? (
          <>
            <p className="note">{t.tomorrow(next.title)}</p>
            <div className="actions">
              <Button onPress={() => setMore(true)}>{t.another}</Button>
              <Button kind="text" onPress={() => setChange(next.title)}>{t.changeNext}</Button>
            </div>
          </>
        ) : (
          <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); if (change.trim()) reworded(); }}>
            <Field label={t.nextStep} value={change} onChange={setChange} maxLength={80} enterKeyHint="done" />
            <Button wide submit>{es.save}</Button>
          </form>
        )}
      </>
    );
  return (
    <>
      {waited(path, view, today) && <p className="note">{t.missed}</p>}
      <H>{next.title}</H>
      {next.why && <p className="note">{next.why}</p>}
      {next.action && <p>{next.action}</p>}
      <Button kind="primary" wide onPress={() => run(async () => {
        await repo.doStep(path.id, next.id, today);
        setMore(false);
        notify(t.saved, () => run(() => repo.undoStep(path.id, next.id)));
      })}>{t.did}</Button>
    </>
  );
}

/** El camino en marcha, en la pestaña Crecer. */
export function PathCard({ path, data, today, onOpen }: { path: AnyPath & { id: string }; data: AppData; today: LocalDate; onOpen: () => void }) {
  const view = pathView(path, data.pathSteps, today);
  return (
    <article className="card path-card">
      <h3>
        <button type="button" className="path-open" onClick={onOpen}>
          <span>
            <span className="path-name">{path.name}</span>
            <span className="note">{view.next && !view.doneToday ? t.day(view.next.day, view.steps.length) : t.count(view.count, view.steps.length)}</span>
          </span>
          <ForwardIcon />
        </button>
      </h3>
      <Trail view={view} path={path} data={data} week />
      <PathToday path={path} data={data} today={today} heading="h4" />
    </article>
  );
}
