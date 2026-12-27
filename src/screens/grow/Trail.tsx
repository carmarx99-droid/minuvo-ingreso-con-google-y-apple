import type { AnyPath, AppData } from '../../data/hooks.ts';
import { activeDates, companion, flowerFor, TINTS, type PathView, type PlantSize, type Tint } from '../../domain/index.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { useRise } from '../../ui/useRise.ts';

/** Una fila es una semana de pasos. */
const WEEK = 7;
const WIDTH = 320, FIRST = 61, GAP = 33, ROW = 62, HEAD = 58;
const BROTE = 46, PLANT = 40;
/** La planta que espera al final: un camino más largo da una más grande. */
export const plantFor = (days: number): PlantSize => (days <= 7 ? 2 : days <= 14 ? 3 : days <= 21 ? 4 : 5);

/** La flor toma su color del camino. */
export const bloomOf = (color: Tint): number => TINTS.indexOf(color) % 5;

/** Dónde va cada piedra. Las filas van y vuelven, como un sendero en una ladera; `-1` es la entrada. */
function spot(i: number) {
  if (i < 0) return { x: FIRST - GAP, y: HEAD + 4 };
  const row = Math.floor(i / WEEK), at = i % WEEK, back = row % 2 === 1;
  return { x: FIRST + (back ? WEEK - 1 - at : at) * GAP, y: HEAD + row * ROW + Math.round(Math.sin(i * 1.7) * 5) };
}
/** De una piedra a la siguiente; entre filas da la vuelta por fuera. */
function link(a: number, b: number): string {
  const p = spot(a), q = spot(b);
  if (p.x !== q.x) return `M${p.x} ${p.y}Q${(p.x + q.x) / 2} ${(p.y + q.y) / 2 + 4} ${q.x} ${q.y}`;
  const out = p.x > WIDTH / 2 ? 34 : -34;
  return `M${p.x} ${p.y}C${p.x + out} ${p.y} ${q.x + out} ${q.y} ${q.x} ${q.y}`;
}

/**
 * El camino dibujado: una piedra por paso, Brote parado en la última que pisó y la planta que crece al final.
 * `week`: solo el tramo en que va. Decorativo: el texto de al lado dice por cuál día va.
 */
export function Trail({ view, path: { color, started_on }, data, week }: { view: PathView; path: AnyPath; data: AppData; week?: boolean }) {
  const all = view.steps.length;
  const next = view.next ? view.next.day - 1 : all;
  const row = week ? Math.floor(Math.max(0, view.doneToday || !view.next ? next - 1 : next) / WEEK) : 0;
  const from = row * WEEK;
  const steps = week ? view.steps.slice(from, from + WEEK) : view.steps;
  const cheer = useRise(view.count);
  if (!all) return null;
  const at = spot(next - 1 - from);
  const lastRow = Math.floor((steps.length - 1) / WEEK), end = spot(steps.length - 1);
  const pot = { x: end.x + (lastRow % 2 ? -GAP : GAP), y: HEAD + lastRow * ROW + 12 };
  const on = started_on !== null;
  return (
    <svg className="trail" viewBox={`0 0 ${WIDTH} ${HEAD + lastRow * ROW + (data.look.name ? 30 : 24)}`} aria-hidden="true">
      <g data-tint={color}>
        {steps.slice(1).map((s, i) => <path key={s.id} className="trail-link" d={link(i, i + 1)} data-on={(s.done !== null && steps[i]!.done !== null) || undefined} />)}
        {steps.map((s, i) => {
          const { x, y } = spot(i);
          return (
            <g key={s.id} className="stone" style={{ transform: `translate(${x}px, ${y}px)` }} data-on={s.done !== null || undefined}
              data-now={(on && i + from === next && !view.doneToday) || undefined}>
              <ellipse className="stone-ring" rx="16" ry="12.5" />
              <ellipse className="stone-top" rx="12.5" ry="9.5" />
            </g>
          );
        })}
      </g>
      <g className="trail-plant" style={{ transform: `translate(${pot.x - PLANT / 2}px, ${pot.y - (PLANT * 104) / 60 + 3}px)` }}>
        <Plant size={plantFor(all)} grown={view.count / all} flower={flowerFor(all)} bloom={bloomOf(color)} width={PLANT} />
      </g>
      {data.style === 'companion' && on && (
        <g className="trail-pet" style={{ transform: `translate(${at.x - (BROTE * 0.72) / 2}px, ${at.y - BROTE - 1}px)` }}>
          <g className="trail-pet-size"><Brote {...companion({ activeDays: activeDates(data.logs).size, doneToday: view.doneToday ? 1 : 0, rested: false })} stage={1} bloom={false}
            size={BROTE} cheer={cheer} /></g>
          {data.look.name && <text className="trail-name" x={(BROTE * 0.72) / 2} y={BROTE + 21}>{data.look.name}</text>}
        </g>
      )}
    </svg>
  );
}
