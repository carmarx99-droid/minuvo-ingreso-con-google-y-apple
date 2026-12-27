import { useMemo, useState } from 'react';
import { IDENTITIES } from '../../content/identities.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { bloomOf, identitiesOf, IDENTITY_MAX, sameIdentity, tidyIdentity, votesSize, type Identity, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Row } from '../../ui/Row.tsx';
import { useShell } from '../shared.ts';

const t = es.identity;
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Los votos solo suman. La planta crece con ellos y no se marchita. */
export function Identities({ today, data, onOpen }: { today: LocalDate; data: AppData; onOpen: (identity: Identity | null) => void }) {
  const list = useMemo(() => identitiesOf(data, today), [data, today]);
  return (
    <section>
      <h2 className="quiet-head">{t.title}</h2>
      {list.length === 0 && <p className="note">{t.note}</p>}
      <ul className="group votes">
        {list.map((i) => (
          <Row key={i.name} figure={<Plant size={votesSize(i.votes)} bloom={bloomOf(i.name)} width={34} />} title={upper(i.name)}
            note={i.habits.length === 0 ? t.noHabits : t.recent(i.recent)} value={<b>{t.votes(i.votes)}</b>} onOpen={() => onOpen(i)} />
        ))}
        <Row title={list.length ? t.another : t.create} onOpen={() => onOpen(null)} />
      </ul>
    </section>
  );
}

/** Contenido de la hoja. App la monta de nuevo cada vez que se abre. */
export function IdentityEditor({ identity, data, onClose }: { identity: Identity | null; data: AppData; onClose: () => void }) {
  const { notify, run } = useShell();
  const habits = data.items.filter((i) => i.kind === 'habit');
  const [name, setName] = useState(identity?.name ?? '');
  const [chosen, setChosen] = useState<string[]>(() => (identity ? identity.habits.map((h) => h.id) : habits.length === 1 ? [habits[0]!.id] : []));
  const [tried, setTried] = useState(false);
  const old = identity?.name ?? null;

  if (habits.length === 0 && !identity) return <p>{t.first}</p>;
  const save = () => {
    setTried(true);
    if (!tidyIdentity(name) || chosen.length === 0) return;
    run(async () => {
      const undo = await repo.saveIdentity(old, name, chosen);
      onClose();
      notify(t.saved, () => run(undo));
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <Field label={t.field} placeholder={t.example} value={name} onChange={setName} maxLength={IDENTITY_MAX} enterKeyHint="done"
        {...(tried && !tidyIdentity(name) ? { error: t.missing } : {})} />
      {!identity && name === '' && (
        <div className="field">
          <span className="field-name">{t.ideas}</span>
          <ul className="group ideas">{IDENTITIES.map((idea) => <Row key={idea} title={upper(idea)} onOpen={() => setName(idea)} />)}</ul>
        </div>
      )}
      <div className="field">
        <span className="field-name">{t.habits}</span>
        <ul className="group ideas" data-settings>
          {habits.map((h) => (
            <Row key={h.id} title={h.title} {...(h.identity && !sameIdentity(h.identity, old) ? { note: t.now(h.identity) } : {})}
              check={{ checked: chosen.includes(h.id), onChange: (on) => setChosen(on ? [...chosen, h.id] : chosen.filter((x) => x !== h.id)) }} />
          ))}
        </ul>
        {tried && chosen.length === 0 && <p className="field-error" role="alert">{t.habitsMissing}</p>}
      </div>
      <Button kind="primary" wide submit>{es.save}</Button>
      {identity && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            const undo = await repo.saveIdentity(identity.name, '', []);
            onClose();
            notify(t.removed, () => run(undo));
          })}>{t.remove}</Button>
        </div>
      )}
    </form>
  );
}
