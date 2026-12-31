import type { Recap } from '../../domain/index.ts';
import { es, monthName } from '../../i18n/es.ts';

const t = es.recap;
/** Menos de esto no merece una lámina. */
const FOCUS_MIN = 10;

export interface Card {
  id: 'intro' | 'actions' | 'top' | 'grown' | 'focus' | 'plant' | 'sum';
  /** El color de fondo: `--recap-1` a `--recap-6`. */
  tone: 1 | 2 | 3 | 4 | 5 | 6;
  kicker: string;
  /** Lo que se lee primero. Con `count` sube desde cero. */
  big: string;
  count?: number;
  lines: string[];
  stats?: [value: string, name: string][];
  /** Hasta dónde llega el dibujo. */
  tall?: number;
  /** Lleva algo que la persona escribió. */
  named?: boolean;
}

export const spanName = ({ kind, from }: Pick<Recap, 'kind' | 'from'>) => (kind === 'year' ? from.slice(0, 4) : monthName(from.slice(0, 7)).toLowerCase());

/** Solo entra lo que hubo. Nunca el ánimo, la energía ni las notas: esto se hace para compartir. */
export function cardsOf(r: Recap, names: boolean): Card[] {
  const cards: Card[] = [
    { id: 'intro', tone: 1, kicker: t.mine(spanName(r)), big: t.intro, lines: [t.introNote(r.activeDays)] },
  ];
  if (r.actions > 0) cards.push({ id: 'actions', tone: 2, kicker: t.actionsKicker, big: String(r.actions), count: r.actions, lines: [t.actions(r.actions), t.inDays(r.activeDays)] });
  if (r.top) cards.push({ id: 'top', tone: 3, kicker: t.top, named: true, ...(names ? { big: r.top.title, lines: [t.times(r.top.times)] } : { big: String(r.top.times), count: r.top.times, lines: [t.timesOnly] }) });
  if (r.flowers.length)
    cards.push({ id: 'grown', tone: 6, kicker: t.garden, big: String(r.flowers.length), count: r.flowers.length, named: true, lines: [t.flowers(r.flowers.length), ...(names ? [r.flowers.slice(-3).map((f) => f.path.name).join(' · ')] : [])] });
  else if (r.steps > 0) cards.push({ id: 'grown', tone: 6, kicker: t.path, big: String(r.steps), count: r.steps, lines: [t.steps(r.steps)] });
  if (r.focus >= FOCUS_MIN) cards.push({ id: 'focus', tone: 5, kicker: t.focus, big: t.time(r.focus), lines: [t.focusNote] });
  const [plant, why] = t.plants[r.plant];
  cards.push({ id: 'plant', tone: 4, kicker: t.was[r.kind], big: plant, lines: [why] });
  cards.push({
    id: 'sum', tone: 1, kicker: t.mine(spanName(r)), big: t.am(plant), lines: [t.ask],
    stats: ([[r.actions, t.sumActions(r.actions)], [r.activeDays, t.sumDays(r.activeDays)], r.flowers.length ? [r.flowers.length, t.sumFlowers(r.flowers.length)] : [r.steps, t.sumSteps(r.steps)]] as [number, string][])
      .filter(([n]) => n > 0).map(([n, name]) => [String(n), name]),
  });
  return cards;
}
/** Lo mismo que se ve, para quien lo escucha. */
export const cardText = (c: Card): string => [c.kicker, c.big, ...(c.stats ?? []).map((s) => s.join(' ')), ...c.lines].join('. ');
