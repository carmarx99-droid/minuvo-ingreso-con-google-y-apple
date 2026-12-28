import { useState } from 'react';
import { account } from '../../../data/account.ts';
import type { LinkKind } from '../../../data/cloud.ts';
import type { Links } from '../../../data/connectors.ts';
import { es } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { Row } from '../../../ui/Row.tsx';
import { Sheet } from '../../../ui/Sheet.tsx';
import { useShell } from '../../shared.ts';
import { useTask } from '../task.ts';

const t = es.connectors.permit;

/** Los que ya tienen permiso, y cómo quitarlo. */
export function Linked({ kinds, links }: { kinds: readonly LinkKind[]; links: Links }) {
  const { notify } = useShell();
  const [asking, setAsking] = useState<LinkKind | null>(null);
  const { busy, error, setError, go } = useTask();
  const close = () => { setAsking(null); setError(null); };
  const stop = (kind: LinkKind) => go(async () => {
    await account.connectors.unlink(kind);
    close();
    notify(t.stopped[kind]);
  });
  return (
    <section>
      <ul className="group">
        {kinds.map((kind) => <Row key={kind} title={t.names[kind]} note={links[kind] === 'on' ? t.fresh[kind] : t.lost[kind]} value={links[kind] === 'on' ? t.on : t.off} onOpen={() => setAsking(kind)} />)}
      </ul>
      <Sheet open={asking !== null} title={asking ? t.names[asking] : ''} onClose={close}>
        {asking && (
          <div className="form">
            <p>{t.stopNote[asking]}</p>
            <Button wide kind="danger" disabled={busy} onPress={() => stop(asking)}>{busy ? t.stopping : t.stop}</Button>
            {error && <p className="field-error" role="alert">{error}</p>}
          </div>
        )}
      </Sheet>
    </section>
  );
}
