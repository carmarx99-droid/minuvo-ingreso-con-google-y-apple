import { useEffect, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { dayNumber, openDayOf, recordOf, TRIAL_DAYS, type Commitment, type LocalDate, type Stage } from '../../domain/index.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { morphSave } from '../../ui/motion.ts';
import { shareFile } from '../../ui/saveFile.ts';
import { useShell } from '../shared.ts';
import { drawPlate } from './plate.ts';
import { Days } from './Record.tsx';
import { Numbers } from './shared.tsx';

const t = estricto.over;
export const overTitle = (pact: Commitment, stage: Stage, today: LocalDate) =>
  (stage === 'quit' ? t.quit(dayNumber(pact, openDayOf(pact, stage, today)), pact.days) : t.done(pact.days));

/** El final: los números y a dónde seguir. Nada se renueva solo. */
export function Over({ pact, stage, data, today, onAgain, onPlus }: { pact: Commitment; stage: Stage; data: AppData; today: LocalDate; onAgain: () => void; onPlus: () => void }) {
  const { notify, run } = useShell();
  const record = recordOf(pact, stage, data.allItems, data.logs, today);
  const title = overTitle(pact, stage, today);
  /** Lista de antemano: el iPhone solo deja compartir en respuesta directa al toque. */
  const [file, setFile] = useState<File | null>(null);
  const key = JSON.stringify([title, record]);
  useEffect(() => {
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) return;
    let live = true;
    const [name, r] = JSON.parse(key) as [string, typeof record];
    drawPlate(pen, name, r, pact.days);
    pen.canvas.toBlob((blob) => { if (live && blob) setFile(new File([blob], `${APP_NAME.toLowerCase()}-${pact.starts_on}.png`, { type: 'image/png' })); }, 'image/png');
    return () => { live = false; };
  }, [key, pact.days, pact.starts_on]);
  const close = (then?: () => void) => run(async () => { await morphSave('look', () => repo.closePact(pact.id)); then?.(); });
  const trial = pact.days === TRIAL_DAYS && !data.plus;
  return (
    <main className="page strict-over">
      <section>
        <Numbers record={record} />
        <Button kind="primary" wide onPress={() => close()}>{t.back}</Button>
        <p className="note">{t.backNote}</p>
        <Button wide onPress={() => close(trial ? onPlus : onAgain)}>{trial ? estricto.sign.seePlus : t.again}</Button>
        {trial && <p className="note">{t.trial}</p>}
        <Button kind="text" disabled={!file} onPress={() => { if (file) run(async () => { if ((await shareFile(file)) === 'saved') notify(t.saved); }); }}>{t.share}</Button>
      </section>
      <Days pact={pact} stage={stage} data={data} today={today} />
    </main>
  );
}
