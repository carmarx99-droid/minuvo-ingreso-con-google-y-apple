import { useState } from 'react';
import { suggestMicro } from '../content/library.ts';
import { EVERY_DAY, type ItemPatch } from '../data/repo.ts';
import { repo } from '../data/store.ts';
import type { Energy, Item, System } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { Row } from '../ui/Row.tsx';
import { Segments } from '../ui/Segments.tsx';
import { AddToCalendar } from './AddToCalendar.tsx';
import { CapturePreview, captureTitle, useCapture, useSaveCapture, type CaptureRoutes, type Planned } from './Capture.tsx';
import { useShell } from './shared.ts';

const t = es.editor;
const WEEK = [1, 2, 3, 4, 5, 6, 0]; // empieza en lunes
const ENERGY = [['low', es.energy.low], ['medium', es.energy.medium], ['high', es.energy.high]] as const;
const KINDS = [['habit', t.habit], ['task', t.task]] as const;
const WITH_NOTE = [...KINDS, ['note', t.note]] as const;

export interface ItemEditorProps {
  item: Item | null;
  /** Vacío si el módulo está apagado. */
  systems: System[];
  /** Permite anotar algo para después. */
  notes: boolean;
  /** Permite elegir para cuándo es una tarea. */
  dates: boolean;
  /** Permite llevar una tarea con día a otro calendario. */
  connectors: boolean;
  /** Está marcada como innegociable. */
  anchored: boolean;
  /** Entiende lo que se escribe de corrido. */
  routes: CaptureRoutes;
  /** Llega de Pendientes, para revisar lo que se entendió. */
  start?: Planned | undefined;
  /** Cambiar los detalles de una fecha. */
  onDate: (draft: Extract<Planned, { kind: 'date' }>) => void;
  onClose: () => void;
}

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function ItemEditor({ item, systems, notes, dates, connectors, anchored, routes, start, onDate, onClose }: ItemEditorProps) {
  const { notify, run } = useShell();
  const [title, setTitle] = useState(item?.title ?? (start ? captureTitle(start) : ''));
  const [micro, setMicro] = useState<string | null>(item?.micro_action ?? null); // null: sigue la sugerencia
  const [kind, setKind] = useState<'habit' | 'task' | 'note'>(item?.kind ?? (start?.kind === 'task' ? 'task' : 'habit'));
  const [energy, setEnergy] = useState<Energy>(item?.energy_level ?? 'medium');
  const [days, setDays] = useState<number[]>(item ? (item.weekdays ?? []) : start?.kind === 'habit' ? start.weekdays : EVERY_DAY);
  const [due, setDue] = useState(item?.due_on ?? (start?.kind === 'task' ? start.on : null) ?? '');
  const [system, setSystem] = useState(item?.system_id ?? '');
  const [more, setMore] = useState(start !== undefined);
  const [anchor, setAnchor] = useState(anchored);
  const [tried, setTried] = useState(false);

  /** Prefirió llenar los detalles a mano. */
  const [byHand, setByHand] = useState(start !== undefined);
  const found = useCapture(title, routes);
  const capture = item === null && !byHand ? found : null;
  const keep = useSaveCapture(onClose);
  const fill = (c: Planned) => {
    if (c.kind === 'date') return onDate(c);
    setByHand(true);
    setTitle(captureTitle(c));
    setKind(c.kind);
    setMore(true);
    if (c.kind === 'habit') setDays(c.weekdays);
    else setDue(c.on ?? '');
  };

  const microText = micro ?? (title.trim() ? suggestMicro(title) : '');
  const note = kind === 'note';
  const invalid = !title.trim() || (!note && !microText.trim());
  const paused = item !== null && item.paused_at !== null;

  const save = () => {
    if (capture) return capture.kind === 'low' ? undefined : keep(capture);
    setTried(true);
    if (invalid) return;
    if (note)
      return run(async () => {
        await repo.addNote(title);
        onClose();
        notify(t.noted);
      });
    run(async () => {
      const input = { title: title.trim(), micro_action: microText.trim(), energy_level: energy, system_id: system || null };
      if (!item && kind === 'habit') await repo.addHabit({ ...input, weekdays: days });
      else if (!item) {
        const task = await repo.addTask({ ...input, due_on: due || null });
        if (anchor) await repo.setAnchor(task.id, true);
      } else {
        const same = JSON.stringify([...days].sort()) === JSON.stringify([...(item.weekdays ?? [])].sort());
        const patch: ItemPatch = item.kind === 'habit' && !same ? { ...input, weekdays: days } : item.kind === 'task' ? { ...input, due_on: due || null } : input;
        await repo.editItem(item.id, patch);
        if (item.kind === 'task' && anchor !== anchored) await repo.setAnchor(item.id, anchor);
      }
      onClose();
      notify(t.saved);
    });
  };

  return (
    <form className="form" data-steady={item === null || undefined} noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={note ? t.noteTitle : t.title} placeholder={note ? es.inbox.example : t.titleExample} value={title} onChange={setTitle} maxLength={200} enterKeyHint="done"
        {...(tried && !title.trim() ? { error: note ? t.noteMissing : t.titleMissing } : {})} />
      {capture ? <CapturePreview capture={capture} routes={routes} onEdit={fill} /> : <>
      {!note && (
        <Field label={t.micro} hint={t.microHint} value={microText} onChange={setMicro} maxLength={140} enterKeyHint="done"
          {...(tried && title.trim() && !microText.trim() ? { error: t.microMissing } : {})} />
      )}
      {!item && (
        <div className="field">
          <span className="field-name">{t.repeat}</span>
          <Segments label={t.repeat} options={notes ? WITH_NOTE : KINDS} value={kind} onChange={setKind} />
        </div>
      )}
      {!note && !more && <Button kind="text" onPress={() => setMore(true)}>{t.more}</Button>}
      {more && !note && (
        <>
          {kind === 'habit' && (
            <div className="field">
              <span className="field-name">{t.days}</span>
              <div className="days" role="group" aria-label={t.days}>
                {WEEK.map((d) => (
                  <button key={d} type="button" className="day" aria-pressed={days.includes(d)} aria-label={es.weekdays[d]}
                    onClick={() => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])}>
                    {es.weekdaysShort[d]}
                  </button>
                ))}
              </div>
              {days.length === 0 && <p className="note">{t.anyDay}</p>}
            </div>
          )}
          {kind === 'task' && dates && <Field label={t.due} hint={t.dueHint} type="date" value={due} onChange={setDue} />}
          {kind === 'task' && (
            <ul className="group" data-settings>
              <Row title={es.today.anchor.title} note={es.today.anchor.hint} check={{ checked: anchor, onChange: setAnchor }} />
            </ul>
          )}
          <div className="field">
            <span className="field-name">{t.energy}</span>
            <Segments label={t.energy} options={ENERGY} value={energy} onChange={setEnergy} />
          </div>
          {systems.length > 0 && (
            <div className="field">
              <label htmlFor="item-system">{t.system}</label>
              <select id="item-system" className="field-input" value={system} onChange={(e) => setSystem(e.target.value)}>
                <option value="">{t.noSystem}</option>
                {systems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
        </>
      )}
      <Button kind="primary" wide submit>{es.save}</Button>
      </>}
      {connectors && item?.kind === 'task' && due && title.trim() && <AddToCalendar event={{ uid: item.id, title, day: due, time: null, yearly: false }} />}
      {item && (
        <div className="actions">
          <Button kind="text" onPress={() => run(async () => {
            await repo.editItem(item.id, { paused: !paused });
            onClose();
            notify(paused ? t.resumed : t.paused, () => run(() => repo.editItem(item.id, { paused })));
          })}>
            {paused ? t.resume : t.pause}
          </Button>
          <Button kind="danger" onPress={() => run(async () => {
            await repo.removeItem(item.id);
            onClose();
            notify(t.removed, () => run(() => repo.restoreItem(item.id)));
          })}>
            {t.remove}
          </Button>
        </div>
      )}
    </form>
  );
}
