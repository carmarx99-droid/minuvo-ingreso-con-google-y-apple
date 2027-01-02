import { useEffect, useRef, useState } from 'react';
import { STORE } from '../config/store.ts';
import { THOUGHTS } from '../content/thoughts.ts';
import type { AppData } from '../data/hooks.ts';
import { seen } from '../data/nudge.ts';
import { rating } from '../data/rating.ts';
import { repo } from '../data/store.ts';
import {
  activeDates, addDays, closingDay, coachCue, companion, dayView, energyOf, isBack, lightsOf, weekUp, pendingOn, pickOfDay, planToday, shiftFor, sizeFor, splitMission, standing, unmoved,
  type DoneLevel, type Energy, type Item, type LocalDate, type LocalTime, type Scene as SceneId, type Style,
  momentOf, nudgeFor, towardGift,
} from '../domain/index.ts';
import { es, longDate } from '../i18n/es.ts';
import { hint } from '../native/index.ts';
import { Battery } from '../ui/Battery.tsx';
import { Pet } from '../ui/Pet.tsx';
import { Button } from '../ui/Button.tsx';
import { AnchorIcon, EditIcon } from '../ui/icons.tsx';
import { buzz, sound } from '../ui/feedback.ts';
import { feel as touch } from '../ui/feel.ts';
import { Petals } from '../ui/Petals.tsx';
import { Row } from '../ui/Row.tsx';
import { Scene } from '../ui/scenes.tsx';
import { useFly } from '../ui/fly.ts';
import { RateCard, useMayRate } from './rating/Rating.tsx';
import { NudgeCard, TowardGift } from './today/Nudge.tsx';
import { Moved } from './today/Moved.tsx';
import { useShell } from './shared.ts';
import { Closing } from './today/Closing.tsx';
import { Frontier } from './today/Frontier.tsx';
import { MissionRow } from './today/Mission.tsx';

const t = es.today;

export interface TodayProps {
  today: LocalDate;
  time: LocalTime;
  data: AppData;
  style: Style;
  /** La mascota perdió fuerza hoy. Siempre falso en «Solo texto». */
  wilted: boolean;
  scene: SceneId;
  onAdd: () => void;
  onDress: () => void;
  onEdit: (item: Item) => void;
  onMission: () => void;
  onInbox: () => void;
  /** null si el temporizador está apagado; `running` si ya corre una sesión. */
  timer: 'ready' | 'running' | null;
  onTimer: (item: Item) => void;
  /** Vive en App: ir a otra pestaña no debe reabrir un cierre que se dejó para después. */
  evening: Evening | null;
  onEvening: (evening: Evening) => void;
  /** Dijo «Por hoy basta»: lo que queda no se le vuelve a ofrecer hoy. También vive en App. */
  enough: boolean;
  onEnough: (enough: boolean) => void;
  /** Un enlace pidió algo de dos minutos: la acción sale en su versión corta, también de noche o con el día ya resuelto. */
  quick: boolean;
  /** null si Conectores está apagado. */
  onExport: ((day: LocalDate) => void) | null;
  onRate: (stars: number) => void;
  /** La semana de regalo. */
  onGift: () => void;
  onPlus: () => void;
}
export interface Evening {
  night: LocalDate;
  view: 'auto' | 'form' | 'away';
}

