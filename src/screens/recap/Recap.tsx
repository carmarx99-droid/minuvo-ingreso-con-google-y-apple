import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import type { AppData } from '../../data/hooks.ts';
import { clock } from '../../data/store.ts';
import { activeDates, bloomOf, companion, flowerFor, flowersOf, plantSize, recapOf, RECAP_DAYS, spansOf, type LocalDate, type PlantSize, type Recap as RecapData, type RecapSpan, type Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { Check } from '../../ui/Check.tsx';
import { ForwardIcon } from '../../ui/icons.tsx';
import { calm } from '../../ui/motion.ts';
import { pictureOf } from '../../ui/picture.ts';
import { Plant } from '../../ui/Plant.tsx';
import { RecapPlant } from '../../ui/RecapPlant.tsx';
import { shareFile } from '../../ui/saveFile.ts';
import { Segments } from '../../ui/Segments.tsx';
import { bloomOf as colorOf, plantFor } from '../grow/Trail.tsx';
import { useShell } from '../shared.ts';
import { cardsOf, cardText, spanName, type Card } from './cards.ts';
import { draw, HEIGHT, WIDTH } from './draw.ts';

const t = es.recap;
const TIME = 1100;

const readAll = (data: AppData, today: LocalDate): RecapData[] => {
  const flowers = flowersOf(data.paths, data.pathSteps, today);
  return spansOf(today).map((span) => recapOf(data, flowers, span, clock.timeZone));
};

/** La entrada, en Crecer. Con pocos días dice cuánto falta, sin ocupar lugar. */
export function RecapBanner({ today, data, onOpen }: { today: LocalDate; data: AppData; onOpen: () => void }) {
  const all = useMemo(() => readAll(data, today), [data, today]);
  const ready = all.findLast((r) => r.ready);
  if (!ready) {
    const days = Math.max(...all.map((r) => r.activeDays));
    return days > 0 ? <p className="note">{t.wait(RECAP_DAYS - days)}</p> : null;
  }
  return (
    <button type="button" className="recap-banner" onClick={onOpen}>
      <RecapPlant id={ready.plant} tint={data.look.tint} face={data.style === 'companion'} width={52} />
      <span><strong>{t.banner(spanName(ready))}</strong><span>{t.bannerNote}</span></span>
      <ForwardIcon />
    </button>
  );
}

/** Los dibujos de cada lámina. Van fuera de la vista, solo para sacarles la imagen. */
function figureOf(card: Card, r: RecapData, data: AppData, style: Style): ReactNode {
  const pet = style === 'companion';
  switch (card.id) {
    case 'intro': return pet ? <Brote {...companion({ activeDays: activeDates(data.logs).size, doneToday: 1, rested: false })} look={data.look} still size={300} /> : <Plant size={5} bloom={1} width={300} />;
    case 'actions': return Array.from({ length: Math.min(3, Math.ceil(r.actions / 5)) }, (_, i) => <Plant key={i} size={([4, 5, 3] as const)[i]!} bloom={i + 3} flower={1.2} width={200} />);
    case 'top': return r.top && <Plant size={Math.min(5, r.top.times) as PlantSize} bloom={bloomOf(r.top.id)} flower={1.2} width={300} />;
    case 'grown': return r.flowers.length ? r.flowers.slice(-3).map((f) => {
      const path = data.paths.find((p) => p.id === f.path.id);
      return <Plant key={f.path.id} size={plantFor(f.days)} flower={flowerFor(f.days)} bloom={path ? colorOf(path.color) : 0} width={150} />;
    }) : <Plant size={3} grown={Math.min(1, 0.45 + r.steps / 18)} width={300} />;
    case 'focus': return data.sessions.filter((s) => s.kind !== 'breathe' && s.local_date >= r.from && s.local_date <= r.to).slice(-3)
      .map((s) => <Plant key={s.id} size={plantSize(s.done_seconds)} bloom={bloomOf(s.id)} width={130} />);
    case 'plant': case 'sum': return <RecapPlant id={r.plant} tint={data.look.tint} face={pet} width={300} />;
  }
}

/** Tu resumen: láminas para mirar y compartir. Lo que se ve es exactamente la imagen que sale. */
export function Recap({ today, data, style }: { today: LocalDate; data: AppData; style: Style }) {
  const { notify, run } = useShell();
  const all = useMemo(() => readAll(data, today).filter((r) => r.ready), [data, today]);
  const [kind, setKind] = useState<RecapSpan | null>(null);
  const [at, setAt] = useState(0);
  const [names, setNames] = useState(true);
  const recap = all.find((r) => r.kind === kind) ?? all.at(-1);
  const cards = useMemo(() => (recap ? cardsOf(recap, names) : []), [recap, names]);
  const here = Math.min(at, cards.length - 1);
  const card = cards[here];
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  /** Lista de antemano: el iPhone solo deja compartir en respuesta directa al toque. */
  const [file, setFile] = useState<{ card: Card; file: File } | null>(null);

  useEffect(() => {
    const pen = canvas.current?.getContext('2d');
    if (!card || !pen) return;
    let live = true, frame = 0;
    void (async () => {
      const images = await Promise.all([...(stage.current?.querySelectorAll('svg') ?? [])].map((svg) => pictureOf(svg, 600))).catch(() => []);
      if (!live) return;
      const start = performance.now();
      const paint = (now: number) => {
        if (!live) return;
        const time = calm() ? 1 : Math.min(1, (now - start) / TIME);
        draw(pen, card, images, time);
        if (time < 1) frame = requestAnimationFrame(paint);
        else pen.canvas.toBlob((blob) => { if (live && blob) setFile({ card, file: new File([blob], `${APP_NAME.toLowerCase()}-${card.id}.png`, { type: 'image/png' }) }); }, 'image/png');
      };
      paint(start);
    })();
    return () => { live = false; cancelAnimationFrame(frame); };
  }, [card]);

  const go = useCallback((n: number) => setAt(n), []);
  if (!recap || !card) return <main className="page"><p className="note">{t.wait(RECAP_DAYS)}</p></main>;
  const last = here === cards.length - 1;
  const ready = file?.card === card ? file.file : null;
  const share = () => { if (ready) run(async () => { if ((await shareFile(ready)) === 'saved') notify(t.saved); }); };
  return (
    <main className="page story recap">
      {all.length > 1 && <Segments label={t.span} options={all.map((r) => [r.kind, t.spans[r.kind]] as const)} value={recap.kind} onChange={(k) => { setKind(k); setAt(0); }} />}
      <div className="story-bars" aria-hidden="true">{cards.map((c, i) => <i key={c.id} data-on={i <= here || undefined} />)}</div>
      <p className="sr-only" role="status">{t.at(here + 1, cards.length, cardText(card))}</p>
      {/* Tocar la lámina también avanza, como en una historia; los botones de abajo hacen lo mismo. */}
      <canvas ref={canvas} className="recap-card" width={WIDTH} height={HEIGHT} role="img" aria-label={cardText(card)}
        onClick={(e) => { const box = e.currentTarget.getBoundingClientRect(); go(e.clientX < box.left + box.width / 3 ? Math.max(0, here - 1) : Math.min(cards.length - 1, here + 1)); }} />
      <div ref={stage} key={`${recap.kind}${card.id}`} className="recap-stage" data-tone="light" aria-hidden="true">{figureOf(card, recap, data, style)}</div>
      {card.named && <Check checked={names} onChange={setNames}>{t.names}</Check>}
      <div className="story-go">
        {last ? <Button kind="primary" wide disabled={!ready} onPress={share}>{t.share}</Button> : <Button kind="primary" wide onPress={() => go(here + 1)}>{es.week.next}</Button>}
        <div className="actions">
          <Button kind="text" disabled={here === 0} onPress={() => go(here - 1)}>{es.week.prev}</Button>
          {!last && <Button kind="text" disabled={!ready} onPress={share}>{t.shareThis}</Button>}
        </div>
      </div>
      <p className="note">{t.private}</p>
    </main>
  );
}
