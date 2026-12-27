import { account } from '../../../data/account.ts';
import { home } from '../../../data/home.ts';
import { CLOUD } from '../../../data/session.ts';
import { adm as t } from '../../../i18n/admin.ts';
import { Button } from '../../../ui/Button.tsx';
import { copyText } from '../../../ui/copyText.ts';
import { useShell } from '../../shared.ts';
import { Ratings } from './Ratings.tsx';
import { useRemote } from './shared.ts';

interface Health { returns: boolean | null; hotmart?: 'ready' | 'no_token' | 'down'; site?: string | null }
interface World extends Health { google: boolean; apple: boolean }

async function load(): Promise<World> {
  if (!CLOUD) throw new Error('Sin nube');
  const [token, signal] = [await account.token(), AbortSignal.timeout(20_000)];
  const [health, settings] = await Promise.all([
    fetch(`${CLOUD.url}/functions/v1/health?app=${encodeURIComponent(home())}`, { headers: { apikey: CLOUD.key, Authorization: `Bearer ${token}` }, signal }),
    fetch(`${CLOUD.url}/auth/v1/settings`, { headers: { apikey: CLOUD.key }, signal }),
  ]);
  if (!settings.ok) throw new Error(`settings: ${settings.status}`);
  const { external } = (await settings.json()) as { external?: { google?: unknown; apple?: unknown } };
  return { ...(health.ok ? ((await health.json()) as Health) : { returns: null }), google: external?.google === true, apple: external?.apple === true };
}
/** El panel de este proyecto en Supabase. */
const panel = (path: string) => `https://supabase.com/dashboard/project/${new URL(CLOUD?.url ?? 'https://x').hostname.split('.')[0]}/${path}`;
const LINKS = [[t.logs, 'functions/hotmart/logs'], [t.urls, 'auth/url-configuration'], [t.signin, 'auth/providers']] as const;

/** Qué está listo y qué falta, comprobado en el momento contra el servidor. */
export function State() {
  const { notify } = useShell();
  const { data, failed, busy, again } = useRemote(load);
  const local = data?.site ? /^https?:\/\/(localhost|127\.)/.test(data.site) : false;
  const rows: [name: string, ok: boolean | null, text: string][] = data ? [
    [t.hook, data.hotmart === 'ready', t.hooks[data.hotmart ?? 'down']],
    [t.back, data.returns, data.returns === null ? t.backs.unknown : data.returns ? t.backs.yes : t.backs.no],
    [t.site, data.site ? !local : null, !data.site ? t.backs.unknown : local ? t.siteWrong(data.site) : data.site],
    [t.providers.google, data.google, data.google ? t.on : t.off],
    [t.providers.apple, data.apple, data.apple ? t.on : t.off],
  ] : [];
  return (
    <>
      <section>
        {data === null ? <p className="note" role="status">{failed ? t.hooks.down : t.checking}</p> : (
          <ul className="group admin-state">
            {rows.map(([name, ok, text]) => <li key={name} data-ok={ok ?? undefined}><p>{name}</p><p className="note">{text}</p></li>)}
          </ul>
        )}
        <Button wide disabled={busy} onPress={again}>{busy ? t.checking : t.check}</Button>
        <div className="card">
          <p className="code">{home()}**</p>
          <Button kind="text" onPress={() => { void copyText(`${home()}**`).then((ok) => notify(ok ? t.copied : t.copyFailed)); }}>{t.copyBack}</Button>
        </div>
      </section>
      <Ratings />
      <section>
        <h2 className="quiet-head">{t.links}</h2>
        <div className="admin-links">
          {LINKS.map(([name, path]) => <a key={path} className="btn" data-kind="plain" data-wide href={panel(path)} target="_blank" rel="noopener noreferrer">{name}</a>)}
        </div>
      </section>
    </>
  );
}
