import { useEffect, type ReactNode } from 'react';
import { account, hasCloud, useAccount } from '../../../data/account.ts';
import type { AppData } from '../../../data/hooks.ts';
import { es } from '../../../i18n/es.ts';
import { Button } from '../../../ui/Button.tsx';
import { BoltIcon, CalendarIcon, CardsIcon, LinkIcon, TextIcon } from '../../../ui/icons.tsx';
import { Row } from '../../../ui/Row.tsx';

const t = es.connectors;
export type ConnectorPage = 'connectors' | 'feed' | 'shortcuts' | 'markdown' | 'anki' | 'webhook';

/** Módulo «Conectores». Una lista con el estado de cada uno; lo demás está adentro. */
export function Connectors({ data: { connectors }, onPage }: { data: AppData; onPage: (page: ConnectorPage) => void }) {
  const { user } = useAccount();
  const id = user?.id;
  // Puede haber encendido algo desde otro teléfono. Sin red vale lo último que se supo.
  useEffect(() => { if (id) account.connectors.refresh().catch(() => undefined); }, [id]);
  const { links } = connectors;
  const state = (on: boolean) => (on ? t.on : t.off);
  return (
    <main className="page">
      <p className="note">{t.intro}</p>
      <section>
        <h2 className="quiet-head">{t.here}</h2>
        <ul className="group">
          <Row icon={<BoltIcon />} title={t.shortcuts.title} note={t.shortcuts.row} onOpen={() => onPage('shortcuts')} />
          <Row icon={<TextIcon />} title={t.markdown.title} note={t.markdown.row} {...(links.notion ? { value: links.notion === 'on' ? t.permit.on : t.permit.off } : {})} onOpen={() => onPage('markdown')} />
          <Row icon={<CardsIcon />} title={t.anki.title} note={t.anki.row} onOpen={() => onPage('anki')} />
        </ul>
      </section>
      {hasCloud && (
        <section>
          <h2 className="quiet-head">{t.online}</h2>
          <ul className="group">
            <Row icon={<CalendarIcon />} title={t.feed.title} note={t.feed.row} value={links.google === 'lost' || links.outlook === 'lost' ? t.permit.off : state(connectors.feed !== null || links.google === 'on' || links.outlook === 'on')} onOpen={() => onPage('feed')} />
            <Row icon={<LinkIcon />} title={t.webhook.title} note={t.webhook.row} value={state(connectors.on)} onOpen={() => onPage('webhook')} />
          </ul>
        </section>
      )}
    </main>
  );
}

/** Los que trabajan con la app cerrada necesitan una cuenta. Sin ella se explica por qué y se ofrece entrar. */
export function WithAccount({ intro, note, onAccount, children }: { intro: string; note: string; onAccount: () => void; children: ReactNode }) {
  const { user } = useAccount();
  if (user) return children;
  return (
    <main className="page">
      <section>
        <p>{intro}</p>
        <p className="note">{note}</p>
      </section>
      <section>
        <p className="note">{t.needAccount}</p>
        <Button kind="primary" wide onPress={onAccount}>{t.enter}</Button>
      </section>
    </main>
  );
}

export const Steps = ({ list }: { list: readonly string[] }) => <ol className="steps">{list.map((s) => <li key={s}>{s}</li>)}</ol>;