/** App la monta con `key={today}`: al cambiar el día empieza de cero. */
export function Today({ today, time, data, style, wilted, scene, onAdd, onDress, onEdit, onMission, onInbox, timer, onTimer, evening: chosen, onEvening, enough, onEnough, quick, onExport, onRate, onGift, onPlus }: TodayProps) {
  const { notify, hush, run } = useShell();
  const { active } = data;
  const [goal, setGoal] = useState(() => (quick ? data.logs.filter((l) => l.local_date === today).length + 1 : 1));
  const [skipped, setSkipped] = useState<string[]>([]);
  const [small, setSmall] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [cheer, setCheer] = useState(0);
  const [party, setParty] = useState(0);
  const [crying, setCrying] = useState(false);
  /** Lo último que marcó: su visto llega con rebote. */
  const [fresh, setFresh] = useState<string | null>(null);
  /** Lo que se está eligiendo en el cierre o en la batería: Brote lo refleja mientras se desliza. */
  const [feel, setFeel] = useState<{ face?: number; droop?: number; energy?: Energy; level?: number }>({});
  /** La pila soltada, sin confirmar. */
  const [draft, setDraft] = useState<{ energy: Energy; level: number } | null>(null);
  /** Cambiar la llave devuelve la pila a lo guardado. */
  const [reset, setReset] = useState(0);

  const day = data.days.find((d) => d.local_date === today);
  const energy: Energy = day?.energy ?? 'low'; // sin respuesta, lo más liviano
  const rested = day?.rested ?? false;
  const logsToday = data.logs.filter((l) => l.local_date === today);
  const isDone = (item: Item) => logsToday.some((l) => l.item_id === item.id);
  const dates = activeDates(data.logs);
  const pending = pendingOn(data.items, data.logs, today);

  const mission = active.has('mission') ? (data.items.find((i) => i.id === day?.mission_id) ?? null) : null;
  const { offered, row } = splitMission(pending, mission?.id ?? null);
  const anchors = data.anchors;
  const facts = { pending: offered, energy, doneToday: logsToday.length, rested, goal, skipped, anchors, today };
  const view = dayView(facts);
  const { now } = view;
  /** La pila en la mano o soltada sin confirmar: se muestra cómo quedaría, sin guardar nada. */
  const trying = feel.energy !== undefined && feel.level !== undefined ? { energy: feel.energy, level: feel.level } : draft;
  const stood = standing(data.shift, data.items, data.logs);
  const movesFor = (pick: { energy: Energy; level: number }) => shiftFor({ items: data.items, logs: data.logs, day, shift: data.shift, ...pick, anchors, skipped, today });
  const preview = trying ? movesFor(trying) : stood;
  const same = (a: typeof stood) => a.length === stood.length && a.every((m) => stood.some((x) => x.id === m.id));
  /** La lista de abajo también anticipa lo que cabría. La acción de arriba espera a que se guarde. */
  const gone = new Set(preview.map((m) => m.id));
  const { next, folded } = trying
    ? dayView({ ...facts, energy: trying.energy, pending: splitMission(pendingOn(unmoved(data.items, stood), data.logs, today), mission?.id ?? null).offered.filter((i) => !gone.has(i.id)) })
    : view;
  const board = useRef<HTMLDivElement>(null);
  useFly(board, `${preview.map((m) => m.id + m.to).join()}|${next.map((i) => i.id).join()}`);
  const missionDone = mission !== null && isDone(mission);
  const missionShown = active.has('mission') && !rested &&
    // Con el día resuelto no se pide elegir otra cosa más.
    (missionDone || row !== null || (mission === null && (view.phase === 'open' || view.phase === 'empty')));
  const doneItems = data.items.filter((i) => isDone(i) && !(missionShown && i.id === mission?.id));

  /** El día ya cuenta y todavía hay algo anotado: se dice cuál, para que nada parezca perdido. */
  const left = view.phase === 'won' && !enough ? planToday(offered, energy, skipped, anchors).now : null;
  const others = left ? offered.filter((i) => i.id !== left.id) : folded;

  // Cierre: de noche se ofrece debajo de la acción. Ocupa la pantalla solo si la persona lo abre.
  const night = active.has('closing') ? closingDay(time, today, data.closingFrom) : null;
  const evening = chosen?.night === night ? chosen.view : quick ? 'away' : 'auto';
  const setEvening = (next: Evening['view']) => { if (night) onEvening({ night, view: next }); };
  const nightDay = data.days.find((d) => d.local_date === night);
  const closed = nightDay?.closed_at != null;
  const closing = night === null || evening === 'away' ? null
    : evening === 'form' ? 'form' : closed ? 'closed' : null;

  const figure = companion({ activeDays: dates.size, doneToday: logsToday.length, rested: rested || closing === 'closed', wilted });
  const settled = view.phase === 'won' || view.phase === 'clear' || closing === 'closed';
  const state = seen.use();
  const due = closing === 'form' ? null
    : nudgeFor({ today, activeDays: dates.size, doneToday: logsToday.length, settled, closed: closing === 'closed', locked: data.locked }, state);
  // Una sola tarjeta extra. La de la primera semana es la que cede el lugar a la de calificar.
  const rate = useMayRate(data.since, dates.size, today) && settled && logsToday.length > 0 && (due === null || due === 'week');
  const nudge = rate && !STORE ? null : due;
  const card = nudge && <NudgeCard kind={nudge} today={today} dates={dates} state={state} onGift={onGift} onPlus={onPlus} />;
  const steps = settled && logsToday.length > 0 ? towardGift(dates.size, data.locked, state) : null;
  const toward = steps !== null && <TowardGift days={steps} fresh={party > 0} />;
  // En la app de las tiendas pregunta la propia tienda, con su ventana, y ella decide si la muestra.
  useEffect(() => {
    if (!STORE || !rate) return;
    rating.later(today);
    hint((phone) => phone.review());
  }, [rate, today]);
  const lit = lightsOf(logsToday.length, view.next.length + (now ? 1 : 0) + (row ? 1 : 0), settled);
  const news = data.wardrobe.filter((p) => p.fresh);
  const back = isBack(dates, today);
  const cue = coachCue({
    time, energy: day?.energy ?? null, doneToday: logsToday.length, back,
    restedYesterday: data.days.some((d) => d.local_date === addDays(today, -1) && d.rested),
    missionPending: row !== null, wilted,
  });
  const opening = logsToday.length > 0 ? t.extra : back ? t.back : t.greeting;
  // Sin fuerza se dice siempre, también con el día resuelto o la frase apagada: el dibujo solo no basta.
  const line = closing ? null : wilted ? pickOfDay(es.coach.wilted, today) : !now ? null : active.has('coach') ? pickOfDay(es.coach[cue], today) : opening;

  // Cuando desaparece el botón que se acaba de tocar, el foco pasa al mensaje nuevo.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = `${closing}${view.phase}${left ? 'left' : ''}${now && small.includes(now.id) ? now.id : ''}`;
  const lastShown = useRef(shown);
  useEffect(() => {
    if (lastShown.current !== shown) heading.current?.focus();
    lastShown.current = shown;
  }, [shown]);

  const size = (item: Item): DoneLevel => (small.includes(item.id) ? 'micro' : sizeFor(item, energy));
  const mark = (item: Item, level: DoneLevel) => {
    const first = logsToday.length === 0;
    // Un día más hacia la semana de regalo suena distinto. Va aquí, en respuesta al toque.
    sound(first && towardGift(new Set([...dates, today]).size, data.locked, state) !== null ? 'cheer' : 'pop');
    buzz('done');
    return run(async () => {
      const last = pending.every((i) => i.id === item.id) || (energy === 'low' && logsToday.length + 1 === goal);
      await repo.mark(item.id, level, today);
      setCheer((n) => n + 1);
      setFresh(item.id);
      // Se celebra una sola cosa: que el día ya cuenta, o que la semana va mejor que ayer.
      const up = first ? weekUp(new Set([...dates, today]), today) : null;
      if (last || up !== null) setParty((n) => n + 1);
      // El regalo sale en ese momento y el aviso taparía su botón. Para deshacer queda «Hecho hoy».
      const gift = nudgeFor({ today, activeDays: new Set([...dates, today]).size, doneToday: logsToday.length + 1, settled: last, closed: false, locked: data.locked }, state) === 'gift';
      if (gift) hush();
      else notify(up !== null ? t.weekUp(up) : last ? t.dayDone : t.marked, () => run(() => repo.unmark(item.id, today)));
    });
  };
  const charge = (value: Energy, level: number) =>
    run(async () => {
      setDraft(null);
      const { moved, back: came, undo } = await repo.setEnergy(value, { skipped, level }, today);
      if (moved > 0) notify(t.moved.gone(moved), () => run(undo));
      else if (came > 0) notify(t.moved.back(came));
    });
  const setRest = (value: boolean) => run(() => repo.setDay({ rested: value }, today));

  const offer = (item: Item) => {
    const level = size(item);
    return (
      <Row
        key={item.id}
        fly={item.id}
        {...(anchors.has(item.id) ? { value: <span className="anchor"><AnchorIcon />{es.today.anchor.tag}</span> } : {})}
        title={level === 'micro' ? item.micro_action : item.title}
        note={level === 'micro' ? item.title : t.micro(item.micro_action)}
        check={{ checked: false, onChange: () => mark(item, level) }}
        onOpen={() => onEdit(item)}
      />
    );
  };

  const micro = now !== null && (quick || size(now) === 'micro');
  const quiet = {
    won: [t.won, t.wonNote], clear: [t.clear, t.clearNote], rest: [t.resting, t.restingNote], empty: [t.empty, t.emptyNote],
  } as const;

  const closingHead = closing === 'form' && night && (
    <div className="closing-head">
      <h2 ref={heading} tabIndex={-1}>{es.closing.title}</h2>
      <p className="note">{night === today ? es.closing.note : es.closing.noteFor(longDate(night))}</p>
    </div>
  );
  const words = () => {
    if (closing === 'closed')
      return (
        <>
          <h2 ref={heading} tabIndex={-1}>{es.closing.closed}</h2>
          <p>{es.closing.closedNote}</p>
          {nightDay?.mood != null && <p className="note">{es.closing.summary(es.closing.moods[nightDay.mood - 1] ?? '', nightDay.closing_energy)}</p>}
          {toward}
          <div className="actions">
            <Button kind="text" onPress={() => setEvening('form')}>{es.closing.edit}</Button>
            <Button kind="text" onPress={() => setEvening('away')}>{es.closing.seeDay}</Button>
            {onExport && night && <Button kind="text" onPress={() => onExport(night)}>{es.connectors.markdown.export}</Button>}
          </div>
        </>
      );
    if (now)
      return (
        <>
          <div className="focus-title">
            <h2 ref={heading} tabIndex={-1}>{micro ? now.micro_action : now.title}</h2>
            <Button kind="text" icon={<EditIcon />} label={`${es.editor.editTitle}: ${now.title}`} onPress={() => onEdit(now)} />
          </div>
          <p className="note">{micro ? t.partOf(now.title) : t.micro(now.micro_action)}</p>
          {now.id === mission?.id && <p className="note">{es.mission.isMission}</p>}
          {anchors.has(now.id) && <p className="anchor"><AnchorIcon />{es.today.anchor.tag}</p>}
          <Button kind="primary" wide onPress={() => { touch('on'); mark(now, micro ? 'micro' : 'full'); }}>{t.done}</Button>
          {/* La promesa de la app a la vista: un botón suave, sin competir con «Hecho». */}
          {!micro && <Button wide onPress={() => setSmall([...small, now.id])}>{t.small}</Button>}
          {micro && timer && <Button wide onPress={() => onTimer(now)}>{timer === 'running' ? t.running : t.timer}</Button>}
          <div className="actions">
            {view.next.length + view.folded.length > 0 && (
              <Button kind="text" onPress={() => setSkipped([...skipped.filter((id) => id !== now.id), now.id])}>{t.other}</Button>
            )}
            {logsToday.length === 0 && (
              <Button kind="text" onPress={() => { setRest(true); notify(t.rested, () => setRest(false)); }}>{t.rest}</Button>
            )}
          </div>
        </>
      );
    if (view.phase === 'open') return null;
    if (left)
      return (
        <>
          <h2 ref={heading} tabIndex={-1}>{t.left(left.title)}</h2>
          <p className="note">{t.leftNote}</p>
          <Button kind="primary" wide onPress={() => setGoal(logsToday.length + 1)}>{t.leftGo}</Button>
          <Button wide onPress={() => onEnough(true)}>{t.enough}</Button>
          {toward}
        </>
      );
    return (
      <>
        <h2 ref={heading} tabIndex={-1}>{quiet[view.phase][0]}</h2>
        <p className="note">{quiet[view.phase][1]}</p>
        {toward}
        <div className="actions">
          {view.phase === 'won' && <Button onPress={() => { onEnough(false); setGoal(logsToday.length + 1); }}>{t.more}</Button>}
          {view.phase === 'rest' && <Button onPress={() => setRest(false)}>{t.unrest}</Button>}
          {(view.phase === 'clear' || view.phase === 'empty') && <Button onPress={onAdd}>{es.add}</Button>}
        </div>
      </>
    );
  };

  return (
    <main>
      {style === 'companion' && (
        <Scene id={scene} lit={lit} time={time} cheer={cheer}>
          <Pet className="companion-figure" onCry={setCrying} energy={trying?.energy ?? energy} {...figure} cheer={cheer} size={96} {...(feel.face === undefined ? {} : { face: feel.face })} {...(feel.droop === undefined ? {} : { droop: feel.droop })} />
          {party > 0 && <Petals key={party} />}
          {news.length > 0 && !closing && (
            <button type="button" className="bubble" onClick={onDress}>
              <strong>{es.companion.news}</strong>
              <span>{news.length === 1 ? es.companion.pieces[news[0]!.id] : es.companion.newsMany(news.length)}</span>
            </button>
          )}
          {active.has('coach') && !crying && (news.length === 0 || closing) && <p className="bubble" data-thought>{pickOfDay(THOUGHTS[momentOf(time)], today)}</p>}
        </Scene>
      )}
      <div className="page" data-grid ref={board}>
      <section className="focus" data-block="mint" data-phase={closing ?? view.phase}>
        {line && <p className="coach">{line}</p>}
        {closingHead || words()}
      </section>

      {closing === 'form' && night && (
        <section>
          <Closing key={night} night={night} day={nightDay} onDone={() => setEvening('auto')} onLater={() => setEvening('away')} onFeel={setFeel} style={style} />
        </section>
      )}

      {/* El regalo va justo debajo de lo hecho, para que se vea sin deslizar. Lo demás espera debajo de la batería. */}
      {nudge === 'gift' && card}
      {/* De noche, primero el hábito y aquí el cierre. Lo de los datos sensibles se pregunta al abrirlo. */}
      {!closing && night !== null && (
        <section>
          <ul className="group">
            <Row title={es.closing.title} note={night === today ? es.closing.rowNote : es.closing.noteFor(longDate(night))} {...(closed ? { value: es.closing.rowDone } : {})} onOpen={() => { setEvening('form'); scrollTo(0, 0); }} />
          </ul>
        </section>
      )}
      {/* La batería siempre a la vista: es lo que acomoda el día, y lo que devuelve lo que pasó a otro. */}
      {!closing && !rested && (
        <section data-block="honey">
          <h2>{t.energy}</h2>
          <Battery key={reset} label={t.energy} value={day?.energy ?? null} at={data.shift.level}
            onFeel={(level) => {
              if (level !== null) setDraft(null); // volvió a moverla: lo soltado antes ya no vale
              setFeel(level === null ? {} : { face: Math.min(5, 2 + Math.floor(level / 25)), droop: Math.max(0, 1 - level / 50), energy: energyOf(level), level });
            }}
            onPick={(value, _done, level) => {
              // Si nada cambia de día, se guarda de una. Si algo pasa o vuelve, primero se muestra.
              if (!same(movesFor({ energy: value, level }))) setDraft({ energy: value, level });
              else if (value !== day?.energy || level !== data.shift.level) charge(value, level);
              else setDraft(null);
            }} />
          {trying && !(same(preview) && !draft) && (
            <Frontier today={today} items={data.items} logs={data.logs} anchors={anchors} stood={stood} moves={preview}
              onConfirm={draft ? () => {
                setFeel({});
                board.current?.querySelector<HTMLInputElement>('.battery input')?.focus(); // el botón desaparece
                charge(draft.energy, draft.level);
              } : undefined}
              onCancel={() => { setDraft(null); setFeel({}); setReset((n) => n + 1); }} />
          )}
        </section>
      )}
      {nudge !== 'gift' && card}

      {!closing && (
        <>
          {missionShown && (
            <MissionRow mission={mission} done={missionDone} onPick={onMission}
              onOpen={() => { if (mission) onEdit(mission); }}
              onCheck={() => { if (mission) { if (missionDone) run(() => repo.unmark(mission.id, today)); else mark(mission, 'full'); } }} />
          )}
          {next.length > 0 && (
            <section>
              <h2 className="quiet-head">{t.next}</h2>
              <ul className="group">{next.map(offer)}</ul>
            </section>
          )}
          {(view.phase === 'open' || left) && others.length > 0 && (
            <section>
              {open && <ul className="group">{others.map(offer)}</ul>}
              <Button kind="text" onPress={() => setOpen(!open)}>{open ? t.fold : t.folded(others.length)}</Button>
            </section>
          )}
          {stood.length > 0 && !rested && !draft && <Moved today={today} items={data.items} logs={data.logs} moves={stood} onKeep={(item) => run(() => repo.keepToday(item.id, today))} />}
          {active.has('inbox') && (
            <section>
              <ul className="group"><Row title={es.inbox.title} {...(data.notes.length ? { value: String(data.notes.length) } : {})} onOpen={onInbox} /></ul>
            </section>
          )}
        </>
      )}

      {doneItems.length > 0 && closing !== 'form' && (
        <section>
          <h2 className="quiet-head">{t.doneList}</h2>
          <ul className="group">
            {doneItems.map((item) => (
              <Row key={item.id} title={item.title}
                check={{ checked: true, fresh: item.id === fresh, onChange: () => run(() => repo.unmark(item.id, today)) }}
                onOpen={() => onEdit(item)} />
            ))}
          </ul>
        </section>
      )}
      {!STORE && rate && <RateCard today={today} onRate={onRate} />}
      </div>
    </main>
  );
}
