import { useRef, useState } from 'react';
import { APP_NAME } from '../../../config/brand.ts';
import type { AppData } from '../../../data/hooks.ts';
import { clock, repo } from '../../../data/store.ts';
import { readAnki, toAnki, toggleModule, TOPIC_MAX, type NewCard } from '../../../domain/index.ts';
import { es } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { Field } from '../../../ui/Field.tsx';
import { Row } from '../../../ui/Row.tsx';
import { saveFile } from '../../../ui/saveFile.ts';
import { useShell } from '../../shared.ts';

const t = es.connectors.anki;
const MAX_BYTES = 5_000_000;
const SAMPLE = 3;

/** Un CSV de Excel en Windows no siempre viene en UTF-8: sin esto, las tildes llegan rotas. */
function decode(bytes: ArrayBuffer): string {
  const [a, b] = new Uint8Array(bytes);
  if (a === 0xff && b === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (a === 0xfe && b === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

/** Todo pasa en el teléfono: el archivo no se sube a ninguna parte. */
export function Anki({ data: { active, cards, modules } }: { data: AppData }) {
  const { notify, run } = useShell();
  const picker = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<{ cards: NewCard[]; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (file: File) => {
    setFound(null);
    setError(null);
    if (file.size > MAX_BYTES) return setError(t.big);
    const read = readAnki(decode(await file.arrayBuffer()));
    if (read.cards.length) setFound(read);
    else setError(t.none);
  };
  const add = () => run(async () => {
    if (!found || busy) return;
    setBusy(true);
    try {
      const added = await repo.addCards(found.cards, topic);
      if (!active.has('review')) await repo.setProfile({ modules: toggleModule(modules, 'review') }); // para que se vean en alguna parte
      setFound(null);
      setTopic('');
      notify(es.review.added(added.length), added.length ? () => run(() => repo.removeCards(added.map((x) => x.id))) : undefined);
    } finally {
      setBusy(false);
    }
  });

  return (
    <main className="page">
      <section>
        <h2>{t.bring}</h2>
        <p className="note">{t.bringNote}</p>
        <Button kind={found ? 'plain' : 'primary'} wide onPress={() => picker.current?.click()}>{t.pick}</Button>
        {error && <p className="field-error" role="alert">{error}</p>}
        <input ref={picker} type="file" accept=".txt,.csv,.tsv,text/plain,text/csv,text/tab-separated-values" hidden aria-label={t.pick}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) load(file).catch(() => setError(t.none));
          }} />
      </section>
      {found && (
        <section className="form">
          <p role="status">{t.ready(found.cards.length, found.skipped)}</p>
          <ul className="group" aria-label={t.looks}>{found.cards.slice(0, SAMPLE).map((x, i) => <Row key={i} title={x.front} note={x.back} {...(x.topic ? { value: x.topic } : {})} />)}</ul>
          {found.cards.some((x) => !x.topic) && <Field label={t.topic} placeholder={t.topicExample} value={topic} onChange={setTopic} maxLength={TOPIC_MAX} enterKeyHint="done" />}
          <Button kind="primary" wide disabled={busy} onPress={add}>{busy ? t.adding : t.add(found.cards.length)}</Button>
        </section>
      )}
      <section>
        <h2>{t.take}</h2>
        <p className="note">{cards.length ? t.takeNote : t.empty}</p>
        {cards.length > 0 && <Button wide onPress={() => run(() => saveFile(`${APP_NAME.toLowerCase()}-anki-${clock.today()}.txt`, toAnki(cards), 'text/plain'))}>{t.export(cards.length)}</Button>}
      </section>
    </main>
  );
}
