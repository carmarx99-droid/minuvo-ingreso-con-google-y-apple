import { useState } from 'react';
import { es } from '../../i18n/es.ts';

const t = es.review;
/** Repaso cuando aún no hay tarjetas: una de muestra que se voltea al tocarla. Cada dos toques trae otra. */
export function Sample() {
  const [taps, setTaps] = useState(0);
  const [front, back] = t.samples[Math.floor(taps / 2) % t.samples.length]!;
  const turned = taps % 2 === 1;
  return (
    <div className="sample">
      <h3>{t.ask}</h3>
      <button type="button" className="sample-card" data-turned={turned || undefined} onClick={() => setTaps(taps + 1)}>
        <span className="sample-face" key={taps} aria-live="polite">{turned ? back : front}</span>
        <span className="note">{t.flip}</span>
      </button>
      <p className="note">{t.empty}</p>
    </div>
  );
}
