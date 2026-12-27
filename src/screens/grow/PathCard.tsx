import { useState } from 'react';
import type { AnyPath, AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { pathView, type LocalDate, type PathView } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { ForwardIcon } from '../../ui/icons.tsx';
import { useShell } from '../shared.ts';

const t = es.paths;
/** Un ejemplo conserva su clave al guardarse. */
export const pathKey = (p: AnyPath) => p.template ?? p.id ?? p.name;

/** Una marca por paso. El texto junto a ella dice lo mismo. */
export const PathDots = ({ view, path: { color, started_on } }: { view: PathView; path: AnyPath }) => (
  <div className="dots" data-tint={color} data-many={view.steps.length > 14 || undefined} aria-hidden="true">
    {view.steps.map((s) => <i key={s.id} data-on={s.done !== null || undefined} data-now={(started_on !== null && s.id === view.next?.id && !view.doneToday) || undefined} />)}
  </div>
);

/** El paso que toca, o que ya se hizo hoy. `heading` es el nivel del título según dónde esté. */
export function PathToday({ path, data, today, heading: H }: { path: AnyPath & { id: string }; data: AppData; today: LocalDate; heading: 'h2' | 'h4' }) {
  const { notify, run } = useShell();
  const [more, setMore] = useState(false);
  const view = pathView(path, data.pathSteps, today);
  const { next } = view;
  if (!next) return null;
  if (view.doneToday && !more)
    return (
      <>
        <H>{t.done}</H>
        <p className="note">{t.tomorrow(next.title)}</p>
        <div className="actions"><Button onPress={() => setMore(true)}>{t.another}</Button></div>
      </>
    );
  return (
    <>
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
      <PathDots view={view} path={path} />
      <PathToday path={path} data={data} today={today} heading="h4" />
    </article>
  );
}
