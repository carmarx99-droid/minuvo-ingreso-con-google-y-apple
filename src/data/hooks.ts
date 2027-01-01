import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { STORE } from '../config/store.ts';
import { PATHS } from '../content/paths.ts';
import { QUESTIONS } from '../content/questions.ts';
import { ROUTINES } from '../content/routines.ts';
import { activeModules, addDays, grownOf, wonTerms, giftOpen, GIFT_DAYS, isOpen, bestPlan, localDateOf, CLOSING_FROM, measure, openModules, pendingOn, readLook, readModules, readPlan, readQuestions, readReviewDay, readAnchors, readShift, wardrobe, type DayFacts, type Instant, type LocalDate, type LocalTime, type Path, type Routine } from '../domain/index.ts';
import { readConnectors, readHookLast } from './connectors.ts';
import { seen } from './nudge.ts';
import { clock, db } from './store.ts';

/** El día y la hora, al minuto. También se revisa al volver a la app. */
export function useNow(): { today: LocalDate; time: LocalTime; at: Instant } {
  const [now, setNow] = useState(() => ({ today: clock.today(), time: clock.time(), at: clock.now() }));
  useEffect(() => {
    const check = () => setNow((old) => {
      const next = { today: clock.today(), time: clock.time(), at: clock.now() };
      return next.today === old.today && next.time === old.time ? old : next;
    });
    const timer = setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return now;
}

const live = <T extends { deleted_at: string | null }>(rows: T[]) => rows.filter((r) => r.deleted_at === null);
const byPosition = <T extends { position: number }>(rows: T[]) => rows.sort((a, b) => a.position - b.position);

/** Los ejemplos se ven hasta que la persona los cambia o los quita; no ocupan nada antes. */
export type AnyRoutine = Pick<Routine, 'name' | 'steps' | 'template'> & { id: string | null };
export type AnyPath = Pick<Path, 'name' | 'note' | 'color' | 'steps' | 'started_on' | 'template' | 'memory'> & { id: string | null };
type Example = { id: string | null; template: string | null };
function withExamples<R extends Example>(examples: readonly Omit<R, 'id'>[], saved: (R & { position: number; deleted_at: string | null })[]): R[] {
  const touched = new Map(saved.filter((r) => r.template !== null).map((r) => [r.template, r]));
  const shown = examples.flatMap((e): R[] => {
    const own = touched.get(e.template);
    return !own ? [{ ...e, id: null } as R] : own.deleted_at === null ? [own] : [];
  });
  return [...shown, ...byPosition(live(saved.filter((r) => r.template === null)))];
}

async function read(gift: LocalDate | null, today: LocalDate) {
  const [items, logs, days, systems, areas, notes, routines, sessions, paths, pathSteps, cards, reviews, postcards, dates, goals, weekly, pacts, profile, meta] = await Promise.all([
    db.items.toArray(), db.item_logs.toArray(), db.day_states.toArray(), db.systems.toArray(),
    db.areas.toArray(), db.notes.toArray(), db.routines.toArray(), db.focus_sessions.toArray(),
    db.paths.toArray(), db.path_steps.toArray(), db.cards.toArray(), db.card_reviews.toArray(), db.postcards.toArray(),
    db.dates.toArray(), db.goals.toArray(), db.weekly_reviews.toArray(), db.commitments.toArray(), db.profiles.toCollection().first(), db.meta.toArray(),
  ]);
  const saved = readLook(profile?.companion);
  const won = wonTerms(pacts, items, logs, clock.now(), today);
  /** `grown`: el tamaño al que llegó con los retos que terminó. */
  const look = { ...saved, grown: grownOf(saved.earned, won) };
  const modules = readModules(profile?.modules);
  const local = Object.fromEntries(meta.map((m) => [m.key, m.value]));
  const plan = bestPlan(readPlan(local['plan']), STORE ? readPlan(local['store_plan']) : null, clock.now());
  const plus = isOpen(plan, clock.now());
  /** Su semana de regalo está en marcha. */
  const gifted = !plus && giftOpen(gift, today);
  const locked = !plus && !gifted;
  return {
    look,
    /** Cómo se ve la app en la cuenta; puede cambiar desde otro dispositivo. */
    style: profile?.style ?? 'companion',
    readable: profile?.readable_mode ?? false,
    ambient: profile?.ambient ?? 'daylight',
    scene: profile?.scene ?? 'greenhouse',
    wardrobe: wardrobe(look, measure(items, logs, days), won),
    /** Falso solo antes de la primera acción; quitar todo no devuelve a la bienvenida. */
    started: items.length > 0,
    items: byPosition(live(items)),
    /** También lo quitado: lo que ya se hizo sigue contando en Progreso. */
    allItems: byPosition([...items]),
    logs: live(logs),
    days: live(days),
    systems: byPosition(live(systems)),
    areas: byPosition(live(areas)),
    /** Lo último anotado va primero. */
    notes: live(notes).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)),
    routines: withExamples<AnyRoutine>(ROUTINES, routines),
    sessions: live(sessions),
    paths: withExamples<AnyPath>(PATHS, paths),
    pathSteps: live(pathSteps),
    cards: live(cards),
    reviews: live(reviews),
    /** La última en llegar va primero. */
    postcards: live(postcards).sort((a, b) => ((a.dates.at(-1) ?? '') < (b.dates.at(-1) ?? '') ? 1 : -1)),
    dates: live(dates),
    goals: byPosition(live(goals)),
    /** Revisiones semanales, desde la última. */
    weekly: live(weekly).sort((a, b) => (a.week < b.week ? 1 : -1)),
    /** Los retos del Modo Estricto, desde el último. */
    pacts: live(pacts).sort((a, b) => (a.starts_on < b.starts_on ? 1 : -1)),
    reviewDay: readReviewDay(profile?.review_day),
    questions: readQuestions(profile?.review_questions) ?? QUESTIONS,
    /** Primer día con la app en este teléfono. */
    since: profile ? localDateOf(profile.created_at, clock.timeZone) : clock.today(),
    modules,
    /** Los que eligió. */
    chosen: activeModules(modules),
    /** Los que ve: sin Plus, solo los gratuitos. */
    active: openModules(modules, locked, gifted),
    plan,
    plus,
    /** El último día de la semana de regalo, mientras dura. */
    giftUntil: gifted && gift !== null ? addDays(gift, GIFT_DAYS - 1) : null,
    /** Ni compra ni semana de regalo. Lo que el servidor cobra aparte se decide con `plus`. */
    locked,
    /** Lo que tiene encendido en su cuenta, y cómo terminó el último envío al webhook. */
    connectors: readConnectors(local['connectors']),
    hookLast: readHookLast(local['hook_last']),
    /** Las tareas que la pila pasó hoy a otro día. */
    shift: readShift(local['shift'], today),
    /** Lo innegociable: nunca pasa a mañana. Vive en este teléfono. */
    anchors: readAnchors(local['anchors']),
    closingFrom: profile?.closing_from ?? CLOSING_FROM,
    /** Última copia de seguridad hecha en este teléfono. */
    backupAt: typeof local['backup_at'] === 'string' ? local['backup_at'] : null,
    /** Ya usaba la app antes de los módulos: se le pregunta una vez. */
    chooseLevel: local['choose_level'] === true,
  };
}
export type AppData = Awaited<ReturnType<typeof read>> & {
  /** Se mira durante un reto: sin mascota ni plantas, y sin marcar días que ya cerraron. */
  strict?: true;
  /** Cómo se ve la app fuera del reto: los premios se muestran igual. */
  usual?: 'companion' | 'text';
};

