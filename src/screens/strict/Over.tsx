import { useEffect, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { dayNumber, grownOf, isTrial, isWon, keptShare, openDayOf, prizesOf, recordOf, WIN_SHARE, wonTerms, type Commitment, type Instant, type LocalDate, type Stage, type Term } from '../../domain/index.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { morphSave } from '../../ui/motion.ts';
import { pictureOf } from '../../ui/picture.ts';
import { PrizeFigure, Prizes } from '../../ui/Prizes.tsx';
import { shareFile } from '../../ui/saveFile.ts';
import { useShell } from '../shared.ts';
import { drawPlate } from './plate.ts';
import type { Won } from './Prize.tsx';
import { Days } from './Record.tsx';
import { Numbers } from './shared.tsx';

const t = estricto.over;
export const overTitle = (pact: Commitment, stage: Stage, today: LocalDate) =>
  (stage === 'quit' ? t.quit(dayNumber(pact, openDayOf(pact, stage, today)), pact.days) : t.done(pact.days));

/** El final: los números y a dónde seguir. Nada se renueva solo. */
export function Over({ pact, stage, data, today, now, onWon, onAgain, onPlus }: {
  pact: Commitment; stage: Stage; data: AppData; today: LocalDate; now: Instant; onWon: (won: Won) => void; onAgain: () => void; onPlus: () => void;
}) {
  const { notify, run } = useShell();
  const record = recordOf(pact, stage, data.allItems, data.logs, today);
  const title = overTitle(pact, stage, today);
  const won = isWon(stage, record);
  const pet = data.usual === 'companion';
  const { look } = data;
  const fresh = won ? prizesOf(pact.days).filter((id) => !look.earned.includes(id)) : [];
  /** El tamaño que tenía sin contar este reto. */
  const was = grownOf(look.earned, wonTerms(data.pacts.filter((c) => c.id !== pact.id), data.allItems, data.logs, now, today));
  const prize = fresh.length > 0 && pet ? { days: pact.days, kept: record.kept, fresh, was, now: look.grown } : null;
  const [figure, setFigure] = useState<HTMLDivElement | null>(null);
  /** Lista de antemano: el iPhone solo deja compartir en respuesta directa al toque. */
  const [file, setFile] = useState<File | null>(null);
  const key = JSON.stringify([title, record]);
  useEffect(() => {
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen) return;
    let live = true;
    const [name, r] = JSON.parse(key) as [string, typeof record];
    const svg = figure?.querySelector('svg');
    void (svg ? pictureOf(svg, 600).catch(() => null) : Promise.resolve(null)).then((image) => {
    if (!live) return;
    drawPlate(pen, name, r, pact.days, image);
    pen.canvas.toBlob((blob) => { if (live && blob) setFile(new File([blob], `${APP_NAME.toLowerCase()}-${pact.starts_on}.png`, { type: 'image/png' })); }, 'image/png');
    });
    return () => { live = false; };
  }, [key, figure, pact.days, pact.starts_on]);
  const close = (then?: () => void) => run(async () => { await morphSave('look', () => repo.closePact(pact.id)); then?.(); if (prize) onWon(prize); });
  const trial = isTrial(pact) && !data.plus;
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
      {fresh.length > 0 && <section><Prizes days={pact.days as Term} look={{ ...look, grown: was }} pet={pet} title={t.won} rule={false} /></section>}
      {stage === 'done' && fresh.length === 0 && <p className="note">{won ? t.again7 : t.short(keptShare(record), WIN_SHARE)}</p>}
      {/* Fuera de la vista, para la imagen: a color sobre el negro. */}
      {won && pet && <div ref={setFigure} className="recap-stage" data-tone="light" aria-hidden="true"><PrizeFigure days={pact.days as Term} look={look} still size={300} /></div>}
      <Days pact={pact} stage={stage} data={data} today={today} />
    </main>
  );
}
