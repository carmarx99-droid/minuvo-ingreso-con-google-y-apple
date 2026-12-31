import { GROWN, prizesOf, SLOTS, TERMS, WIN_SHARE, ACCESSORIES, type AccessoryId, type CompanionLook, type Grown, type Term } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { estricto } from '../i18n/estricto.ts';
import { Brote } from './Brote.tsx';

const t = estricto.prizes;
const of = (id: AccessoryId) => ACCESSORIES.find((a) => a.id === id)!;
/** Todo lo de un reto, puesto a la vez. */
export const dressed = (ids: readonly AccessoryId[]): CompanionLook['wearing'] =>
  Object.fromEntries(SLOTS.flatMap((slot) => { const id = ids.find((x) => of(x).slot === slot); return id ? [[slot, id]] : []; }));
export const isThing = (id: AccessoryId): boolean => of(id).slot === 'side';
type Own = Pick<CompanionLook, 'name' | 'tint' | 'earned'> & { grown?: Grown };

/** Brote con el tamaño y los premios de ese reto, tal como queda al terminarlo. Quien ya creció más no se ve más chico. */
export function PrizeFigure({ days, look, size = 104, still }: { days: Term; look: Own; size?: number; still?: boolean }) {
  const grown = Math.max(GROWN[days], look.grown ?? 0) as Grown;
  return <Brote stage={3} mood="happy" bloom={false} {...(still ? { still } : {})} size={size} look={{ tint: look.tint, wearing: dressed(prizesOf(days)), grown }} />;
}

/** Los plazos por lo que dejan: cada uno con su tamaño de Brote. */
export function TermPicker({ value, onChange, label, look, pet }: { value: Term; onChange: (days: Term) => void; label: string; look: Own; pet: boolean }) {
  return (
    <div className="strict-terms" role="group" aria-label={label}>
      {TERMS.map((n) => (
        <button key={n} type="button" className="strict-term" aria-pressed={n === value} onClick={() => onChange(n)}>
          {pet && <PrizeFigure days={n} look={{ ...look, grown: 0 }} still size={38} />}
          <strong>{estricto.sign.term(n)}</strong>
        </button>
      ))}
    </div>
  );
}

/** Lo que espera al terminar: el dibujo, sus premios por nombre y cómo se ganan. `pet` falso: solo texto. */
export function Prizes({ days, look, pet = true, title = t.title, rule = true }: { days: Term; look: Own; pet?: boolean; title?: string; rule?: boolean }) {
  const name = look.name || es.companion.defaultName;
  const grow = GROWN[days] as keyof typeof t.grows;
  return (
    <div className="prizes" role="status" aria-label={title}>
      <h3 className="field-name">{title}</h3>
      {/* La clave cambia con el reto: el dibujo entra de nuevo, con rebote. */}
      <div key={days} className="prizes-in">
        {pet && <div className="prizes-figure"><PrizeFigure days={days} look={look} /></div>}
        <ul className="prizes-list">
          {prizesOf(days).map((id) => <li key={id}><strong>{es.companion.pieces[id]}</strong><span className="note">{look.earned.includes(id) ? t.have : isThing(id) ? t.thing : t.wear}</span></li>)}
          {grow > (look.grown ?? 0) && <li><strong>{t.grows[grow][0](name)}</strong><span className="note">{t.grows[grow][1]}</span></li>}
        </ul>
      </div>
      {rule && <p className="note">{t.rule(WIN_SHARE)}</p>}
    </div>
  );
}
