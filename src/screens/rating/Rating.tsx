import { useId, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import { rating } from '../../data/rating.ts';
import { mayAsk, REVIEW_MAX, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { Field } from '../../ui/Field.tsx';
import { StarIcon } from '../../ui/icons.tsx';
import { useShell } from '../shared.ts';

const t = es.rating;
const FIVE = [1, 2, 3, 4, 5];

/** Cinco estrellas. Por dentro son opciones del navegador: se eligen también con teclado y con lector de pantalla. */
function Stars({ value, label, onChange }: { value: number | null; label: string; onChange: (n: number) => void }) {
  const name = useId();
  return (
    <fieldset className="stars">
      <legend className="sr-only">{label}</legend>
      {FIVE.map((n) => (
        <label key={n} data-on={(value !== null && n <= value) || undefined}>
          <input type="radio" name={name} checked={value === n} onChange={() => onChange(n)} aria-label={t.stars(n)} />
          <StarIcon />
        </label>
      ))}
    </fieldset>
  );
}

/** Si hoy toca preguntar. */
export function useMayRate(since: LocalDate, activeDays: number, today: LocalDate): boolean {
  const mine = rating.use();
  return rating.on && mayAsk(mine, since, activeDays, today);
}

/** Una tarjeta al final de Hoy, después de una semana y con el día ya hecho. Nunca una ventana encima de lo que hace. */
export function RateCard({ today, onRate }: { today: LocalDate; onRate: (stars: number) => void }) {
  return (
    <section>
      <div className="card rate">
        <h2>{t.ask(APP_NAME)}</h2>
        <Stars value={null} label={t.ask(APP_NAME)} onChange={onRate} />
        <Button kind="text" onPress={() => rating.later(today)}>{t.later}</Button>
      </div>
    </section>
  );
}

/** Contenido de la hoja. `stars`: las que ya tocó en la tarjeta. */
export function RateForm({ stars: start, onRecap, onClose }: { stars: number | null; onRecap: (() => void) | null; onClose: () => void }) {
  const { notify } = useShell();
  const mine = rating.use();
  const [stars, setStars] = useState(start ?? mine.stars);
  const [review, setReview] = useState(mine.review);
  const [show, setShow] = useState(mine.show);
  const [state, setState] = useState<'edit' | 'busy' | 'failed' | 'missing' | 'done'>('edit');
  const attempt = async (work: () => Promise<void>, then: () => void) => {
    setState('busy');
    try {
      await work();
      then();
    } catch {
      setState('failed');
    }
  };
  if (state === 'done')
    return (
      <div className="form rate-done">
        <p role="status"><strong>{t.thanks}</strong></p>
        {onRecap && <Button kind="primary" wide onPress={onRecap}>{t.recap}</Button>}
        <Button wide onPress={onClose}>{es.close}</Button>
      </div>
    );
  return (
    <form className="form" noValidate onSubmit={(e) => {
      e.preventDefault();
      if (stars === null) setState('missing');
      else void attempt(() => rating.send({ stars, review, show }), () => setState('done'));
    }}>
      <Stars value={stars} label={t.ask(APP_NAME)} onChange={(n) => { setStars(n); setState('edit'); }} />
      {state === 'missing' && <p className="field-error" role="alert">{t.pick}</p>}
      <Field label={t.review} placeholder={t.example} value={review} onChange={setReview} maxLength={REVIEW_MAX} multiline rows={3} />
      {review.trim() !== '' && <Check checked={show} onChange={setShow}>{t.show}</Check>}
      <p className="note">{t.note}</p>
      {state === 'failed' && <p className="field-error" role="alert">{t.failed}</p>}
      <Button kind="primary" wide submit disabled={state === 'busy'}>{state === 'busy' ? t.sending : t.send}</Button>
      {mine.id !== null && <Button kind="text" disabled={state === 'busy'} onPress={() => void attempt(rating.drop, () => { notify(t.dropped); onClose(); })}>{t.drop}</Button>}
    </form>
  );
}
