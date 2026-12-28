import { useMemo, useState } from 'react';
import { v4 } from 'uuid';
import { QUESTIONS } from '../../content/questions.ts';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { indexPast, lastPromise, NEXT_QUESTION, QUESTIONS_MAX, reviewWeek, weekView, type LocalDate, type ReviewQuestion, type WeeklyReview, type WeekView } from '../../domain/index.ts';
import { dateRange, es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { CloseIcon, UpIcon } from '../../ui/icons.tsx';
import { Row } from '../../ui/Row.tsx';
import { AskSensitive } from '../legal/Agree.tsx';
import { useShell } from '../shared.ts';
import { weekDocument, weekFacts } from './connectors/documents.ts';
import { ExportButtons } from './connectors/Markdown.tsx';

const t = es.weekly;

/** Módulo «Revisión semanal»: los números primero, después una pregunta a la vez. */
export function Weekly({ today, data, onCustomize }: { today: LocalDate; data: AppData; onCustomize: () => void }) {
  const { notify, run } = useShell();
  const due = reviewWeek(today, data.reviewDay);
  const [week, setWeek] = useState(due);
  /** null: la portada. Si no, qué pregunta se está respondiendo. */
  const [at, setAt] = useState<number | null>(null);
  const [tried, setTried] = useState(false);
  const index = useMemo(() => indexPast(data), [data]);
  const view = useMemo(() => weekView(data, index, week, today), [data, index, week, today]);
  const review = data.weekly.find((r) => r.week === week);
  const promise = lastPromise(data.weekly, week);
  const past = data.weekly.filter((r) => r.week !== week);
  const answers = review?.answers ?? [];
  const written = answers.some((a) => a.text.trim());
  const go = (n: number | null) => { setAt(n); setTried(false); scrollTo(0, 0); };

  if (at !== null) {
    const question = data.questions[at]!;
    const last = at === data.questions.length - 1;
    const finish = () => run(async () => {
      if (!(await repo.closeReview(week))) return setTried(true);
      go(null);
      notify(t.saved);
    });
    return (
      <main className="page story">
        <div className="story-bars" aria-hidden="true">{data.questions.map((q, i) => <i key={q.id} data-on={i <= at || undefined} />)}</div>
        <p className="note" role="status">{t.at(at + 1, data.questions.length)}</p>
        <AskSensitive>
          <Answer key={question.id} question={question} view={view} active={data.active} week={week} answers={answers} questions={data.questions} missing={tried} />
          <div className="story-go">
            <Button kind="primary" wide onPress={() => (last ? finish() : go(at + 1))}>{last ? t.finish : t.next}</Button>
            <Button kind="text" onPress={() => go(at === 0 ? null : at - 1)}>{t.prev}</Button>
          </div>
        </AskSensitive>
      </main>
    );
  }

  const closed = review?.closed_at != null;
  return (
    <main className="page">
      <section>
        <h2>{dateRange(view.from, view.to)}</h2>
        {!closed && <p className="note">{t.intro}</p>}
        <div className="card">
          <h3>{t.numbers}</h3>
          <Numbers view={view} active={data.active} />
        </div>
        {promise && (
          <div className="card">
            <h3>{t.promise}</h3>
            <p className="answer-text">{promise.text}</p>
          </div>
        )}
        {!closed && <Button kind="primary" wide onPress={() => go(written ? Math.max(0, data.questions.findIndex((q) => !answers.find((a) => a.id === q.id)?.text.trim())) : 0)}>{written ? t.resume : t.start}</Button>}
      </section>
      {closed && (
        <section>
          <div className="card">
            {answers.filter((a) => a.text.trim()).map((a) => (
              <div key={a.id}>
                <h3>{a.question}</h3>
                <p className="answer-text">{a.text}</p>
              </div>
            ))}
          </div>
          <Button kind="text" onPress={() => go(0)}>{t.edit}</Button>
          {data.active.has('connectors') && <ExportButtons quiet doc={weekDocument(data, week, today)} notion={data.connectors.links.notion === 'on'} />}
        </section>
      )}
      <Button kind="text" onPress={onCustomize}>{t.customize}</Button>
      {(past.length > 0 || week !== due) && (
        <section>
          <h2 className="quiet-head">{t.past}</h2>
          <ul className="group">
            {week !== due && !past.some((r) => r.week === due) && <Row title={rangeOf(due)} value={t.ready} onOpen={() => { setWeek(due); go(null); }} />}
            {past.map((r) => <Row key={r.week} title={rangeOf(r.week)} {...(r.closed_at === null ? { value: t.resume } : {})} onOpen={() => { setWeek(r.week); go(null); }} />)}
          </ul>
        </section>
      )}
    </main>
  );
}
const rangeOf = (week: LocalDate) => {
  const end = new Date(Date.parse(`${week}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);
  return dateRange(week, end);
};

function Numbers({ view, active }: { view: WeekView; active: AppData['active'] }) {
  const rows = weekFacts(view, active);
  if (rows.length === 0) return <p className="note">{t.noNumbers}</p>;
  return <dl className="days-text">{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
}

/** Se guarda mientras escribe: salir a la mitad no pierde nada. */
function Answer({ question, view, active, week, answers, questions, missing }: {
  question: ReviewQuestion; view: WeekView; active: AppData['active']; week: LocalDate; answers: WeeklyReview['answers']; questions: ReviewQuestion[]; missing: boolean;
}) {
  const { run } = useShell();
  const [text, setText] = useState(answers.find((a) => a.id === question.id)?.text ?? '');
  const good = question.id === 'good' && active.has('closing') ? view.good.slice(0, 4) : [];
  const { tight } = view;
  return (
    <section>
      {good.length > 0 && (
        <div className="card">
          <h3>{t.yourGood}</h3>
          <ul className="good">{good.map((g, i) => <li key={i}>{g.text}</li>)}</ul>
        </div>
      )}
      {question.id === NEXT_QUESTION && tight && <p className="note">{es.week.tightNote(tight.habit.title, tight.habit.micro_action)}</p>}
      <div className="question">
        <Field label={question.text} placeholder={t.placeholder} multiline rows={6} value={text} maxLength={2000}
          onChange={(value) => {
            setText(value);
            run(() => repo.answerReview(week, { id: question.id, question: question.text, text: value }, questions.map((q) => q.id)));
          }}
          {...(missing ? { error: t.missing } : {})} />
      </div>
    </section>
  );
}

const WEEK = [1, 2, 3, 4, 5, 6, 0];
/** Contenido de la hoja: qué día y con qué preguntas. App la monta de nuevo cada vez que se abre. */
export function ReviewEditor({ data, onClose }: { data: AppData; onClose: () => void }) {
  const { notify, run } = useShell();
  const [day, setDay] = useState(data.reviewDay);
  const [list, setList] = useState(data.questions);
  const [tried, setTried] = useState(false);
  const written = list.filter((q) => q.text.trim());
  const same = JSON.stringify(list) === JSON.stringify(QUESTIONS);
  const save = () => {
    setTried(true);
    if (written.length === 0) return;
    run(async () => {
      const tidy = written.map((q) => ({ id: q.id, text: q.text.trim() }));
      await repo.setProfile({ review_day: day, review_questions: JSON.stringify(tidy) === JSON.stringify(QUESTIONS) ? null : tidy });
      onClose();
      notify(t.savedQuestions);
    });
  };
  return (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); save(); }}>
      <div className="field">
        <label htmlFor="review-day">{t.day}</label>
        <select id="review-day" className="field-input" value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {WEEK.map((d) => <option key={d} value={d}>{es.weekdays[d]}</option>)}
        </select>
      </div>
      <div className="field">
        <span className="field-name">{t.questions}</span>
        <ol className="step-list">
          {list.map((q, i) => (
            <li key={q.id} className="card step">
              <span className="step-tools">
                {i > 0 && <Button kind="text" icon={<UpIcon />} label={t.up(i + 1)} onPress={() => setList(list.toSpliced(i - 1, 2, q, list[i - 1]!))} />}
                {list.length > 1 && <Button kind="text" icon={<CloseIcon />} label={t.drop(i + 1)} onPress={() => setList(list.filter((x) => x !== q))} />}
              </span>
              <Field label={t.question(i + 1)} placeholder={t.questionExample} multiline rows={2} value={q.text} maxLength={140}
                onChange={(text) => setList(list.map((x) => (x.id === q.id ? { ...x, text } : x)))}
                {...(q.id === NEXT_QUESTION ? { hint: t.returns } : {})}
                {...(tried && i === 0 && written.length === 0 ? { error: t.questionMissing } : {})} />
            </li>
          ))}
        </ol>
      </div>
      {list.length < QUESTIONS_MAX && <Button kind="text" onPress={() => setList([...list, { id: v4(), text: '' }])}>{t.add}</Button>}
      {!same && <Button kind="text" onPress={() => setList(QUESTIONS)}>{t.restore}</Button>}
      <Button kind="primary" wide submit>{es.save}</Button>
    </form>
  );
}
