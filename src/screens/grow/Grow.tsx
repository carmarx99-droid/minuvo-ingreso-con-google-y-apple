import { useState } from 'react';
import type { AnyPath, AppData } from '../../data/hooks.ts';
import {
  addDays, BATCH, daysBetween, dueCards, flowersOf, mayStart, minutesFor, pathView, POSTCARDS, questsDone, sortPaths,
  type LocalDate, type Postcard, type Quest, type QuestId, type Style,
} from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { CheckIcon, MailIcon } from '../../ui/icons.tsx';
import { Petals } from '../../ui/Petals.tsx';
import { PostcardArt } from '../../ui/postcards.tsx';
import { Row } from '../../ui/Row.tsx';
import { useRise } from '../../ui/useRise.ts';
import { RecapBanner } from '../recap/Recap.tsx';
import { Garden, type Bloom } from './Garden.tsx';
import { PathCard, pathKey } from './PathCard.tsx';
import { Sample } from './Sample.tsx';
import { Seed } from './Seed.tsx';

export type GrowPage = 'path' | 'review' | 'cards' | 'postcards' | 'anki' | 'recap';
export interface GrowProps {
  today: LocalDate;
  data: AppData;
  style: Style;
  quests: Quest[];
  onPath: (path: AnyPath) => void;
  onNewPath: () => void;
  onNewCards: () => void;
  onPage: (page: GrowPage) => void;
  onPostcard: (postcard: Postcard) => void;
  onQuest: (id: QuestId) => void;
  onPlan: () => void;
  onFlower: (flower: Bloom) => void;
}

/** La pestaña Crecer. Muestra solo los módulos encendidos. */
export function Grow({ today, data, style, quests, onPath, onNewPath, onNewCards, onPage, onPostcard, onQuest, onPlan, onFlower }: GrowProps) {
  const flowers = flowersOf(data.paths, data.pathSteps, today);
  const { active } = data;
  const fresh = active.has('postcards') ? data.postcards.find((p) => !p.seen) : undefined;
  return (
    <main className="page" data-grid>
      {fresh && (
        <section>
          <div className="card mail">
            <MailIcon />
            <p>{style === 'companion' ? es.postcards.brought(data.look.name || es.companion.defaultName) : es.postcards.arrived}</p>
            <Button onPress={() => onPostcard(fresh)}>{es.postcards.open}</Button>
          </div>
        </section>
      )}
      {/* Con flores, el jardín recibe; vacío, espera abajo. */}
      {active.has('paths') && flowers.length > 0 && <Garden flowers={flowers} onOpen={onFlower} />}
      {active.has('paths') && <Paths today={today} data={data} onPath={onPath} onNew={onNewPath} onPlan={onPlan} />}
      {active.has('recap') && <RecapBanner today={today} data={data} onOpen={() => onPage('recap')} />}
      {active.has('paths') && flowers.length === 0 && <Garden flowers={flowers} onOpen={onFlower} />}
      {active.has('review') && <Review today={today} data={data} onPage={onPage} onNew={onNewCards} />}
      {active.has('postcards') && <Travel today={today} data={data} quests={quests} onPage={onPage} onPostcard={onPostcard} onQuest={onQuest} />}
    </main>
  );
}

/** Primero lo de la persona: su camino en marcha, o la pregunta para sembrar uno. Los ejemplos esperan cerrados. */
function Paths({ today, data, onPath, onNew, onPlan }: { today: LocalDate; data: AppData; onPath: GrowProps['onPath']; onNew: () => void; onPlan: () => void }) {
  const t = es.paths;
  const [more, setMore] = useState(false);
  const [examples, setExamples] = useState(false);
  const { active, rest } = sortPaths(data.paths, data.pathSteps, today);
  const [first, ...others] = active;
  const bloomed = rest.filter((p) => p.id !== null && pathView(p, data.pathSteps, today).finished);
  // Los terminados viven en el jardín.
  const own = rest.filter((p) => p.id !== null && !bloomed.includes(p)), untouched = rest.filter((p) => p.id === null);
  const free = mayStart(active, null, data.locked);
  const party = useRise(bloomed.length);
  const value = (p: AnyPath) => {
    const view = pathView(p, data.pathSteps, today);
    if (p.started_on === null) return view.count ? t.count(view.count, view.steps.length) : t.startValue;
    return view.next ? t.day(view.next.day, view.steps.length) : t.count(view.count, view.steps.length);
  };
  const row = (p: AnyPath) => <Row key={pathKey(p)} title={p.name} {...(p.id === null ? { note: p.note } : {})} value={value(p)} onOpen={() => onPath(p)} />;
  return (
    <section className="trail-box">
      <h2 className="quiet-head">{t.title}</h2>
      {party > 0 && <Petals key={party} />}
      {first?.id && <PathCard key={first.id} path={{ ...first, id: first.id }} data={data} today={today} onOpen={() => onPath(first)} />}
      {free && (!first || more) && <Seed data={data} today={today} more={first !== undefined} onSown={() => setMore(false)} />}
      <ul className="group">
        {/* Los que quedaron de cuando había Plus esperan aquí, con todo lo suyo. */}
        {others.map((p) => (data.locked ? <Row key={pathKey(p)} title={p.name} value={es.plan.title} onOpen={onPlan} /> : row(p)))}
        {own.map(row)}
        {free && first && !more && <Row title={t.seed.askMore} onOpen={() => setMore(true)} />}
        {free ? <Row title={t.create} note={t.createNote} onOpen={onNew} /> : <Row title={t.moreTitle} value={es.plan.title} onOpen={onPlan} />}
        {untouched.length > 0 && <Row title={t.examples} onOpen={() => setExamples(!examples)} expanded={examples}><p className="note">{t.examplesNote}</p></Row>}
      </ul>
      {examples && <ul className="group seed-in" aria-label={t.examplesLabel}>{untouched.map(row)}</ul>}
    </section>
  );
}

