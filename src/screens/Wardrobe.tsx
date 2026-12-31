import { useEffect, useState } from 'react';
import type { AppData } from '../data/hooks.ts';
import { repo } from '../data/store.ts';
import { NAME_MAX, toggleWear, type CompanionState, type Piece } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { estricto } from '../i18n/estricto.ts';
import { Brote } from '../ui/Brote.tsx';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { Row } from '../ui/Row.tsx';
import { TintPicker } from '../ui/TintPicker.tsx';
import { useShell } from './shared.ts';

const t = es.companion;
const s = estricto.prizes;
/** Lo que falta se muestra de a poco: primero lo más cercano. */
const NEAR = 3;

/** Nivel de divulgación 1: se abre tocando a la mascota. Con «Solo texto» no aparece. */
export function Wardrobe({ data: { look, wardrobe }, figure, onStrict }: { data: AppData; figure: CompanionState; onStrict: () => void }) {
  const { run } = useShell();
  const [name, setName] = useState(look.name);
  const [cheer, setCheer] = useState(0);
  const [all, setAll] = useState(false);
  const owned = wardrobe.filter((p) => p.owned);
  const missing = wardrobe.filter((p) => !p.owned && !p.secret && p.of !== 'strict');
  const strict = wardrobe.filter((p) => !p.owned && p.of === 'strict');
  // «Nuevo» se ve mientras esté abierta; al abrirla, todo lo ganado queda recibido.
  const [fresh] = useState(() => new Set(owned.filter((p) => p.fresh).map((p) => p.id)));
  const toReceive = owned.some((p) => p.fresh);
  useEffect(() => {
    if (toReceive) run(() => repo.setCompanion({ earned: owned.map((p) => p.id) }));
  }, [toReceive, owned, run]);

  const mini = (p: Piece) => (
    <Brote stage={0} mood="calm" bloom={false} still size={50} look={{ tint: look.tint, wearing: { [p.slot]: p.id } }} />
  );
  const wear = (p: Piece) => {
    const wearing = toggleWear(look, p.id);
    if (wearing[p.slot]) setCheer(cheer + 1);
    run(() => repo.setCompanion({ wearing }));
  };

  return (
    <div className="form">
      <div className="wardrobe-stage"><Brote {...figure} look={look} cheer={cheer} size={128} /></div>

      <div className="field">
        <h3 className="field-name">{t.owned}</h3>
        {owned.length === 0 ? <p className="note">{t.none}</p> : (
          <div className="pieces" role="group" aria-label={t.owned}>
            {owned.map((p) => {
              const on = look.wearing[p.slot] === p.id;
              return (
                <button key={p.id} type="button" className="piece" aria-pressed={on} onClick={() => wear(p)}>
                  {mini(p)}
                  <strong>{t.pieces[p.id]}</strong>
                  <span className="note">{on ? t.on : fresh.has(p.id) ? t.fresh : t.off}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TintPicker label={t.tint} value={look.tint} onChange={(tint) => run(() => repo.setCompanion({ tint }))} />

      <Field label={t.name} value={name} placeholder={t.defaultName} maxLength={NAME_MAX} enterKeyHint="done"
        onChange={(value) => { setName(value); run(() => repo.setCompanion({ name: value.trim() })); }} />

      {missing.length > 0 && (
        <div className="field">
          <h3 className="field-name">{t.missing}</h3>
          <p className="note">{t.missingNote}</p>
          <ul className="group">
            {(all ? missing : missing.slice(0, NEAR)).map((p) => (
              <Row key={p.id} title={t.pieces[p.id]} note={t.goal(p.of, p.n, p.have)} figure={mini(p)} />
            ))}
          </ul>
        </div>
      )}
      {missing.length > NEAR && (
        <Button kind="text" onPress={() => setAll(!all)}>{all ? es.today.fold : t.more(missing.length - NEAR)}</Button>
      )}

      {strict.length > 0 && (
        <div className="field">
          <h3 className="field-name">{s.wardrobe}</h3>
          <ul className="pieces" aria-label={s.wardrobe}>
            {strict.map((p) => <li key={p.id} className="piece" data-locked>{mini(p)}<strong>{t.pieces[p.id]}</strong><span className="note">{s.goal(p.n)}</span></li>)}
          </ul>
          <Button wide onPress={onStrict}>{s.sign}</Button>
        </div>
      )}
    </div>
  );
}
