import { STORE } from '../../../config/store.ts';
import { DEEP } from '../../../data/home.ts';
import { linkTo } from '../../../domain/index.ts';
import { es } from '../../../i18n/es.ts';
import { copyText } from '../../../ui/copyText.ts';
import { Row } from '../../../ui/Row.tsx';
import { useShell } from '../../shared.ts';
import { Steps } from './Connectors.tsx';

const t = es.connectors.shortcuts;
const KINDS = ['add', 'focus', 'quick2'] as const;

/** Tocar una fila copia su enlace. */
export function Shortcuts() {
  const { notify } = useShell();
  const base = STORE ? `${DEEP}abrir` : new URL('./', location.href).href;
  return (
    <main className="page">
      <section>
        <ul className="group">
          {KINDS.map((kind) => (
            <Row key={kind} title={t.links[kind][0]} note={t.links[kind][1]} value={t.copy}
              onOpen={() => { void copyText(linkTo[kind](base)).then((ok) => notify(ok ? es.connectors.copied : linkTo[kind](base))); }} />
          ))}
        </ul>
        <p className="note">{t.android}</p>
      </section>
      <section>
        <h2 className="quiet-head">{t.siri}</h2>
        <Steps list={t.steps} />
        {!STORE && <p className="note">{t.safari}</p>}
      </section>
      <section>
        <h2 className="quiet-head">{t.dictate}</h2>
        <p>{t.dictateNote}</p>
      </section>
    </main>
  );
}
