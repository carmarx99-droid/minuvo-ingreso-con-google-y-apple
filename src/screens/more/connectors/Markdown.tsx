import { useState } from 'react';
import type { AppData } from '../../../data/hooks.ts';
import { addDays, weekStart, type LocalDate } from '../../../domain/index.ts';
import { dateRange, es, longDate } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { copyText } from '../../../ui/copyText.ts';
import { saveFile } from '../../../ui/saveFile.ts';
import { Segments } from '../../../ui/Segments.tsx';
import { useShell } from '../../shared.ts';
import { dayDocument, exportable, weekDocument, type Document } from './documents.ts';

const t = es.connectors.markdown;
const KINDS = [['week', t.week], ['day', t.day]] as const;

/** Copiar y descargar. En las pantallas donde se escribió van discretos; aquí, completos. */
export function ExportButtons({ doc, quiet }: { doc: Document; quiet?: boolean }) {
  const { notify, run } = useShell();
  const copy = () => { void copyText(doc.text).then((ok) => notify(ok ? t.copied : t.copyFailed)); };
  const save = () => run(async () => { if (await saveFile(doc.name, doc.text, 'text/markdown')) notify(t.saved); });
  return quiet ? (
    <div className="actions">
      <Button kind="text" onPress={copy}>{t.copy}</Button>
      <Button kind="text" onPress={save}>{t.save}</Button>
    </div>
  ) : (
    <div className="form-pair">
      <Button kind="primary" wide onPress={copy}>{t.copy}</Button>
      <Button wide onPress={save}>{t.save}</Button>
    </div>
  );
}

export function Markdown({ data, today }: { data: AppData; today: LocalDate }) {
  const { weeks, days } = exportable(data, weekStart(today));
  const [kind, setKind] = useState<'week' | 'day'>('week');
  const [picked, setPicked] = useState<Record<'week' | 'day', LocalDate | null>>({ week: null, day: null });
  const list = kind === 'week' ? weeks : days;
  const at = picked[kind] ?? list[0];
  const doc = at === undefined ? null : kind === 'week' ? weekDocument(data, at, today) : dayDocument(data, at);
  if (!weeks.length && !days.length) return <main className="page"><p className="note">{t.none}</p></main>;
  return (
    <main className="page">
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
            <ExportButtons doc={doc} />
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
