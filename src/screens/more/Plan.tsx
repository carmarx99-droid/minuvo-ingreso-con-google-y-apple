import { useEffect, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import { STORE } from '../../config/store.ts';
import { MANAGE_URL } from '../../config/plans.ts';
import { account, useAccount } from '../../data/account.ts';
import { count } from '../../data/count.ts';
import type { AppData } from '../../data/hooks.ts';
import { launch } from '../../data/launch.ts';
import { clock, repo } from '../../data/store.ts';
import { activeDates, BUILT, FREE, levelOf, localDateOf, TABS, type LocalDate, type Plan as PlanData, type Term } from '../../domain/index.ts';
import { es, plainDate } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { Field } from '../../ui/Field.tsx';
import { Prizes, TermPicker } from '../../ui/Prizes.tsx';
import { Row } from '../../ui/Row.tsx';
import { CalendarIcon, GroupIcon, SproutIcon } from '../../ui/icons.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import { LastDays, lastDays } from '../progress/Preview.tsx';
import { useShell } from '../shared.ts';
import { Buy, FounderSoon, Guarantee, PlanCards, Renewal, useBilling } from './Offers.tsx';
import { Shop, Subscription } from './Shop.tsx';
import { useTask } from './task.ts';

const t = es.plan;
const day = (at: string) => plainDate(localDateOf(at, clock.timeZone), clock.today());

/** Una línea que dice cómo está la compra. */
function status({ source, kind, state, valid_until, renews_at }: PlanData, plus: boolean): string {
  if (state === 'revoked') return source === 'manual' ? t.closed : t.refunded;
  if (!plus) return t.ended;
  if (valid_until === null) return t.forever;
  if (kind === 'one_time') return t.until(day(valid_until));
  if (state === 'canceled') return t.canceled(day(valid_until));
  return state === 'past_due' || !renews_at ? t.pastDue(day(valid_until)) : t.renews(day(renews_at));
}

/** Un año de muestra, para ver lo que se abre antes de leerlo. No son datos de la persona, y lo dice. */
function YearSample() {
  return (
    <figure className="year-sample">
      <div aria-hidden="true">{Array.from({ length: 78 }, (_, i) => <i key={i} data-l={(i * 7 + Math.floor(i / 9) * 3) % 6} />)}</div>
      <figcaption className="note">{t.sample}</figcaption>
    </figure>
  );
}

/** Los beneficios que se leen primero. El de la semana sobra cuando ya se ve la propia. */
const BEST = [[t.best.week, CalendarIcon], [t.best.goals, SproutIcon], [t.best.rooms, GroupIcon]] as const;

/** Lo primero: su propia semana, con lo que de verdad hizo. */
function MyWeek({ dates }: { dates: ReadonlySet<LocalDate> }) {
  const week = lastDays(clock.today());
  const done = week.filter((d) => dates.has(d)).length;
  return (
    <section data-block="deep" className="my-week">
      <h2>{t.week}</h2>
      <LastDays week={week} dates={dates} />
      <p className="note">{t.weekNote(done)}</p>
    </section>
  );
}

/** Los retos del Modo Estricto por lo que dejan: cada tamaño de Brote se toca y cuenta sus premios. */
function Challenges({ data: { look, style, usual }, onStrict }: { data: AppData; onStrict: (() => void) | null }) {
  const [days, setDays] = useState<Term>(90);
  const pet = (usual ?? style) === 'companion';
  const p = estricto.prizes;
  return (
    <section className="challenges">
      <h2>{pet ? p.plan : p.planText}</h2>
      <p className="note">{p.planNote}</p>
      <TermPicker label={estricto.name} value={days} onChange={setDays} look={look} pet={pet} />
      <Prizes days={days} look={look} pet={pet} />
      {onStrict && <Button wide onPress={onStrict}>{p.sign}</Button>}
    </section>
  );
}

/** Por qué se abrió: cambia solo el encabezado. */
export type Why = keyof typeof t.why;

export function Plan({ data, why, onAccount, onStrict }: { data: AppData; why?: Why | null; onAccount: () => void; onStrict: () => void }) {
  const { plan, plus, giftUntil, modules, logs } = data;
  const { notify, run } = useShell();
  const { user, busy } = useAccount();
  const [other, setOther] = useState(false);
  const [all, setAll] = useState(false);
  /** Quien tocó un camino o una sala lee primero sobre eso; los demás, sobre su semana. */
  const mine = why !== 'path' && why !== 'room';
  /** Ya salió a pagar: lo que sigue queda a la vista, sin buscarlo al final. */
  const [went, setWent] = useState(false);
  const [billing, setBilling] = useBilling();
  const { owner } = launch.use();
  useEffect(() => { if (!plus) count('saw_plus'); }, [plus]);
  /** Plus abre los módulos, pero la persona sigue eligiendo cuáles ve: aquí los enciende todos de una vez. */
  const showAll = () => run(async () => {
    await repo.setProfile({ modules: { level: 'full', changes: {} } });
    notify(t.allShown, () => run(() => repo.setProfile({ modules })));
  });
  /** Si ya está, lo dice la app entera, con «Mostrar todo» a mano. */
  const check = async () => { if (!(await account.checkPlan())) notify(t.none); };
  return (
    <main className="page" data-grid>
      {plan && (
        <section>
          {plus && <h2>{t.have}</h2>}
          <p>{status(plan, plus)}</p>
          {STORE ? <Subscription plan={plan} /> : plan.source === 'hotmart' && plan.kind === 'subscription' && <Link to={MANAGE_URL}>{t.manage}</Link>}
        </section>
      )}
      {plus && levelOf(modules) !== 'full' && (
        <section>
          <p>{t.all}</p>
          <Button kind="primary" wide onPress={showAll}>{t.showAll}</Button>
          <p className="note">{t.allNote}</p>
        </section>
      )}
      {plus && <Challenges data={data} onStrict={onStrict} />}
      {!plus && (
        <>
          {mine && <MyWeek dates={activeDates(logs)} />}
          {/* Después los beneficios, el precio y el botón; la lista completa, a un toque. */}
          <section aria-label={t.opens}>
            {giftUntil && <p className="note">{giftUntil === clock.today() ? t.giftLast : t.giftUntil(plainDate(giftUntil, clock.today()))}</p>}
            {why ? <><h2>{t.why[why][0]}</h2><p>{t.why[why][1]}</p></> : null}
            <ul className="plus-best" data-short={mine || undefined}>
              {BEST.slice(mine ? 1 : 0).map(([[title, note], Icon]) => <li key={title}><Icon /><span><strong>{title}</strong>{!mine && <span className="note">{note}</span>}</span></li>)}
            </ul>
          </section>
          {STORE ? <Shop onAccount={onAccount} /> : <section>
            <PlanCards value={billing} onChange={setBilling} />
            <Buy plan={billing} onGo={() => setWent(true)} />
            <Guarantee />
            <FounderSoon />
            {went && (
              <div className="card" role="status">
                <h2>{t.went}</h2>
                <p>{user ? t.wentIn : t.wentOut}</p>
                <Button wide disabled={busy} onPress={user ? () => { void check(); } : onAccount}>{user ? (busy ? t.checking : t.check) : t.enter}</Button>
                {user && <Button kind="text" onPress={() => setOther(true)}>{t.other}</Button>}
              </div>
            )}
            <Renewal plan={billing} after={user ? t.buyNote(user.email) : t.buyAny} />
          </section>}
          <Challenges data={data} onStrict={null} />
          <section>
            <p>{t.free}</p>
            <Button kind="text" expanded={all} onPress={() => setAll(!all)}>{all ? t.lessList : t.fullList}</Button>
            {all && (
              <>
                <YearSample />
                <div className="plus-groups">
                  {t.groups.map(([title, rows]) => (
                    <div key={title}>
                      <h2 className="quiet-head">{title}</h2>
                      <ul aria-label={title}>{rows.map(([text]) => <li key={text}>{text}</li>)}</ul>
                    </div>
                  ))}
                </div>
              </>
            )}
            {all && TABS.map((tab) => {
              const list = BUILT.filter((m) => m.tab === tab && !FREE.has(m.id));
              return list.length > 0 && <ul key={tab} className="group" aria-label={es.tabs[tab]}>{list.map((m) => <Row key={m.id} title={es.modules[m.id][0]} note={es.modules[m.id][1]} />)}</ul>;
            })}
          </section>
          <section>
            {!STORE && !went && (
              <>
                <h2 className="quiet-head">{t.bought}</h2>
                <ul className="group">
                  {user ? (
                    <>
                      <Row title={busy ? t.checking : t.check} onOpen={() => { void check(); }} />
                      <Row title={t.other} onOpen={() => setOther(true)} />
                    </>
                  ) : <Row title={t.enter} onOpen={onAccount} />}
                </ul>
              </>
            )}
            <p className="note">{t.lockedNote}</p>
          </section>
          {owner.email && <p className="note">{t.behind(APP_NAME, owner.city)} <a href={`mailto:${owner.email}`}>{owner.email}</a>.</p>}
        </>
      )}
      <Sheet open={other} title={t.otherTitle} onClose={() => setOther(false)}>
        {user && <OtherEmail mine={user.email} onDone={() => { setOther(false); notify(t.joined); }} />}
      </Sheet>
    </main>
  );
}

/** Sale de la app. En el iPhone instalado se abre encima y se vuelve con «Listo». */
function Link({ to, children }: { to: string; children: string }) {
  return <a className="btn" data-kind="plain" data-wide href={to} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function OtherEmail({ mine, onDone }: { mine: string; onDone: () => void }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const { busy, error, setError, go } = useTask();
  const send = () => {
    const to = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(to)) return setError(es.account.emailWrong);
    if (to === mine.toLowerCase()) return setError(t.same);
    go(async () => { await account.provePurchase(to); setSent(to); });
  };
  const join = () => {
    if (!sent) return;
    if (!code.includes('token') && code.replace(/\D/g, '').length < 6) return setError(es.account.codeMissing);
    go(async () => { if (await account.takePurchase(sent, code)) onDone(); else setError(t.noPurchase); });
  };
  return sent ? (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); join(); }}>
      <p>{es.account.codeNote(sent)}</p>
      <Field key="code" label={es.account.code} inputMode="numeric" autoComplete="one-time-code" value={code} onChange={setCode} enterKeyHint="go" hint={es.account.codeSpam} {...(error ? { error } : {})} />
      <Button kind="primary" wide submit disabled={busy}>{busy ? t.checking : t.join}</Button>
      <Button kind="text" disabled={busy} onPress={() => { setSent(null); setCode(''); setError(null); }}>{es.account.otherEmail}</Button>
    </form>
  ) : (
    <form className="form" noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
      <p>{t.otherNote}</p>
      <Field key="email" label={t.otherEmail} type="email" placeholder={es.account.emailExample} value={email} onChange={setEmail} maxLength={200} enterKeyHint="send" {...(error ? { error } : {})} />
      <Button kind="primary" wide submit disabled={busy}>{busy ? es.account.sending : es.account.send}</Button>
    </form>
  );
}
