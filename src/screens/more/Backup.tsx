import { useEffect, useRef, useState } from 'react';
import { APP_NAME } from '../../config/brand.ts';
import { importFile, makeBackup } from '../../data/backup.ts';
import { useAccount } from '../../data/account.ts';
import type { AppData } from '../../data/hooks.ts';
import { clock, db, repo } from '../../data/store.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { saveFile } from '../../ui/saveFile.ts';
import { useShell } from '../shared.ts';

const t = es.backup;

export function Backup({ data, onImported }: { data: AppData; onImported: () => void }) {
  const { notify, run } = useShell();
  const { user } = useAccount();
  const picker = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);
  // Lista antes del toque: el iPhone solo deja compartir en respuesta directa a él.
  const [copy, setCopy] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    void makeBackup(db, clock.now()).then((text) => { if (current) setCopy(text); }, () => undefined);
    return () => { current = false; };
  }, [data]);

  const load = async (file: File) => {
    setFailed(false);
    try {
      const done = await importFile(repo, await file.text());
      onImported();
      notify(t.restored(done.items, done.logs));
    } catch {
      setFailed(true);
    }
  };

  return (
    <main className="page">
      <section>
        <p>{user ? t.noteCloud : t.note}</p>
        <Button kind="primary" wide disabled={copy === null} onPress={() => run(async () => {
          if (copy === null || !(await saveFile(`${APP_NAME.toLowerCase()}-copia-${clock.today()}.json`, copy))) return;
          await repo.setMeta('backup_at', clock.now());
          notify(t.made);
        })}>
          {t.make}
        </Button>
        <p className="note">{t.makeHint}</p>
      </section>
      <section>
        <h2>{t.restore}</h2>
        <p className="note">{t.restoreHint}</p>
        <Button onPress={() => picker.current?.click()}>{t.pick}</Button>
        {failed && <p className="field-error" role="alert">{t.failed}</p>}
        <input ref={picker} type="file" accept="application/json,.json" hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void load(file);
          }} />
      </section>
    </main>
  );
}
