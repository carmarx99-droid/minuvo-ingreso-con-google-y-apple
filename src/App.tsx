import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { STORE } from './config/store.ts';
import { account, useAccount } from './data/account.ts';
import { factsOf, useAppData, useNow, type AnyPath, type AnyRoutine } from './data/hooks.ts';
import { useLogin } from './data/providers.ts';
import { StrictError } from './data/repo.ts';
import { clock, repo } from './data/store.ts';
import { held } from './data/strict.ts';
import { count, countOpen } from './data/count.ts';
import {
  activeDates, companion, currentOf, datesOn, dayNumber, elapsed, isReviewDay, levelOf, monoOf, openAll, paletteOf, pendingOn, questsDone, questsOf, reviewWeek, sortPaths, TABS, visibleTabs,
  type Card, type DateMark, type Goal, type Identity, type LocalDate, type Item, type Postcard, type QuestId, type System, type TabId,
  flowersOf, RECAP_DAYS,
} from './domain/index.ts';
import { es, longDate } from './i18n/es.ts';
import { estricto } from './i18n/estricto.ts';
import { APP_NAME } from './config/brand.ts';
import { onLink, stayHere, type Opened } from './link.ts';
import { Away } from './screens/Away.tsx';
import { Entry } from './screens/entry/Entry.tsx';
import { entrySaved, firstStage, type EntryStage } from './screens/entry/stage.ts';
import { Breathe } from './screens/focus/Breathe.tsx';
import { Focus, TargetPicker, type FocusPage } from './screens/focus/Focus.tsx';
import { Group, RoomNotice } from './screens/focus/Group.tsx';
import { Greenhouse } from './screens/focus/Greenhouse.tsx';
import { RoutineEditor, Routines } from './screens/focus/Routines.tsx';
import { Session, TabClock } from './screens/focus/Session.tsx';
import { Grow, type GrowPage } from './screens/grow/Grow.tsx';
import { Memory, type Bloom } from './screens/grow/Garden.tsx';
import { PathEditor, PathPage } from './screens/grow/Path.tsx';
import { pathKey } from './screens/grow/PathCard.tsx';
import { Postcards, PostcardView } from './screens/grow/Postcards.tsx';
import { CardEditor, Cards, Review } from './screens/grow/Review.tsx';
import { Browse, SystemEditor } from './screens/Browse.tsx';
import type { CaptureRoutes, Planned } from './screens/Capture.tsx';
import { Failure } from './screens/Failure.tsx';
import { ItemEditor } from './screens/ItemEditor.tsx';
import { Agree } from './screens/legal/Agree.tsx';
import { LinkIn } from './screens/legal/LinkIn.tsx';
import { LevelPicker } from './screens/LevelPicker.tsx';
import { Alerts } from './screens/more/Alerts.tsx';
import { tienda } from './i18n/tienda.ts';
import { Account } from './screens/more/Account.tsx';
import { Backup } from './screens/more/Backup.tsx';
import { Calendar, DateEditor } from './screens/more/Calendar.tsx';
import { Anki } from './screens/more/connectors/Anki.tsx';
import { Connectors } from './screens/more/connectors/Connectors.tsx';
import { dayDocument } from './screens/more/connectors/documents.ts';
import { Feed } from './screens/more/connectors/Feed.tsx';
import { ExportButtons, Markdown, WeekToNotion } from './screens/more/connectors/Markdown.tsx';
import { Shortcuts } from './screens/more/connectors/Shortcuts.tsx';
import { Webhook } from './screens/more/connectors/Webhook.tsx';
import { GoalEditor, GoalPage, Goals } from './screens/more/Goals.tsx';
import { Look } from './screens/more/Look.tsx';
import { Plan, type Why } from './screens/more/Plan.tsx';
import { Modules } from './screens/more/Modules.tsx';
import { More, type MorePage } from './screens/more/More.tsx';
import { Status } from './screens/more/Status.tsx';
import { problemText } from './screens/more/Ways.tsx';
import { ReviewEditor, Weekly } from './screens/more/Weekly.tsx';
import { usePages } from './screens/pages.ts';
import { IdentityEditor } from './screens/progress/Identity.tsx';
import { Progress, type ProgressPage } from './screens/progress/Progress.tsx';
import { Week } from './screens/progress/Week.tsx';
import { RateForm } from './screens/rating/Rating.tsx';
import { Recap } from './screens/recap/Recap.tsx';
import { ShellContext, type Shell } from './screens/shared.ts';
import { Over, overTitle } from './screens/strict/Over.tsx';
import { Prize, type Won } from './screens/strict/Prize.tsx';
import { Pact } from './screens/strict/Pact.tsx';
import { Record as StrictRecord } from './screens/strict/Record.tsx';
import { Sign } from './screens/strict/Sign.tsx';
import { StrictEditor } from './screens/strict/StrictEditor.tsx';
import { StrictMore } from './screens/strict/StrictMore.tsx';
import { StrictToday } from './screens/strict/StrictToday.tsx';
import { Today, type Evening } from './screens/Today.tsx';
import { First } from './screens/today/First.tsx';
import { Inbox } from './screens/today/Inbox.tsx';
import { MissionPicker } from './screens/today/Mission.tsx';
import { Wardrobe } from './screens/Wardrobe.tsx';
import { isActive, onSaveFailed, session, useRun } from './session/engine.ts';
import { focusPrefs } from './session/prefs.ts';
import { nameSounds, play } from './session/sound.ts';
import { useWilted } from './session/wilt.ts';
import { applyAppearance, loadAppearance, paintBar, saveAppearance, type Appearance } from './ui/appearance.ts';
import { Button } from './ui/Button.tsx';
import { feel } from './ui/feel.ts';
import { BackIcon, ChartIcon, DotsIcon, PlusIcon, SettingsIcon, SproutIcon, SunIcon, TimerIcon } from './ui/icons.tsx';
import { morph } from './ui/motion.ts';
import { Sheet } from './ui/Sheet.tsx';
import { SheetNotice } from './ui/sheetNotice.ts';
import { useDark } from './ui/useDark.ts';
import { TabBar } from './ui/TabBar.tsx';
import { OwnLook, OwnWilt } from './ui/ownLook.ts';
import { Toast, type Notice } from './ui/Toast.tsx';