/** Lo que hizo hoy, para medir sus misiones. */
export function factsOf(data: AppData, today: LocalDate): DayFacts {
  const day = data.days.find((d) => d.local_date === today);
  const logs = data.logs.filter((l) => l.local_date === today);
  const sessions = data.sessions.filter((s) => s.local_date === today);
  const reviewed = new Set(data.reviews.filter((r) => r.local_date === today).map((r) => r.card_id));
  return {
    done: logs.length, pending: pendingOn(data.items, data.logs, today).length,
    lowEnergy: day?.energy === 'low', rested: day?.rested ?? false,
    missionDone: logs.some((l) => l.item_id === day?.mission_id),
    focusMinutes: sessions.reduce((n, s) => n + (s.kind === 'breathe' ? 0 : s.done_seconds / 60), 0),
    breathed: sessions.some((s) => s.kind === 'breathe'),
    routines: sessions.filter((s) => s.kind === 'routine').length,
    pathSteps: data.pathSteps.filter((s) => s.local_date === today).length,
    reviewed: reviewed.size,
    // Las agregadas hoy no cuentan: las misiones no deben cambiar a mitad del día.
    cardsToday: data.cards.filter((c) => localDateOf(c.created_at, clock.timeZone) < today && (c.due_on <= today || reviewed.has(c.id))).length,
    closed: day?.closed_at != null,
  };
}

/** Lee del teléfono y se actualiza sola con cada cambio. */
export const useAppData = (today: LocalDate): AppData | undefined => {
  const { gift } = seen.use();
  return useLiveQuery(() => read(gift, today), [gift, today]);
};
