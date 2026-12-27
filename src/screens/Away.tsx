import { hasCloud } from '../data/account.ts';
import type { Link } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Button } from '../ui/Button.tsx';
import { copyText } from '../ui/copyText.ts';
import { useShell } from './shared.ts';

const t = es.links;

/** Contenido de la hoja cuando un atajo del iPhone abre la app en Safari y ahí no hay cuenta. */
export function Away({ link, onAccount, onStay }: { link: Link; onAccount: () => void; onStay: () => void }) {
  const { notify } = useShell();
  const text = link.action === 'add' ? link.text : '';
  return (
    <div className="form">
      <p>{t.away}</p>
      {text && (
        <div className="card">
          <h3 className="field-name">{t.text}</h3>
          <p className="answer-text">{text}</p>
          <Button kind="text" onPress={() => { void copyText(text).then((ok) => notify(ok ? t.copied : es.connectors.copyFailed)); }}>{t.copy}</Button>
        </div>
      )}
      {hasCloud && <Button kind="primary" wide onPress={onAccount}>{t.enter}</Button>}
      <Button wide onPress={onStay}>{t.here}</Button>
    </div>
  );
}