function Review({ today, data: { active, cards, reviews }, onPage, onNew }: { today: LocalDate; data: AppData; onPage: GrowProps['onPage']; onNew: () => void }) {
  const t = es.review;
  const due = Math.min(BATCH, dueCards(cards, new Set(reviews.filter((r) => r.local_date === today).map((r) => r.card_id)), today).length);
  const next = cards.reduce((min, c) => (c.due_on < min ? c.due_on : min), addDays(today, 999));
  return (
    <section>
      <h2 className="quiet-head">{t.title}</h2>
      {cards.length === 0 && <Sample />}
      <ul className="group">
        {due > 0 && <Row title={t.due(due)} value={t.time(minutesFor(due))} onOpen={() => onPage('review')} />}
        {cards.length > 0 && due === 0 && <Row title={t.none} note={t.next(t.in(daysBetween(today, next)))} />}
        {cards.length > 0 && <Row title={t.cards} value={String(cards.length)} onOpen={() => onPage('cards')} />}
        {cards.length === 0 && <Row title={t.add} onOpen={onNew} />}
        {cards.length === 0 && active.has('connectors') && <Row title={es.connectors.anki.bring} note={es.connectors.anki.from} onOpen={() => onPage('anki')} />}
      </ul>
    </section>
  );
}

/** Misiones y postales viven aquí, no en Hoy: son un extra, no otra lista de pendientes. */
function Travel({ today, data, quests, onPage, onPostcard, onQuest }: Pick<GrowProps, 'today' | 'data' | 'quests' | 'onPage' | 'onPostcard' | 'onQuest'>) {
  const t = es.quests;
  const { postcards } = data;
  const rested = data.days.some((d) => d.local_date === today && d.rested);
  const got = postcards.some((p) => p.dates.includes(today));
  return (
    <section>
      <div className="head-line">
        <h2 className="quiet-head">{es.postcards.title}</h2>
        {quests.length > 0 && <span className="note">{t.count(quests.filter((q) => q.done).length, quests.length)}</span>}
      </div>
      {rested ? <p className="note">{t.rested}</p> : quests.length > 0 && (
        <ul className="group" aria-label={t.title}>
          {quests.map((q) => (
            <Row key={q.id} icon={<i className="mark" data-on={q.done || undefined}>{q.done && <CheckIcon />}</i>} title={t.names[q.id](q.goal)}
              {...(q.id === 'closing' && !q.done ? { note: t.from(data.closingFrom) } : {})}
              value={q.done ? t.done : q.goal > 1 ? t.count(q.have, q.goal) : ''} {...(q.done ? {} : { onOpen: () => onQuest(q.id) })} />
          ))}
        </ul>
      )}
      {quests.length > 0 && <p className="note">{got && questsDone(quests) ? t.complete : t.note}</p>}
      <div className="album">
        {postcards.slice(0, 2).map((p) => <Thumb key={p.id} postcard={p} onOpen={() => onPostcard(p)} />)}
        {postcards.length < POSTCARDS.length && <span className="album-next">{postcards.length ? es.postcards.next : es.postcards.first}</span>}
      </div>
      {postcards.length > 2 && <Button kind="text" onPress={() => onPage('postcards')}>{es.postcards.all(postcards.length)}</Button>}
    </section>
  );
}

export const Thumb = ({ postcard, onOpen }: { postcard: Postcard; onOpen: () => void }) => (
  <button type="button" className="album-card" onClick={onOpen}>
    <PostcardArt id={postcard.postcard} />
    <span>{es.postcards.places[postcard.postcard][0]}</span>
    {!postcard.seen && <span className="album-fresh">{es.postcards.fresh}</span>}
  </button>
);
