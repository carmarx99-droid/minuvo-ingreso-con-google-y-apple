import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { answer, BATCH, daysBetween, dueCards, parseCards, type Card, type CardAnswer, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { useShell } from '../shared.ts';

const t = es.review;
const ANSWERS = ['again', 'hard', 'good'] as const satisfies readonly CardAnswer[];

/** Una tarjeta a la vez. Cada respuesta se guarda al tocarla: salir a la mitad no pierde nada. */
export function Review({ today, data: { cards, reviews }, onDone }: { today: LocalDate; data: AppData; onDone: () => void }) {
  const { notify, run } = useShell();
  const seen = new Set(reviews.filter((r) => r.local_date === today).map((r) => r.card_id));
  const due = dueCards(cards, seen, today);
  // La tanda se fija al entrar, para que no crezca mientras se repasa.
  const [batch, setBatch] = useState(() => new Set(due.slice(0, BATCH).map((c) => c.id)));
  const [shown, setShown] = useState(false);
  const queue = due.filter((c) => batch.has(c.id));
  const card = queue[0];
  const done = batch.size - queue.length;
  const later = due.length - queue.length;

  const top = useRef<HTMLParagraphElement>(null);
  const lastCard = useRef<string | undefined>(undefined);
  const key = card ? `${card.id}${card.updated_at}` : 'fin';
  useEffect(() => {
    if (lastCard.current !== undefined && lastCard.current !== key) top.current?.focus();
    lastCard.current = key;
  }, [key]);

  if (!card)
    return (
      <main className="page">
        <section className="session">
          <p ref={top} tabIndex={-1} className="review-end">{t.finished}</p>
          <p className="note">{t.finishedNote(done)}</p>
        </section>
        <section className="session-setup">
          <Button kind="primary" wide onPress={onDone}>{t.ok}</Button>
          {later > 0 && <Button kind="text" onPress={() => setBatch(new Set(due.slice(0, BATCH).map((c) => c.id)))}>{t.more(Math.min(BATCH, later))}</Button>}
        </section>
      </main>
    );

  const give = (given: CardAnswer) => run(async () => {
    setShown(false);
    const undo = await repo.reviewCard(card.id, given, today);
    notify(t.saved, () => run(undo));
  });
  return (
    <main className="page">
      <section>
        <div className="review-progress" aria-hidden="true"><i style={{ transform: `scaleX(${done / batch.size})` }} /></div>
        <p className="note">{t.left(queue.length)}</p>
      </section>
      <section>
        <div className="flash" key={key}>
          <p ref={top} tabIndex={-1} className="flash-front">{card.front}</p>
          {shown && <p className="flash-back" role="status">{card.back}</p>}
        </div>
      </section>
      <section>
        {!shown ? <Button kind="primary" wide onPress={() => setShown(true)}>{t.show}</Button> : (
          <div className="answers" role="group" aria-label={t.answer}>
            {ANSWERS.map((a) => (
              <button key={a} type="button" className="btn answer" data-kind={a === 'good' ? 'primary' : 'plain'} onClick={() => give(a)}>
                {t[a]}<small>{a === 'again' ? t.now : t.in(daysBetween(today, answer(card, a, today).due_on))}</small>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const PAGE = 50;
/** Todas, por tema. Tocar una la edita. */
export function Cards({ today, cards, onEdit, onNew, onAnki }: { today: LocalDate; cards: Card[]; onEdit: (card: Card) => void; onNew: () => void; onAnki: (() => void) | null }) {
  const [limit, setLimit] = useState(PAGE);
  const topics = [...new Set(cards.map((c) => c.topic))].sort((a, b) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b, 'es')));
  const sorted = topics.flatMap((topic) => cards.filter((c) => c.topic === topic).sort((a, b) => (a.created_at < b.created_at ? 1 : -1)));
  const shown = sorted.slice(0, limit);
  return (
    <main className="page">
      <section className="actions">
        <Button onPress={onNew}>{t.add}</Button>
        {onAnki && <Button kind="text" onPress={onAnki}>{es.connectors.anki.both}</Button>}
      </section>
      {topics.map((topic) => {
        const list = shown.filter((c) => c.topic === topic);
        return list.length > 0 && (
          <section key={topic ?? ''}>
            {(topics.length > 1 || topic) && <h2 className="quiet-head">{topic ?? t.noTopic}</h2>}
            <ul className="group">
              {list.map((c) => <Row key={c.id} title={c.front} note={c.back} value={t.in(daysBetween(today, c.due_on))} onOpen={() => onEdit(c)} />)}
            </ul>
          </section>
        );
      })}
      {sorted.length > limit && <Button kind="text" onPress={() => setLimit(limit + PAGE)}>{t.more20(sorted.length - limit)}</Button>}
    </main>
  );
}

const KINDS = [['one', t.one], ['many', t.many]] as const;
/** Contenido de la hoja. Al agregar queda abierta, para escribir varias seguidas. */
export function CardEditor({ card, topics, onClose }: { card: Card | null; topics: string[]; onClose: () => void }) {
  const { notify, run } = useShell();
  const [kind, setKind] = useState<'one' | 'many'>('one');
  const [front, setFront] = useState(card?.front ?? '');
  const [back, setBack] = useState(card?.back ?? '');
  const [text, setText] = useState('');
  const [topic, setTopic] = useState(card?.topic ?? '');
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const many = !card && kind === 'many';
  const parsed = parseCards(text);

  const save = () => {
    setTried(true);
    const list = many ? parsed.cards : [{ front: front.trim(), back: back.trim() }];
    if (!list.length || list.some((c) => !c.front || !c.back)) return;
    run(async () => {
      if (card) {
        await repo.editCard(card.id, { front, back, topic });
        onClose();
        return notify(es.editor.saved);
      }
      const added = await repo.addCards(list, topic);
      setTried(false);
      setFront('');
      setBack('');
      setText('');
      form.current?.querySelector<HTMLElement>('input, textarea')?.focus();
      notify(t.added(added.length), added.length ? () => run(() => repo.removeCards(added.map((c) => c.id))) : undefined);
    });
  };

  return (
    <form ref={form} className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      {!card && <Segments label={t.kind} options={KINDS} value={kind} onChange={(k) => { setKind(k); setTried(false); }} />}
      {many ? (
        <>
          <Field label={t.paste} placeholder={t.pasteExample} hint={t.pasteHint} value={text} onChange={setText} multiline rows={6}
            {...(tried && parsed.cards.length === 0 ? { error: t.missing } : {})} />
          {text.trim() && <p role="status">{t.ready(parsed.cards.length, parsed.skipped)}</p>}
        </>
      ) : (
        <>
          <Field label={t.front} placeholder={t.frontExample} value={front} onChange={setFront} maxLength={300} enterKeyHint="next" />
          <Field label={t.back} placeholder={t.backExample} value={back} onChange={setBack} maxLength={500} enterKeyHint="done"
            {...(tried && !(front.trim() && back.trim()) ? { error: t.missing } : {})} />
        </>
      )}
      <Field label={t.topic} placeholder={t.topicExample} value={topic} onChange={setTopic} maxLength={40} enterKeyHint="done" />
      {topics.length > 0 && (
        <div className="actions">
          {topics.map((x) => <Button key={x} pressed={x === topic} onPress={() => setTopic(x === topic ? '' : x)}>{x}</Button>)}
        </div>
      )}
      <Button kind="primary" wide submit>{card ? es.save : es.add}</Button>
      {card && (
        <div className="actions">
          <Button kind="danger" onPress={() => run(async () => {
            await repo.removeCards([card.id]);
            onClose();
            notify(t.removed, () => run(() => repo.restoreCard(card.id)));
          })}>{es.editor.remove}</Button>
        </div>
      )}
    </form>
  );
}