/** Solo lo descarga quien administra. */
const Admin = typeof __STORE__ !== 'undefined' && __STORE__ ? () => null : lazy(() => import('./screens/more/admin/Admin.tsx'));

const ICONS: Record<TabId, React.ReactNode> = { today: <SunIcon />, focus: <TimerIcon />, grow: <SproutIcon />, progress: <ChartIcon />, more: <DotsIcon /> };

type Page = FocusPage | GrowPage | ProgressPage | MorePage;
/** Lo que se puede abrir durante un reto. Cuenta, copia, plan y soporte no se cierran nunca. */
const STRICT_TABS: readonly TabId[] = ['today', 'focus', 'progress', 'more'];
const STRICT_PAGES: ReadonlySet<Page> = new Set<Page>(['strict', 'calendar', 'goals', 'goal', 'account', 'backup', 'plan', 'status', 'alerts']);

type Panel = { kind: 'item'; item: Item | null; start?: Planned } | { kind: 'path'; path: AnyPath | null } | { kind: 'card'; card: Card | null } | { kind: 'postcard'; postcard: Postcard } |
  { kind: 'identity'; identity: Identity | null } | { kind: 'date'; mark: DateMark | null; day: LocalDate; draft?: Pick<DateMark, 'title' | 'at_time' | 'yearly'> } | { kind: 'goal'; goal: Goal | null } |
  { kind: 'routine'; routine: AnyRoutine | null } | { kind: 'system'; system: System | null } | { kind: 'inbox'; text: string } | { kind: 'export'; day: LocalDate } | { kind: 'away' } | { kind: 'paid' } |
  { kind: 'flower'; id: string } | { kind: 'prize'; won: Won } | { kind: 'rate'; stars: number | null } | { kind: 'companion' | 'mission' | 'level' | 'target' | 'questions' };

/** Va dentro del encabezado: al cambiar su cielo, la franja del teléfono lo sigue. */
function Strip() {
  useEffect(() => paintBar(), []);
  return null;
}

nameSounds({ ...es.focus.sounds, bell: es.focus.start });

