import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { clock, db } from '../../data/store.ts';
import type { Item, Proof, SignedHabit, UUID } from '../../domain/index.ts';
import { estricto } from '../../i18n/estricto.ts';
import { Button } from '../../ui/Button.tsx';
import { feel } from '../../ui/feel.ts';
import { shrinkPhoto } from '../../ui/photo.ts';
import { Row } from '../../ui/Row.tsx';
import { shareFile } from '../../ui/saveFile.ts';
import { useShell } from '../shared.ts';
import { codeOf, makeCode, readCode } from './code.ts';
import { daysText } from './shared.tsx';

const t = estricto.proof;
/** Una foto más vieja que esto salió de la galería. */
const NOW = 10 * 60_000;
/** La prueba se guarda más chica que las del jardín: son muchas. */
const SIDE = 720;

/**
 * Pide la prueba con la cámara del teléfono y avisa cuando sirve. `field` va en la pantalla.
 * La cámara la abre el propio teléfono, así que la app no necesita permiso para usarla.
 */
export function useProof(onGood: (item: Item, image: string | null) => void) {
  const { notify } = useShell();
  const input = useRef<HTMLInputElement>(null);
  const asked = useRef<{ item: Item; kind: Proof } | null>(null);
  const no = (why: string) => { feel('wrong'); notify(why); };
  const check = async (photo: File) => {
    const { item, kind } = asked.current!;
    if (Date.parse(clock.now()) - photo.lastModified > NOW) return no(t.old);
    if (kind === 'photo') return onGood(item, await shrinkPhoto(photo, SIDE));
    const code = await readCode(photo);
    if (code === null) return no(t.unread);
    if (code !== codeOf(item.id)) return no(t.other(item.title));
    onGood(item, null);
  };
  return {
    ask: (item: Item, kind: Proof) => {
      asked.current = { item, kind };
      input.current?.click(); // directo desde el toque: después de esperar, el teléfono no abre la cámara
    },
    field: (
      <input ref={input} type="file" accept="image/*" capture="environment" hidden aria-label={t.camera} onChange={(e) => {
        const photo = e.target.files?.[0];
        e.target.value = ''; // la misma foto otra vez también avisa
        if (photo) check(photo).catch(() => { no(t.failed); });
      }} />
    ),
  };
}

/** Lo firmado, con sus días y su prueba. El código se guarda desde aquí, las veces que haga falta; `plain`: todavía no se firma. */
export const SignedRows = ({ habits, plain }: { habits: readonly SignedHabit[]; plain?: boolean }) => (
  <ul className="group">
    {habits.map((h) => <Row key={h.id} title={h.title} note={h.proof ? `${daysText(h.weekdays)}. ${t.asks[h.proof]}` : daysText(h.weekdays)} {...(h.proof === 'code' && !plain ? { action: <SaveCode habit={h} /> } : {})} />)}
  </ul>
);
function SaveCode({ habit: { id, title } }: { habit: SignedHabit }) {
  const { notify } = useShell();
  const [file, setFile] = useState<File | null>(null);
  // Se dibuja antes del toque: Safari no deja compartir después de esperar.
  useEffect(() => {
    let here = true;
    makeCode(title, id).then((made) => { if (here) setFile(made); }, () => undefined);
    return () => { here = false; };
  }, [id, title]);
  return (
    <Button kind="text" disabled={!file} onPress={() => {
      if (file) shareFile(file).then((how) => { if (how === 'saved') notify(t.saved); }, () => { notify(t.failed); });
    }}>{t.save}<span className="sr-only"> {t.saveOf(title)}</span></Button>
  );
}

/** Las fotos de un día ya cerrado. Solo están en el teléfono que las tomó. */
export function DayPhotos({ logs }: { logs: readonly { id: UUID; title: string }[] }) {
  const ids = logs.map((l) => l.id).join();
  const photos = useLiveQuery(() => db.photos.bulkGet(logs.map((l) => l.id)), [ids]);
  const shown = logs.flatMap(({ id, title }, i) => (photos?.[i] ? [{ id, title, image: photos[i].image }] : []));
  if (shown.length === 0) return null;
  return <div className="strict-photos">{shown.map((p) => <img key={p.id} src={p.image} alt={t.of(p.title)} />)}</div>;
}
