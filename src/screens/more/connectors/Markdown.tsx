import { useEffect, useMemo, useState } from 'react';
import { account, useAccount } from '../../../data/account.ts';
import type { Links } from '../../../data/connectors.ts';
import type { AppData } from '../../../data/hooks.ts';
import { addDays, weekStart, type LocalDate } from '../../../domain/index.ts';
import { dateRange, es, longDate } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { copyText } from '../../../ui/copyText.ts';
import { saveFile } from '../../../ui/saveFile.ts';
import { Segments } from '../../../ui/Segments.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';
import { dayDocument, exportable, noteOf, weekDocument, type Document } from './documents.ts';
import { useDoors } from './doors.ts';
import { Linked } from './Linked.tsx';

const t = es.connectors.markdown;
const n = es.connectors.notion;
const KINDS = [['week', t.week], ['day', t.day]] as const;

/** Enviar a Notion si está conectado, copiar y descargar. En las pantallas donde se escribió van discretos; aquí, completos. */
export function ExportButtons({ doc, notion, quiet, second = notion }: { doc: Document; notion: boolean; quiet?: boolean; /** Ya hay otro botón principal. */ second?: boolean }) {
  const { notify, run } = useShell();
  const { busy, error, go } = useTask();
  const send = () => go(async () => {
    const result = await account.connectors.note(noteOf(doc));
    notify(result === 'ok' ? n.sent : result === 'lost' || result === 'off' ? es.connectors.permit.lost.notion : result === 'plan' ? n.plan : n.later);
  });
  const problem = error && <p className="field-error" role="alert">{error}</p>;
  const copy = () => { void copyText(doc.text).then((ok) => notify(ok ? t.copied : t.copyFailed)); };
  const save = () => run(async () => { if (await saveFile(doc.name, doc.text, 'text/markdown')) notify(t.saved); });
  return quiet ? (
    <>
      <div className="actions">
        {notion && <Button kind="text" disabled={busy} onPress={send}>{busy ? n.sending : n.send}</Button>}
        <Button kind="text" onPress={copy}>{t.copy}</Button>
        <Button kind="text" onPress={save}>{t.save}</Button>
      </div>
      {problem}
    </>
  ) : (
    <>
      {notion && <Button kind="primary" wide disabled={busy} onPress={send}>{busy ? n.sending : n.send}</Button>}
      {problem}
      <div className="form-pair">
        <Button kind={second ? 'plain' : 'primary'} wide onPress={copy}>{t.copy}</Button>
        <Button wide onPress={save}>{t.save}</Button>
      </div>
    </>
  );
}

/** Un botón y dar permiso. Mientras el servidor no lo ofrezca, no se muestra: copiar y descargar siguen igual. */
function Notion({ links, way: { doors, waiting, enter } }: { links: Links; way: ReturnType<typeof useDoors> }) {
  if (!links.notion && !doors?.notion) return null;
  return (
    <>
      {links.notion && <Linked kinds={['notion']} links={links} />}
      {links.notion !== 'on' && doors?.notion && (
        <section>
          <Button kind="primary" wide onPress={() => enter('notion')}>{links.notion ? es.connectors.permit.again.notion : n.connect}</Button>
          <p className="note" role="status">{waiting ? es.connectors.permit.waiting : n.choose}</p>
          <p className="note">{n.what}</p>
        </section>
      )}
    </>
  );
}

/** Con Notion conectado, la última revisión semanal guardada llega sola, y sus cambios también. */
export function WeekToNotion({ data, today }: { data: AppData; today: LocalDate }) {
  const { user } = useAccount();
  const on = user !== null && data.active.has('connectors') && data.connectors.links.notion === 'on';
  const note = useMemo(() => {
    const last = on ? data.weekly.find((r) => r.closed_at !== null) : undefined;
    return last ? noteOf(weekDocument(data, last.week, today)) : null;
  }, [on, data, today]);
  const [name, title, body] = [note?.name, note?.title, note?.body];
  useEffect(() => {
    if (name === undefined || title === undefined || body === undefined) return;
    const send = () => void account.connectors.keepNoted({ name, title, body }).catch(() => undefined);
    const wait = setTimeout(send, 3000); // los números de hoy cambian con cada acción: se espera a que pare
    addEventListener('online', send);
    return () => { clearTimeout(wait); removeEventListener('online', send); };
  }, [name, title, body]);
  return null;
}

export function Markdown({ data, today }: { data: AppData; today: LocalDate }) {
  const { links } = data.connectors;
  const { user } = useAccount();
  const way = useDoors(links);
  const notion = user !== null && <Notion links={links} way={way} />;
  const { weeks, days } = exportable(data, weekStart(today));
  const [kind, setKind] = useState<'week' | 'day'>('week');
  const [picked, setPicked] = useState<Record<'week' | 'day', LocalDate | null>>({ week: null, day: null });
  const list = kind === 'week' ? weeks : days;
  const at = picked[kind] ?? list[0];
  const doc = at === undefined ? null : kind === 'week' ? weekDocument(data, at, today) : dayDocument(data, at);
  if (!weeks.length && !days.length) return <main className="page">{notion}<p className="note">{t.none}</p></main>;
  return (
    <main className="page">
      {notion}
      <section className="form">
        <Segments label={t.what} options={KINDS} value={kind} onChange={setKind} />
        {doc ? (
          <>
            <div className="field">
              <label htmlFor="export-which">{t.which}</label>
              <select id="export-which" className="field-input" value={at} onChange={(e) => setPicked({ ...picked, [kind]: e.target.value })}>
                {list.map((d) => <option key={d} value={d}>{kind === 'week' ? dateRange(d, addDays(d, 6)) : longDate(d)}</option>)}
              </select>
            </div>
            <ExportButtons doc={doc} notion={links.notion === 'on'} second={links.notion === 'on' || way.doors?.notion !== undefined} />
          </>
        ) : <p className="note">{t.none}</p>}
      </section>
      {doc && (
        <section>
          <h2 className="quiet-head">{t.preview}</h2>
          <pre className="card code" tabIndex={0} aria-label={t.preview}>{doc.text.trimEnd()}</pre>
        </section>
      )}
    </main>
  );
}