/** `opened`: el enlace con el que se abrió, si pedía algo. */
export function App({ opened = null }: { opened?: Opened | null }) {
  const { today, time, at } = useNow();
  const loaded = useAppData(today);
  /** El reto que corre, espera o acaba de terminar. */
  const pact = loaded ? currentOf(loaded.pacts, at, today) : null;
  const strict = pact?.stage === 'active' ? pact.pact : null;
  const running = strict !== null;
  const ended = pact?.stage === 'done' || pact?.stage === 'quit' ? pact : null;
  /** Blanco y negro. Antes de leer los datos, lo que este teléfono recuerda: así no parpadea. */
  const mono = loaded ? strict !== null || ended !== null : held.get() !== null;
  const data = useMemo(() => (loaded && mono ? { ...loaded, style: 'text' as const, usual: loaded.style, strict: true as const } : loaded), [loaded, mono]);
  const [failed, setFailed] = useState(false);
  const [chosenTab, showTab] = useState<TabId>('today');
  const { page, under, push, back, leave } = usePages<Page>();
  /** Qué se tocó para llegar a Plus. */
  const [why, setWhy] = useState<Why | null>(null);
  const run = useRun();
  const lostStrength = useWilted(today);
  /** Para qué es la sesión: undefined propone la misión del día. */
  const [target, setTarget] = useState<string | null | undefined>(undefined);
  const [openPath, setOpenPath] = useState<string | null>(null);
  /** Uno recién guardado, que todavía no llega en los datos. */
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [openGoal, setOpenGoal] = useState<string | null>(null);
  const [panel, showPanel] = useState<Panel | null>(null);
  const setPanel = useCallback((next: Panel | null) => morph('sheet', () => showPanel(next)), []);
  const [evening, setEvening] = useState<Evening | null>(null);
  const [enough, setEnough] = useState<LocalDate | null>(null);
  const [link, setLink] = useState(opened);
  /** Un enlace pidió la versión corta. Vale hasta salir de Hoy. */
  const [quick, setQuick] = useState(false);
  const [noTimer, setNoTimer] = useState(false);
  /** El código de una invitación. */
  const [invite, setInvite] = useState('');
  const [look, setLook] = useState(loadAppearance);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [entry, setEntry] = useState<EntryStage | 'unknown'>('unknown');
  /** La primera acción que empezó desde Hoy vacío. */
  const [firstId, setFirstId] = useState<string | null>(null);
  /** Dejó para después la autorización que falta. */
  const [later, setLater] = useState(false);
  /** Se dice una vez, al terminar de entrar a una cuenta. */
  const [hello, setHello] = useState<string | null>(null);
  const { user, busy, arrived, needs, admin } = useAccount();
  const login = useLogin();

  const shell = useMemo<Shell>(() => {
    const notify: Shell['notify'] = (text, undo, label) => setNotice((old) => ({ id: (old?.id ?? 0) + 1, text, ...(undo ? { undo } : {}), ...(label ? { label } : {}) }));
    return { notify, hush: () => setNotice(null), run: (work) => { work().catch((e: unknown) => { if (e instanceof StrictError) feel('wrong'); notify(e instanceof StrictError ? estricto.rules[e.rule] : es.error.write); }); } };
  }, []);
  const clearNotice = useCallback(() => setNotice(null), []);
  /** Al abrir Plus se quita el aviso que haya: quedaría justo encima del botón de pagar. */
  const seePlus = (reason: Why | null = null) => { clearNotice(); setWhy(reason); push('plan'); };
  const close = useCallback(() => setPanel(null), [setPanel]);

  useEffect(() => { repo.start().catch(() => setFailed(true)); }, []);
  useEffect(() => onSaveFailed(() => shell.notify(es.error.write)), [shell]);

  // La entrada se decide una sola vez, al abrir.
  if (data && entry === 'unknown') {
    // Quien vuelve de pagar ya sabe qué es la app: va directo.
    setEntry(opened?.link.action === 'paid' ? 'off' : firstStage(data.started));
    if (data.chooseLevel) showPanel({ kind: 'level' });
  }
  if (data && entry === 'welcome') {
    // Entró a una cuenta que ya tenía lo suyo: directo a Hoy.
    if (user && !busy && data.started) {
      setEntry('off');
      setHello(es.entry.welcomeBack);
    } else if (arrived === 'new') setEntry('off');
    else if (arrived === 'choose') {
      setEntry('off');
      showTab('more');
    }
  }
  // Volvió de Google o Apple sin pasar por la entrada: lo había pedido en Cuenta.
  const answer = entry !== 'off' || !login.returning || login.step !== 'idle' ? null : (problemText(login) ?? (arrived ? es.account.welcome : null));
  if (answer && hello === null) setHello(answer);

  // Lo que pidió el enlace espera a que termine la entrada, y a que entre a su cuenta si eso eligió. En Safari, antes se explica dónde quedaría.
  if (data && link?.away && panel === null) showPanel({ kind: 'away' });
  else if (data && entry === 'off' && link && !link.away && page !== 'account') {
    setLink(null);
    if (link.link.action === 'add') showPanel({ kind: 'inbox', text: link.link.text });
    else if (link.link.action === 'quick2') setQuick(true);
    else if (link.link.action === 'paid') showPanel({ kind: 'paid' });
    else {
      showTab('focus');
      if (link.link.action === 'group') setInvite(link.link.code);
      else if (!data.active.has('timer')) setNoTimer(true);
    }
  }
  useEffect(() => { if (invite) push('group'); }, [invite, push]);
  useEffect(() => { if (hello) shell.notify(hello); }, [hello, shell]);
  // Al salir de la entrada, la energía que eligió pasa a su día. A quien ya tenía cuenta no se le cambia la suya.
  useEffect(() => {
    const { done, energy } = entrySaved.get();
    if (entry !== 'off' || done) return;
    entrySaved.set({ done: true, energy: null });
    if (energy && (arrived === null || arrived === 'new')) shell.run(() => repo.setDay({ energy }, today));
  }, [entry, arrived, today, shell]);

  const started = data?.started ?? false;
  useEffect(() => {
    // Pide al navegador que no borre lo guardado cuando le falte espacio.
    if (started) navigator.storage?.persist?.().catch(() => undefined);
  }, [started]);

  // Al abrir o cerrar una pantalla, el foco va a su título.
  const title = useRef<HTMLHeadingElement>(null);
  const lastEntry = useRef(entry);
  useEffect(() => {
    if (lastEntry.current === 'welcome' && entry === 'off') {
      scrollTo(0, 0);
      title.current?.focus();
    }
    lastEntry.current = entry;
  }, [entry]);
  useEffect(() => (STORE ? onLink(setLink) : undefined), []);
  const lastPage = useRef(page);
  useEffect(() => {
    if (lastPage.current !== page) title.current?.focus();
    lastPage.current = page;
  }, [page]);

  // Se activó Plus con la app abierta: se abre todo solo, con «Deshacer» a mano. La semana de regalo no cambia lo que eligió.
  const paid = data?.plus;
  const wasPaid = useRef(paid);
  const modules = data?.modules;
  useEffect(() => {
    if (wasPaid.current === false && paid && modules) {
      if (levelOf(modules) === 'full') shell.notify(es.plan.active);
      else shell.run(async () => {
        await repo.setProfile({ modules: openAll(modules) });
        shell.notify(es.plan.opened, () => shell.run(() => repo.setProfile({ modules })));
      });
    }
    wasPaid.current = paid;
  }, [paid, modules, shell]);

  // El conteo sin identificadores: que abrió, y que marcó su primera cosa.
  const hasItems = data?.started;
  const acted = (data?.logs.length ?? 0) > 0;
  useEffect(() => {
    if (hasItems === undefined) return;
    countOpen(hasItems);
    if (acted) count('first_action');
  }, [hasItems, acted, today]);

  // Suena la alarma: lo que hay que responder está en Enfoque. Con una hoja abierta se avisa ahí, para no perder lo que escribía.
  const lifted = run?.box === 'up' && run.over_at === null;
  const covered = panel !== null;
  const away = chosenTab !== 'focus' || page !== null;
  useEffect(() => {
    if (!lifted) return;
    if (covered) shell.notify(es.focus.boxUp);
    else if (away) leave(() => showTab('focus'));
  }, [lifted, covered, away, leave, shell]);

  // Si terminó mientras miraba otra pestaña, se entera ahí mismo.
  const over = run?.over_at != null;
  const lastOver = useRef(over);
  useEffect(() => {
    if (over && !lastOver.current && run && chosenTab !== 'focus') shell.notify(es.focus.away(es.focus.time(Math.floor(elapsed(run, run.over_at ?? 0) / 60_000))));
    if (over && !lastOver.current && running && !run?.gave_up) feel('complete'); // un bloque terminado
    lastOver.current = over;
  }, [over, run, chosenTab, shell, running]);

  // El estilo y el modo legible son del perfil: pueden llegar de una copia o de otro dispositivo.
  const [seen, setSeen] = useState<Appearance>(look);
  if (loaded && (loaded.style !== seen.style || loaded.readable !== seen.readable || loaded.ambient !== seen.ambient || loaded.scene !== seen.scene)) {
    const { style, readable, ambient, scene } = loaded;
    setSeen({ style, readable, ambient, scene });
    setLook({ style, readable, ambient, scene });
  }
  useEffect(() => saveAppearance(look), [look]); // en este teléfono, para aplicarlo antes de pintar

  // El ambiente cambia suave: al elegir otro, o solo con la hora en «Luz del Día».
  const { ambient, readable } = look;
  const dark = useDark();
  const palette = mono ? monoOf(dark) : paletteOf(ambient, time);
  const painted = useRef(palette);
  useEffect(() => {
    const paint = () => {
      applyAppearance({ ambient, readable, strict: mono }, time);
      paintBar();
    };
    if (painted.current === palette) return paint();
    painted.current = palette;
    morph('look', paint);
  }, [ambient, readable, time, palette, mono]);

  // Durante el reto, el reloj de la app sigue el día abierto: un día cerrado no se vuelve a abrir.
  const ready = loaded !== undefined;
  useEffect(() => {
    if (running) held.keep(today, clock.timeZone);
    else if (ready && !mono) held.drop();
  }, [running, ready, mono, today]);
  const shut = running && page !== null && !STRICT_PAGES.has(page);
  useEffect(() => { if (shut) leave(() => showTab('today')); }, [shut, leave]);

  // Las misiones se miden solas: la postal llega aunque no se abra Crecer ese día.
  const quests = data ? questsOf(today, data.active, factsOf(data, today)) : [];
  const earned = data !== undefined && entry === 'off' && started && data.active.has('postcards') && questsDone(quests) && !data.postcards.some((p) => p.dates.includes(today));
  useEffect(() => { if (earned) shell.run(() => repo.receivePostcard(today)); }, [earned, today, shell]);

  if (nextPath !== null && data?.paths.some((p) => pathKey(p) === nextPath)) {
    setNextPath(null);
    setOpenPath(nextPath);
  }
  // Se quitó el camino que se estaba mirando.
  const path = data?.paths.find((p) => pathKey(p) === openPath);
  const goal = data?.goals.find((g) => g.id === openGoal);
  const lost = page === 'path' && data !== undefined && !path;
  useEffect(() => { if (lost) back(); }, [lost, back]);

  // Pidió Enfoque y no tiene el temporizador: se dice dónde encenderlo.
  useEffect(() => { if (noTimer) shell.notify(es.links.noTimer); }, [noTimer, shell]);

  if (failed) return <Failure />;
  if (!data || entry === 'unknown') return null;

  const changeLook = (next: Appearance) => {
    setLook(next);
    shell.run(() => repo.setProfile({ readable_mode: next.readable, style: next.style, ambient: next.ambient, scene: next.scene }));
  };

  const add = () => setPanel({ kind: 'item', item: null });
  const edit = (item: Item) => setPanel({ kind: 'item', item });
  const dress = () => setPanel({ kind: 'companion' });
  const inbox = () => setPanel({ kind: 'inbox', text: '' });
  /** Cierra la explicación y, en el mismo cambio, deja que el enlace siga su camino. */
  const follow = () => morph('sheet', () => { showPanel(null); setLink((old) => old && { ...old, away: false }); });
  const doneLevel = () => { close(); if (data.chooseLevel) shell.run(() => repo.setMeta('choose_level', null)); };

  const { style } = data;
  const wilted = lostStrength && style === 'companion';
  const pet = data.look.name || es.companion.defaultName;
  /** Sin Plus, Progreso se asoma con lo suyo; quien pidió lo mínimo no la ve. */
  const preview = data.locked && data.modules.level !== 'minimal';
  const byModules = strict ? STRICT_TABS.filter((id) => id !== 'focus' || data.active.has('timer') || run) : visibleTabs(data.active, preview);
  // Una sesión en curso siempre se puede ver, aunque se apaguen sus módulos.
  const visible = run && !strict ? TABS.filter((id) => id === 'today' || id === 'focus' || id === 'more' || byModules.includes(id)) : byModules;
  // Sus módulos se apagaron. Más siempre se puede abrir, también sin barra.
  const tab = chosenTab === 'more' || visible.includes(chosenTab) ? chosenTab : 'today';
  /** Un punto en Más el día elegido, hasta que la haga. */
  const reviewToday = !strict && data.active.has('weekly') && isReviewDay(today, data.reviewDay) && !data.weekly.some((r) => r.week === reviewWeek(today, data.reviewDay) && r.closed_at !== null);
  const tabs = visible.map((id) => ({
    id, label: strict && id === 'progress' ? estricto.tabs.record : es.tabs[id], icon: ICONS[id], ...(id === 'focus' && tab !== 'focus' && isActive(run) ? { live: <TabClock run={run} /> } : {}),
    ...(id === 'grow' && data.active.has('postcards') && data.postcards.some((p) => !p.seen) ? { badge: es.postcards.badge } : {}),
    ...(id === 'more' && reviewToday ? { badge: es.weekly.badge } : {}),
  }));
  const bar = tabs.length > 0;
  const first = tab === 'today' && page === null && !data.started;
  /** Hoy abre con el paisaje, y el encabezado es parte de su cielo. */
  const sky = tab === 'today' && page === null && style === 'companion' ? look.scene : undefined;
  /** Hay a dónde volver: una pantalla de Más, o Más cuando no hay barra. */
  const inner = page !== null || (tab === 'more' && !bar);
  const goTo = (id: TabId) => leave(() => { showTab(id); setQuick(false); });
  const twoMinutes = (item: Item) => {
    session.begin({ kind: 'timer', title: item.title, level: 'micro', steps: [{ title: item.micro_action, seconds: item.micro_seconds, item_id: item.id }] });
    goTo('focus');
  };
  /** A dónde lleva lo que se escribe de corrido en Agregar y en Pendientes. */
  const routes: CaptureRoutes = {
    today, time, calendar: data.active.has('calendar'),
    onMinimum: () => {
      close();
      goTo('today');
      shell.run(async () => { const { moved, undo } = await repo.setEnergy('low', { rested: false }, today); shell.notify(es.capture.minimumDone, moved > 0 ? () => shell.run(undo) : undefined); });
    },
    onBreathe: data.active.has('breathe') && !isActive(run) ? () => {
      session.begin({ kind: 'breathe', title: null, steps: [{ title: es.breathe.title, seconds: 60, item_id: null }] });
      close();
      goTo('focus');
    } : null,
    onFocus: data.active.has('timer') && !isActive(run) ? (title, minutes) => {
      session.begin({ kind: 'timer', title, steps: [{ title, seconds: minutes * 60, item_id: null }] });
      close();
      goTo('focus');
    } : null,
  };
  const draftDate = (c: Extract<Planned, { kind: 'date' }>) => setPanel({ kind: 'date', mark: null, day: c.on, draft: { title: c.title, at_time: c.at, yearly: c.yearly } });
  const day = data.days.find((d) => d.local_date === today);
  /** Una fecha importante se dice solo ese mismo día, bajo la fecha de hoy. */
  const marks = data.active.has('calendar') ? datesOn(data.dates, today) : [];

  const pending = pendingOn(data.items, data.logs, today);
  const mission = data.active.has('mission') ? pending.find((i) => i.id === day?.mission_id) : undefined;
  const aim = target === undefined ? (mission ?? null) : (pending.find((i) => i.id === target) ?? null);

  const seePath = (p: AnyPath) => { setOpenPath(pathKey(p)); push('path'); };
  const seeGoal = (g: Goal) => { setOpenGoal(g.id); push('goal'); };
  const newCards = () => setPanel({ kind: 'card', card: null });
  const seePostcard = (postcard: Postcard) => setPanel({ kind: 'postcard', postcard });
  const flowers = () => flowersOf(data.paths, data.pathSteps, today);
  const seeFlower = (flower: Bloom) => setPanel({ kind: 'flower', id: flower.path.id });
  const flower = panel?.kind === 'flower' ? flowers().find((f) => f.path.id === panel.id) : undefined;
  /** Lleva a donde se cumple cada misión. */
  const goToQuest = (id: QuestId) => {
    if (id === 'review') return push('review');
    if (id === 'path') {
      const next = sortPaths(data.paths, data.pathSteps, today).active[0];
      // Sin camino en marcha, la pregunta para sembrar uno está en esta misma pestaña.
      return next ? seePath(next) : document.querySelector<HTMLInputElement>('.seed input')?.focus();
    }
    const focus = id === 'focus' || id === 'breathe' || id === 'routine';
    goTo(focus ? 'focus' : 'today');
    if (!isActive(run) && id === 'breathe') push('breathe');
    if (!isActive(run) && id === 'routine') push('routines');
  };

  const titles: Record<Page, string> = {
    path: path?.name ?? '', review: es.review.title, cards: es.review.cards, postcards: es.postcards.title,
    recap: es.recap.title, week: es.week.page, breathe: es.breathe.title, routines: es.routines.title, greenhouse: es.greenhouse.title, group: es.group.title,
    browse: data.active.has('systems') ? es.browse.withSystems : es.browse.title,
    calendar: es.calendar.title, goals: es.goals.title, goal: goal?.name ?? '', weekly: es.weekly.title,
    modules: es.more.one, plan: es.plan.title, look: es.look.title, account: es.account.title, backup: es.backup.title, status: es.look.status,
    connectors: es.connectors.title, feed: es.connectors.feed.title, shortcuts: es.connectors.shortcuts.title, markdown: es.connectors.markdown.title,
    strict: strict ? estricto.pact.row : estricto.name,
    anki: es.connectors.anki.title, webhook: es.connectors.webhook.title, admin: es.admin.title, alerts: STORE ? tienda.alerts.title : '',
  };
  const pages: Record<Page, () => React.ReactNode> = {
    path: () => path && <PathPage path={path} data={data} today={today} onEdit={() => setPanel({ kind: 'path', path })}
      onFlower={() => { const f = flowers().find((x) => x.path.id === path.id); if (f) seeFlower(f); }} onShow={(p) => setNextPath(pathKey(p))} />,
    review: () => <Review today={today} data={data} onDone={back} />,
    cards: () => <Cards today={today} cards={data.cards} onEdit={(card) => setPanel({ kind: 'card', card })} onNew={newCards}
      onAnki={data.active.has('connectors') ? () => push('anki') : null} />,
    postcards: () => <Postcards postcards={data.postcards} onOpen={seePostcard} />,
    recap: () => <Recap today={today} data={data} style={style} />,
    week: () => <Week today={today} data={data} style={style} onAdjust={edit} onDone={back} onPlus={() => seePlus('week')} />,
    breathe: () => <Breathe onStart={() => goTo('focus')} />,
    routines: () => <Routines today={today} data={data} onEdit={(routine) => setPanel({ kind: 'routine', routine })} onStart={() => goTo('focus')} />,
    greenhouse: () => <Greenhouse today={today} sessions={data.sessions} />,
    group: () => <Group data={data} code={invite} onReady={() => goTo('focus')} onPlan={() => seePlus('room')} onAccount={() => push('account')} />,
    browse: () => <Browse today={today} data={data} onEdit={edit} onSystem={(system) => setPanel({ kind: 'system', system })} />,
    calendar: () => <Calendar today={today} data={data} onDate={(mark, day) => setPanel({ kind: 'date', mark, day })} onItem={edit} />,
    goals: () => <Goals today={today} data={data} onOpen={seeGoal} onNew={() => setPanel({ kind: 'goal', goal: null })} />,
    goal: () => goal && <GoalPage key={goal.id} goal={goal} data={data} today={today} onEdit={() => setPanel({ kind: 'goal', goal })} />,
    weekly: () => <Weekly today={today} data={data} onCustomize={() => setPanel({ kind: 'questions' })} />,
    modules: () => <Modules data={data} onPlan={() => seePlus()} />,
    plan: () => <Plan data={data} why={why} onAccount={() => push('account')} onStrict={() => push('strict')} />,
    look: () => <Look look={look} time={time} onLook={changeLook} />,
    account: () => <Account onBackup={() => push('backup')} />,
    backup: () => <Backup data={data} onImported={() => goTo('today')} />,
    status: () => <Status />,
    alerts: () => STORE && <Alerts />,
    strict: () => (strict ? <Pact pact={strict} data={data} today={today} now={at} /> : <Sign data={data} today={today} now={at} onPlus={() => seePlus()} />),
    connectors: () => <Connectors data={data} onPage={push} />,
    feed: () => <Feed data={data} onAccount={() => push('account')} />,
    shortcuts: () => <Shortcuts />,
    markdown: () => <Markdown data={data} today={today} />,
    anki: () => <Anki data={data} />,
    webhook: () => <Webhook data={data} onAccount={() => push('account')} />,
    admin: () => admin && <Suspense fallback={<main className="page"><p className="note" role="status">{es.admin.loading}</p></main>}><Admin /></Suspense>,
  };

  const toast = <Toast notice={notice} onDone={clearNotice} />;

  return (
    <ShellContext value={shell}>
    <OwnLook value={data.look}>
      {entry !== 'off' ? <Entry style={style} toast={!panel && toast} onDone={() => setEntry('off')} /> : ended ? (
        <>
          <header className="top bar">
            <Strip />
            <div>
              <h1 ref={title} tabIndex={-1}>{overTitle(ended.pact, ended.stage, today)}</h1>
              <p className="note">{estricto.name}</p>
            </div>
          </header>
          <Over pact={ended.pact} stage={ended.stage} data={data} today={today} now={at} onWon={(won) => setPanel({ kind: 'prize', won })} onAgain={() => leave(() => { showTab('more'); push('strict'); })} onPlus={() => leave(() => { showTab('more'); seePlus(); })} />
        </>
      ) : (
        <OwnWilt value={wilted}>
          <header className="top bar" data-page={inner || undefined} data-sky={sky}>
            <Strip key={sky} />
            <RoomNotice />
            {inner && (
              <Button kind="text" icon={<BackIcon />} onPress={page ? back : () => goTo('today')}>{page ? (under ? titles[under] : es.tabs[tab]) : es.back}</Button>
            )}
            <div>
              <h1 ref={title} tabIndex={-1}>{page ? titles[page] : strict && tab === 'today' ? estricto.day(dayNumber(strict, today), strict.days) : strict && tab === 'progress' ? estricto.tabs.record : es.tabs[tab]}</h1>
              {tab === 'today' && <p className="note top-date">{longDate(today)}</p>}
              {tab === 'today' && marks.length > 0 && <p className="top-mark">{marks.map((m) => (m.at_time ? `${m.title}, ${m.at_time}` : m.title)).join('. ')}</p>}
              {tab === 'today' && page === null && pact?.stage === 'waiting' && <div className="strict-soon"><Button kind="text" onPress={() => push('strict')}>{estricto.soon(pact.pact.days)}</Button></div>}
            </div>
            <div className="top-actions">
              {(tab === 'today' || page === 'browse') && <Button kind="text" icon={<PlusIcon />} label={es.add} onPress={add} />}
              {tab === 'today' && !bar && <Button kind="text" icon={<SettingsIcon />} label={es.settings} onPress={() => goTo('more')} />}
            </div>
          </header>

          {first ? <First style={style} scene={look.scene} time={time} onOwn={add} onStart={(idea) => {
            play(focusPrefs.get().sound); // el teléfono solo deja sonar en respuesta directa al toque
            shell.run(async () => {
              const item = await repo.addTask({ title: idea.title, micro_action: idea.micro, energy_level: idea.energy });
              setFirstId(item.id);
              twoMinutes(item);
            });
          }} />
            : page ? <div key={page} className="pushed">{pages[page]()}</div>
              : tab === 'focus' ? (run
                ? <Session run={run} data={data} first={firstId} onNote={data.active.has('inbox') ? inbox : null}
                    onClose={() => { session.close(); setTarget(undefined); if (run.level === 'micro') goTo('today'); }}
                    {...(preview ? { onWeek: () => { session.close(); setTarget(undefined); goTo('progress'); } } : {})} />
                : <Focus data={data} today={today} wilted={wilted} target={aim} onTarget={() => setPanel({ kind: 'target' })} onPage={push} />)
              : strict && tab === 'today' ? <StrictToday pact={strict} data={data} today={today} now={at} onItem={edit} />
              : strict && tab === 'progress' ? <StrictRecord pact={strict} data={data} today={today} />
              : strict && tab === 'more' ? <StrictMore data={data} today={today} timeZone={clock.timeZone} look={look} onLook={changeLook} onPage={(p) => (p === 'plan' ? seePlus() : push(p))} onInbox={inbox} />
              : tab === 'grow' ? <Grow today={today} data={data} style={style} quests={quests} onPath={seePath} onNewPath={() => setPanel({ kind: 'path', path: null })}
                  onNewCards={newCards} onPage={push} onPostcard={seePostcard} onQuest={goToQuest} onPlan={() => seePlus('path')} onFlower={seeFlower} />
              : tab === 'progress' ? <Progress today={today} data={data} onPage={push} onPlus={() => seePlus('year')} onIdentity={(identity) => setPanel({ kind: 'identity', identity })}
                  onHabit={(name, minutes) => setPanel({ kind: 'item', item: null, start: { kind: 'habit', title: name, full: `${name} ${minutes} min`, weekdays: [0, 1, 2, 3, 4, 5, 6], minutes } })} />
              : tab === 'more' ? <More today={today} timeZone={clock.timeZone} data={data} look={look} waiting={pact?.stage === 'waiting'} onPage={(p) => (p === 'plan' ? seePlus() : push(p))} onInbox={inbox} onDress={dress} onRate={() => setPanel({ kind: 'rate', stars: null })} />
                : <Today key={today} today={today} time={time} data={data} style={style} wilted={wilted} scene={look.scene} onAdd={add} onDress={dress} onEdit={edit}
                    onMission={() => setPanel({ kind: 'mission' })} onInbox={inbox} evening={evening} onEvening={setEvening} enough={enough === today} onEnough={(yes) => setEnough(yes ? today : null)}
                    quick={quick} onExport={data.active.has('connectors') ? (day) => setPanel({ kind: 'export', day }) : null}
                    timer={!data.active.has('timer') ? null : isActive(run) ? 'running' : 'ready'}
                    onTimer={twoMinutes} onRate={(stars) => setPanel({ kind: 'rate', stars })}
                    onGift={() => goTo('progress')} onPlus={() => seePlus('year')} />}

          {bar && <TabBar tabs={tabs} current={tab} onChange={(id) => { if (!notice?.undo) clearNotice(); goTo(id); }} />}
        </OwnWilt>
      )}

      <WeekToNotion data={data} today={today} />
      <SheetNotice value={panel && toast}>
        <Sheet open={panel?.kind === 'item'} title={panel?.kind !== 'item' ? '' : strict ? (!panel.item ? estricto.item.add : panel.item.kind === 'habit' ? estricto.item.habit : estricto.item.edit) : panel.item ? es.editor.editTitle : es.editor.newTitle} onClose={close}>
          {panel?.kind === 'item' && strict && <StrictEditor pact={strict} item={panel.item} today={today} onClose={close} />}
          {panel?.kind === 'item' && !strict && (
            <ItemEditor item={panel.item} systems={data.active.has('systems') ? data.systems : []}
              notes={data.active.has('inbox')} dates={data.active.has('calendar')} connectors={data.active.has('connectors')}
              anchored={panel.item !== null && data.anchors.has(panel.item.id)}
              routes={routes} start={panel.start} onDate={draftDate} onClose={close} />
          )}
        </Sheet>
        <Sheet open={panel?.kind === 'path'} title={panel?.kind === 'path' && panel.path ? es.paths.editTitle : es.paths.create} onClose={close}>
          {panel?.kind === 'path' && <PathEditor path={panel.path} today={today} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'card'} title={panel?.kind === 'card' && panel.card ? es.review.editTitle : es.review.newTitle} onClose={close}>
          {panel?.kind === 'card' && <CardEditor card={panel.card} topics={[...new Set(data.cards.flatMap((c) => c.topic ?? []))]} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'postcard'} title={panel?.kind === 'postcard' ? es.postcards.places[panel.postcard.postcard][0] : ''} onClose={close}>
          {panel?.kind === 'postcard' && <PostcardView postcard={panel.postcard} onClose={close} />}
        </Sheet>
        <Sheet open={flower !== undefined} title={flower?.path.name ?? ''} onClose={close}>
          {flower && <Memory key={flower.path.id} flower={flower} onPath={() => { close(); if (page !== 'path') seePath(flower.path); }} />}
        </Sheet>
        <Sheet open={panel?.kind === 'identity'} title={panel?.kind === 'identity' && panel.identity ? es.identity.editTitle : es.identity.newTitle} onClose={close}>
          {panel?.kind === 'identity' && <IdentityEditor identity={panel.identity} data={data} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'date'} title={panel?.kind === 'date' && panel.mark ? es.calendar.editTitle : es.calendar.newTitle} onClose={close}>
          {panel?.kind === 'date' && <DateEditor mark={panel.mark} day={panel.day} draft={panel.draft} connectors={data.active.has('connectors')} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'goal'} title={panel?.kind === 'goal' && panel.goal ? es.goals.editTitle : es.goals.create} onClose={close}>
          {panel?.kind === 'goal' && <GoalEditor goal={panel.goal} data={data} today={today} onSaved={seeGoal} onRemoved={back} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'questions'} title={es.weekly.customize} onClose={close}>
          {panel?.kind === 'questions' && <ReviewEditor data={data} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'routine'} title={panel?.kind === 'routine' && panel.routine ? es.routines.editTitle : es.routines.create} onClose={close}>
          {panel?.kind === 'routine' && <RoutineEditor routine={panel.routine} habits={data.items.filter((i) => i.kind === 'habit')} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'target'} title={es.focus.target} onClose={close}>
          {panel?.kind === 'target' && (
            <TargetPicker items={mission ? [mission, ...pending.filter((i) => i !== mission)] : pending} onChoose={(item) => { setTarget(item?.id ?? null); close(); }} />
          )}
        </Sheet>
        <Sheet open={panel?.kind === 'system'} title={panel?.kind === 'system' && panel.system ? es.browse.editSystem : es.browse.newSystem} onClose={close}>
          {panel?.kind === 'system' && <SystemEditor system={panel.system} areas={data.areas} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'mission'} title={es.mission.title} onClose={close}>
          {panel?.kind === 'mission' && (
            <MissionPicker today={today} day={day} notes={data.active.has('inbox') ? data.notes : []} onClose={close}
              tasks={pending.filter((i) => i.kind === 'task' && i.id !== day?.mission_id)} />
          )}
        </Sheet>
        <Sheet open={panel?.kind === 'inbox'} title={es.inbox.title} onClose={close}>
          {panel?.kind === 'inbox' && <Inbox today={today} notes={data.notes} mission={data.active.has('mission')} start={panel.text}
            routes={routes} onEdit={(c) => (c.kind === 'date' ? draftDate(c) : setPanel({ kind: 'item', item: null, start: c }))} />}
        </Sheet>
        <Sheet open={panel?.kind === 'export'} title={es.connectors.markdown.export} onClose={close}>
          {panel?.kind === 'export' && <ExportButtons doc={dayDocument(data, panel.day)} notion={data.connectors.links.notion === 'on'} />}
        </Sheet>
        <Sheet open={!STORE && panel?.kind === 'paid'} title={es.paid.title} onClose={close}>
          {!STORE && panel?.kind === 'paid' && (
            <>
              <p>{user ? es.paid.noteIn(user.email) : es.paid.note}</p>
              <p className="note">{es.paid.back}</p>
              {/* Quien acaba de pagar no vuelve a ver precios: entra con su correo, o se revisa solo. */}
              <Button kind="primary" wide onPress={() => { close(); goTo('more'); if (user) { seePlus(); void account.checkPlan().then((open) => { if (!open) shell.notify(es.plan.none); }); } else push('account'); }}>{user ? es.paid.go : es.plan.enter}</Button>
              <Button wide onPress={close}>{es.paid.close}</Button>
            </>
          )}
        </Sheet>
        <Sheet open={!STORE && panel?.kind === 'away'} title={es.links.awayTitle} onClose={() => { setLink(null); close(); }}>
          {!STORE && panel?.kind === 'away' && link && (
            <Away link={link.link} onAccount={() => {
              if (entry === 'off') { // en la entrada ya están las formas de entrar
                goTo('more');
                push('account');
              }
              follow(); // después de llegar a Cuenta: si no, el enlace se abriría antes
            }}
              onStay={() => { stayHere(); follow(); }} />
          )}
        </Sheet>
        <Sheet open={panel?.kind === 'companion'} title={pet} onClose={close}>
          {panel?.kind === 'companion' && (
            <Wardrobe data={data} figure={companion({
              activeDays: activeDates(data.logs).size,
              doneToday: data.logs.filter((l) => l.local_date === today).length,
              rested: day?.rested ?? false, wilted,
            })} onStrict={() => { close(); goTo('more'); push('strict'); }} />
          )}
        </Sheet>
        <Sheet open={panel?.kind === 'prize'} title={panel?.kind !== 'prize' ? '' : panel.won.now > panel.won.was ? estricto.prizes.grown(pet) : estricto.prizes.won} onClose={close}>
          {panel?.kind === 'prize' && <Prize won={panel.won} data={data} onClose={close} />}
        </Sheet>
        <Sheet open={panel?.kind === 'rate'} title={es.rating.ask(APP_NAME)} onClose={close}>
          {panel?.kind === 'rate' && <RateForm stars={panel.stars} onClose={close}
            onRecap={data.active.has('recap') && activeDates(data.logs).size >= RECAP_DAYS ? () => { close(); goTo('grow'); push('recap'); } : null} />}
        </Sheet>
        <Sheet open={panel?.kind === 'level'} title={es.more.askTitle} onClose={doneLevel}>
          {panel?.kind === 'level' && (
            <div className="form">
              <p className="note">{es.more.askNote}</p>
              <LevelPicker onChange={(level) => { shell.run(() => repo.setProfile({ modules: { level, changes: {} } })); doneLevel(); }} />
            </div>
          )}
        </Sheet>
        <Sheet open={needs && !later && entry === 'off' && page !== 'account' && panel === null} title={es.consent.again} onClose={() => setLater(true)}>
          <Agree action={es.consent.agree} onAgree={() => { void account.agree(); }} />
          <Button kind="text" onPress={() => setLater(true)}>{es.consent.later}</Button>
        </Sheet>
        <LinkIn />
      </SheetNotice>
      {!panel && entry === 'off' && toast}
    </OwnLook>
    </ShellContext>
  );
}
