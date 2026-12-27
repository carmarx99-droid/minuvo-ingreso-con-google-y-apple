import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { Sheet } from '../../ui/Sheet.tsx';
import type { LegalDoc } from './LegalText.tsx';

const t = es.consent;
const LegalText = lazy(() => import('./LegalText.tsx'));

/** Los dos enlaces, siempre juntos y a la vista donde se pide una autorización. */
export function LegalLinks() {
  const [doc, setDoc] = useState<LegalDoc | null>(null);
  return (
    <>
      <div className="actions legal-links">
        <Button kind="text" onPress={() => setDoc('privacy')}>{t.policy}</Button>
        <Button kind="text" onPress={() => setDoc('terms')}>{t.terms}</Button>
      </div>
      <Sheet open={doc !== null} title={doc === 'terms' ? t.terms : t.policy} onClose={() => setDoc(null)}>
        <Lost><Suspense fallback={<p className="note" role="status">{t.loading}</p>}>{doc && <LegalText doc={doc} />}</Suspense></Lost>
      </Sheet>
    </>
  );
}

/** Sin red y sin haberla abierto antes, el texto puede no llegar: se dice, y lo demás sigue. */
class Lost extends Component<{ children: ReactNode }, { lost: boolean }> {
  override state = { lost: false };
  static getDerivedStateFromError() { return { lost: true }; }
  override render() { return this.state.lost ? <p className="field-error" role="alert">{t.failed}</p> : this.props.children; }
}
