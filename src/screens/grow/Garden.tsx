import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState } from 'react';
import type { AnyPath } from '../../data/hooks.ts';
import { db, repo } from '../../data/store.ts';
import { flowerFor, MEMORY_MAX, type Flower } from '../../domain/index.ts';
import { es, fullDate } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { shrinkPhoto } from '../../ui/photo.ts';
import { Plant } from '../../ui/Plant.tsx';
import { useShell } from '../shared.ts';
import { bloomOf, plantFor } from './Trail.tsx';

const t = es.garden;
export type Bloom = Flower<AnyPath>;

const Figure = ({ flower: { path, days }, width }: { flower: Bloom; width: number }) =>
  <Plant size={plantFor(days)} flower={flowerFor(days)} bloom={bloomOf(path.color)} width={width} />;

/** Cada meta cumplida, plantada con su nombre. Tocar una abre su recuerdo. */
export function Garden({ flowers, onOpen }: { flowers: Bloom[]; onOpen: (flower: Bloom) => void }) {
  return (
    <section>
      <div className="head-line">
        <h2 className="quiet-head">{t.title}</h2>
        {flowers.length > 0 && <span className="note">{t.count(flowers.length)}</span>}
      </div>
      {flowers.length > 0 && (
        <ul className="garden">
          {flowers.map((f) => (
            <li key={f.path.id}>
              <button type="button" className="garden-flower" onClick={() => onOpen(f)}>
                <Figure flower={f} width={56} />
                <strong>{f.path.name}</strong>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="note">{flowers.length ? t.hint : t.empty}</p>
    </section>
  );
}

/** Contenido de la hoja: la foto, el día y la nota de una meta cumplida. */
export function Memory({ flower, onPath }: { flower: Bloom; onPath: () => void }) {
  const { notify, run } = useShell();
  const { path, on, days } = flower;
  const saved = path.memory ?? '';
  const photo = useLiveQuery(async () => (await db.photos.get(path.id))?.image ?? null, [path.id]);
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<{ name: string; memory: string } | null>(null);

  const load = async (file: File) => {
    setFailed(false);
    setBusy(true);
    try {
      await repo.setPhoto(path.id, await shrinkPhoto(file));
      notify(t.photoSaved);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form memory">
      {photo ? <img className="memory-photo" src={photo} alt={t.photoOf(path.name)} /> : <div className="memory-flower"><Figure flower={flower} width={104} /></div>}
      <p className="memory-day">{photo && <Figure flower={flower} width={30} />}<span><strong>{t.on(fullDate(on))}</strong><span className="note">{t.steps(days)}</span></span></p>
      {draft ? (
        <form className="form" noValidate onSubmit={(e) => {
          e.preventDefault();
          if (draft.name.trim()) run(async () => { await repo.rememberPath(path.id, draft); setDraft(null); notify(t.saved); });
        }}>
          <Field label={t.name} value={draft.name} maxLength={60} enterKeyHint="done" onChange={(name) => setDraft({ ...draft, name })}
            {...(draft.name.trim() ? {} : { error: es.paths.nameMissing })} />
          <Field label={t.note} placeholder={t.noteExample} value={draft.memory} maxLength={MEMORY_MAX} multiline rows={4} onChange={(memory) => setDraft({ ...draft, memory })} />
          <Button kind="primary" wide submit>{es.save}</Button>
        </form>
      ) : saved && <p className="memory-note">{saved}</p>}
      {!draft && (
        <>
          <Button wide {...(photo ? {} : { kind: 'primary' as const })} disabled={busy || photo === undefined} onPress={() => picker.current?.click()}>{busy ? t.loading : photo ? t.change : t.add}</Button>
          <Button wide onPress={() => setDraft({ name: path.name, memory: saved })}>{saved ? t.edit : t.write}</Button>
        </>
      )}
      {failed && <p className="field-error" role="alert">{t.failed}</p>}
      {!draft && <p className="note">{t.private}</p>}
      {!draft && (
        <div className="actions">
          <Button kind="text" onPress={onPath}>{t.path}</Button>
          {photo && <Button kind="text" onPress={() => run(async () => {
            await repo.setPhoto(path.id, null);
            notify(t.photoGone, () => run(() => repo.setPhoto(path.id, photo)));
          })}>{t.remove}</Button>}
        </div>
      )}
      <input ref={picker} type="file" accept="image/*" hidden aria-label={t.add} onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void load(file);
      }} />
    </div>
  );
}
