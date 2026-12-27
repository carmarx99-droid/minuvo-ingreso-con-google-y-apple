import { useEffect, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { POSTCARDS, type Postcard } from '../../domain/index.ts';
import { es, longDate } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { PostcardArt } from '../../ui/postcards.tsx';
import { useShell } from '../shared.ts';
import { Thumb } from './Grow.tsx';

const t = es.postcards;

export function Postcards({ postcards, onOpen }: { postcards: AppData['postcards']; onOpen: (postcard: Postcard) => void }) {
  const full = postcards.length >= POSTCARDS.length;
  return (
    <main className="page">
      <section>
        <p className="note">{full ? t.full : t.count(postcards.length, POSTCARDS.length)}</p>
        <div className="album" data-all>
          {postcards.map((p) => <Thumb key={p.id} postcard={p} onOpen={() => onOpen(p)} />)}
          {!full && <span className="album-next">{postcards.length ? t.next : t.first}</span>}
        </div>
      </section>
    </main>
  );
}

/** Contenido de la hoja. Verla la da por recibida. */
export function PostcardView({ postcard, onClose }: { postcard: Postcard; onClose: () => void }) {
  const { run } = useShell();
  const [fresh] = useState(!postcard.seen);
  useEffect(() => { if (!postcard.seen) run(() => repo.seePostcard(postcard.id)); }, [postcard, run]);
  return (
    <div className="form postcard-view" data-fresh={fresh || undefined}>
      <PostcardArt id={postcard.postcard} />
      <p className="postcard-line">{t.places[postcard.postcard][1]}</p>
      <p className="note">{t.got(longDate(postcard.dates[0]!))}{postcard.dates.length > 1 && `. ${t.visits(postcard.dates.length)}`}</p>
      <Button kind={fresh ? 'primary' : 'plain'} wide onPress={onClose}>{fresh ? t.keep : es.close}</Button>
    </div>
  );
}
