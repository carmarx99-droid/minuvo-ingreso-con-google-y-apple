import { APP_NAME } from '../../../config/brand.ts';
import type { Note } from '../../../data/connectors.ts';
import type { AppData } from '../../../data/hooks.ts';
import { addDays, indexPast, toMarkdown, weekView, type LocalDate, type WeekView } from '../../../domain/index.ts';
import { dateRange, decimal, es, longDate } from '../../../i18n/es.ts';

const t = es.connectors.markdown;
/** Un documento listo para copiar o guardar. */
export interface Document {
  name: string;
  title: string;
  text: string;
}
/** Como lo recibe Notion: el título va aparte, porque es el nombre de la página. */
export const noteOf = ({ name, title, text }: Document): Note => ({ name, title, body: text.slice(text.indexOf('\n') + 1).trim() });
const documentOf = (name: string, title: string, parts: Parameters<typeof toMarkdown>[1]): Document => ({ name, title, text: toMarkdown(title, parts) });
const app = APP_NAME.toLowerCase();
const moodName = (n: number) => es.closing.moods[Math.round(n) - 1] ?? '';

/** Los números de una semana, solo los que tienen algo que decir. */
export function weekFacts(w: WeekView, active: AppData['active']): [string, string][] {
  const rows: [string, string][] = [];
  if (w.actions > 0) rows.push([es.weekly.actions, es.weekly.actionsIn(w.actions, w.activeDays)]);
  if (w.top) rows.push([es.weekly.top, `${w.top.habit.title}, ${es.week.times(w.top.done, w.top.planned).toLowerCase()}`]);
  if (w.focus > 0 && (active.has('timer') || active.has('routines'))) rows.push([es.weekly.focus, es.focus.time(w.focus)]);
  if (w.pathSteps > 0 && active.has('paths')) rows.push([es.weekly.grow, String(w.pathSteps)]);
  if (w.reviewed > 0 && active.has('review')) rows.push([es.weekly.cards, String(w.reviewed)]);
  if (w.mood && active.has('closing')) rows.push([es.weekly.mood, moodName(w.mood.mean)]);
  return rows;
}

export function weekDocument(data: AppData, week: LocalDate, today: LocalDate): Document {
  const view = weekView(data, indexPast(data), week, today);
  const closing = data.active.has('closing');
  const answers = data.weekly.find((r) => r.week === week)?.answers ?? [];
  return documentOf(`${app}-semana-${week}.md`, t.weekTitle(dateRange(view.from, view.to), view.to.slice(0, 4)), [
    { heading: t.numbers, facts: [...weekFacts(view, data.active), ...(closing && view.energy ? [[es.closing.energy, t.energy(decimal(view.energy.mean))] as [string, string]] : [])] },
    { heading: t.good, list: closing ? view.good.map((g) => g.text) : [] },
    ...answers.filter((a) => a.text.trim()).map((a) => ({ heading: a.question, text: a.text })),
  ]);
}

export function dayDocument(data: AppData, day: LocalDate): Document {
  const state = data.days.find((d) => d.local_date === day);
  const done = new Set(data.logs.filter((l) => l.local_date === day).map((l) => l.item_id));
  const minutes = data.sessions.filter((s) => s.local_date === day && s.kind !== 'breathe').reduce((n, s) => n + Math.floor(s.done_seconds / 60), 0);
  return documentOf(`${app}-dia-${day}.md`, t.dayTitle(longDate(day), day.slice(0, 4)), [
    { heading: t.how, facts: [
      ...(state?.mood ? [[es.weekly.mood, moodName(state.mood)] as const] : []), ...(state?.closing_energy ? [[es.closing.energy, t.energy(String(state.closing_energy))] as const] : []),
      ...(minutes ? [[es.weekly.focus, es.focus.time(minutes)] as const] : []),
    ] },
    { heading: es.closing.good, list: state?.good_things ?? [] },
    { heading: t.done, list: data.allItems.filter((i) => done.has(i.id)).map((i) => i.title) },
  ]);
}

/** Semanas y días con algo que exportar, del más reciente al más viejo. */
export function exportable(data: AppData, thisWeek: LocalDate): { weeks: LocalDate[]; days: LocalDate[] } {
  const lived = new Set([...data.logs, ...data.sessions, ...data.pathSteps, ...data.reviews].map((r) => r.local_date));
  const weekOf = (day: LocalDate) => addDays(thisWeek, Math.floor((Date.parse(day) - Date.parse(thisWeek)) / (7 * 86_400_000)) * 7);
  const closed = data.days.filter((d) => d.mood !== null || d.good_things.length > 0).map((d) => d.local_date);
  const down = (set: Set<LocalDate>) => [...set].sort().reverse();
  return {
    weeks: down(new Set([...[...lived, ...closed].map(weekOf), ...data.weekly.filter((r) => r.answers.some((a) => a.text.trim())).map((r) => r.week)])).slice(0, 52),
    days: down(new Set(closed)).slice(0, 60),
  };
}
