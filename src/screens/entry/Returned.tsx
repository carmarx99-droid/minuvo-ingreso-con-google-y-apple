import { useEffect, useState } from 'react';
import { es } from '../../i18n/es.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';

const t = es.entry.returned;

/** La ventana aparte donde el iPhone abrió Google o Apple. Guarda la sesión y se cierra; la app sigue en la suya. */
export function Returned({ result }: { result: Promise<boolean> }) {
  const [state, setState] = useState<'busy' | 'done' | 'lost'>('busy');
  useEffect(() => {
    let live = true;
    void result.then((ok) => {
      if (live) setState(ok ? 'done' : 'lost');
      if (ok) window.close();
    });
    return () => { live = false; };
  }, [result]);
  /** Si el teléfono no deja cerrarla, sigue aquí mismo: la sesión ya quedó guardada. */
  const leave = () => {
    window.close();
    setTimeout(() => location.replace('./'), 400);
  };
  return (
    <main className="page returned">
      <Brote stage={0} mood={state === 'done' ? 'happy' : 'calm'} bloom={state === 'done'} />
      <div role="status">
        <h1>{t[state]}</h1>
        {state !== 'busy' && <p>{state === 'done' ? t.doneNote : t.lostNote}</p>}
      </div>
      {state === 'done' && <Button kind="primary" wide onPress={leave}>{t.close}</Button>}
    </main>
  );
}
