import { useEffect, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { DEFAULT_LOOK, type AccessoryId, type Grown } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { calm } from '../../ui/motion.ts';
import { pictureOf } from '../../ui/picture.ts';
import { dressed, isThing } from '../../ui/Prizes.tsx';
import { shareFile } from '../../ui/saveFile.ts';
import { Petals } from '../../ui/Petals.tsx';
import { draw } from '../recap/draw.ts';
import { useShell } from '../shared.ts';

const t = estricto.prizes;
/** Lo que se celebra: el reto, lo nuevo, y qué tan grande era Brote antes. */
export interface Won { days: number; kept: number; fresh: AccessoryId[]; was: Grown; now: Grown }
/** Lo que espera la hoja en subir antes de que crezca. */
const WAIT = 650;
/** En la imagen también se nota cuánto creció. */
const TALL = [360, 420, 520, 660] as const;

/**
 * Se abre una vez, al volver de un reto ganado: Brote crece ahí mismo y llegan sus premios.
 * Desde aquí se ponen y se comparten. Cerrarla no pierde nada: todo queda en el guardarropa.
 */
export function Prize({ won, data: { look }, onClose }: { won: Won; data: AppData; onClose: () => void }) {
  const { notify, run } = useShell();
  const [grown, setGrown] = useState<Grown>(() => (calm() ? won.now : won.was));
  const [ready, setReady] = useState(() => calm());
  const [file, setFile] = useState<File | null>(null);
  const all = dressed(won.fresh);
  const worn = won.fresh.length > 0 && Object.entries(all).every(([slot, id]) => look.wearing[slot as keyof typeof all] === id);
  const name = look.name || es.companion.defaultName;
  const grew = won.now > won.was;

  useEffect(() => {
    const timer = setTimeout(() => { feel('complete'); setGrown(won.now); setReady(true); }, calm() ? 0 : WAIT);
    return () => clearTimeout(timer);
  }, [won.now]);
  // Recibido desde ya: no vuelve a anunciarse en Hoy.
  useEffect(() => { run(() => repo.setCompanion({ earned: won.fresh })); }, [won, run]);

  // La imagen se prepara antes: el iPhone solo deja compartir en respuesta directa al toque.
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const pen = document.createElement('canvas').getContext('2d');
    const svg = stage?.querySelector('svg');
    if (!pen || !svg) return;
    let live = true;
    void (async () => {
      const image = await pictureOf(svg, 900).catch(() => null);
      if (!live) return;
      pen.canvas.width = 1080;
      pen.canvas.height = 1920;
      draw(pen, { id: 'sum', tone: 4, kicker: t.shareKicker, big: t.shareBig(won.days), lines: [grew ? t.shareLine : t.shareLineSmall], tall: TALL[won.now], stats: [[String(won.kept), t.shareKept], [String(won.days), t.shareDays]] }, image ? [image] : [], 1);
      pen.canvas.toBlob((blob) => { if (live && blob) setFile(new File([blob], `${APP_NAME.toLowerCase()}-reto-${won.days}.png`, { type: 'image/png' })); }, 'image/png');
    })();
    return () => { live = false; };
  }, [stage, won, grew, look.tint]);

  const share = () => { if (file) run(async () => { if ((await shareFile(file)) === 'saved') notify(t.saved); }); };
  const wear = () => { feel('seal'); run(() => repo.setCompanion({ wearing: { ...look.wearing, ...all } })); };
  return (
    <div className="form prize">
      <div className="prize-stage" data-grew={(grew && ready) || undefined}>
        {ready && <Petals />}
        <div key={grown} className="prize-pop"><Brote stage={3} mood="happy" bloom={ready} size={128} cheer={worn ? 1 : 0} look={{ tint: look.tint, wearing: worn ? look.wearing : {}, grown }} /></div>
      </div>
      <p>{grew ? t.grew(name, won.now) : t.kept}</p>
      <ul className="prize-pieces" data-ready={ready || undefined}>
        {won.fresh.map((id) => (
          <li key={id} className="piece">
            <Brote stage={0} mood="calm" bloom={false} still size={54} look={{ tint: look.tint, wearing: dressed([id]) }} />
            <strong>{es.companion.pieces[id]}</strong>
            <span className="note">{isThing(id) ? t.thing : t.wear}</span>
          </li>
        ))}
      </ul>
      {!worn && <Button kind="primary" wide onPress={wear}>{t.put}</Button>}
      <Button kind={worn ? 'primary' : 'plain'} wide disabled={!file} onPress={share}>{t.share}</Button>
      {/* Siempre dos botones: al ponérselo la hoja no cambia de alto. Antes se cierra con la equis. */}
      {worn && <Button kind="plain" wide onPress={onClose}>{t.ready}</Button>}
      {/* Fuera de la vista, solo para sacarle la imagen: con todo puesto y en claro. */}
      <div ref={setStage} className="recap-stage" data-tone="light" aria-hidden="true">
        <Brote stage={4} mood="happy" bloom still size={300} look={{ ...DEFAULT_LOOK, tint: look.tint, wearing: all, grown: won.now }} />
      </div>
    </div>
  );
}
