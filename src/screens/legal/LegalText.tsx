import { useEffect, useRef, useState } from 'react';
import { launch } from '../../data/launch.ts';
import { DocBody, Facts, PRIVACY, TERMS } from '../../legal/documents.tsx';
import '../../legal/legal.css';

const DOCS = { privacy: PRIVACY, terms: TERMS };
export type LegalDoc = keyof typeof DOCS;

/** El mismo texto de las páginas públicas, sin salir de la app. Se carga solo al abrirlo. */
export default function LegalText({ doc: first }: { doc: LegalDoc }) {
  const [doc, setDoc] = useState(first);
  const { owner } = launch.use();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { void launch.refresh(); }, []);
  /** Los enlaces internos se mueven aquí mismo: cambiar la dirección confundiría el botón de volver. */
  const follow = (e: React.MouseEvent) => {
    const href = (e.target as Element).closest('a')?.getAttribute('href') ?? '';
    if (href.startsWith('#')) {
      e.preventDefault();
      root.current?.querySelector(href)?.scrollIntoView({ block: 'start' });
    } else if (href === 'privacidad.html') {
      e.preventDefault();
      setDoc('privacy');
      root.current?.scrollIntoView({ block: 'start' });
    }
  };
  return (
    <div className="legal" ref={root} onClick={follow}>
      <Facts value={{ owner, gap: () => 'por completar' }}><DocBody doc={DOCS[doc]} /></Facts>
    </div>
  );
}
