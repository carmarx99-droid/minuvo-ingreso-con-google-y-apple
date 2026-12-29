import { useState, type RefObject } from 'react';
import { APP_NAME, APP_TAGLINE } from '../../config/brand.ts';
import { hasCloud } from '../../data/account.ts';
import { useLogin } from '../../data/providers.ts';
import { energyOf, inAppBrowser, type Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { install, installMode } from '../../pwa.ts';
import { Brote } from '../../ui/Brote.tsx';
import { Button } from '../../ui/Button.tsx';
import { PetName } from '../../ui/PetName.tsx';
import { Ways } from '../more/Ways.tsx';
import { Ground, sky, useSkyBar } from './Scene.tsx';
import { entrySaved } from './stage.ts';

const t = es.entry;
const MOODS = { low: 'rest', medium: 'calm', high: 'happy' } as const;

/** Paso 1. Brote y el cielo responden al control; debajo, probar sin cuenta y, más discretas, las formas de entrar. */
export function Welcome({ style, title, onEmail, onIos, onExplore }: {
  style: Style; title: RefObject<HTMLHeadingElement | null>; onEmail: () => void; onIos: () => void; onExplore: () => void;
}) {
  const [level, setLevel] = useState(50);
  const [cheer, setCheer] = useState(0);
  const { energy: chosen } = entrySaved.use();
  const { step } = useLogin();
  /** Dentro de una red social no se puede instalar: ni se ofrece ni estorba al probar. */
  const [mode] = useState(() => (inAppBrowser(navigator.userAgent) ? 'none' : installMode()));
  useSkyBar('--sky-low', level);
  const energy = energyOf(level);
  const move = (next: number) => {
    setLevel(next);
    const now = energyOf(next);
    if (now === 'high' && energy !== 'high') setCheer((n) => n + 1);
    if (now !== chosen) entrySaved.set({ ...entrySaved.get(), energy: now });
  };
  const busy = step === 'waiting' || step === 'entering';
  return (
    <main className="entry" data-at="welcome" style={sky(level / 100)}>
      <div className="sky">
        <div className="sky-top">
          <p className="entry-name">{APP_NAME}</p>
          {(mode === 'ios' || mode === 'prompt') && <Button kind="text" onPress={mode === 'ios' ? onIos : () => { void install(); }}>{t.install}</Button>}
        </div>
        <div className="sky-text">
          <h1 ref={title} tabIndex={-1}>{APP_TAGLINE}</h1>
          <p>{t.promise}</p>
        </div>
        <Ground>
          {style === 'companion' && <Brote stage={0} mood={MOODS[energy]} bloom={energy === 'high'} droop={Math.max(0, 1 - level / 50)} cheer={cheer} size={236} />}
          {style === 'companion' && <PetName />}
        </Ground>
      </div>
      <div className="entry-panel">
        <div className="feel">
          <label htmlFor="feel">{t.feel}</label>
          <input id="feel" type="range" min="0" max="100" value={level} style={{ '--v': `${level}%` } as React.CSSProperties}
            aria-valuetext={es.energy[energy]} onChange={(e) => move(Number(e.target.value))} />
          <p className="note" aria-live="polite">{chosen ? t.replies[energy] : t.feelHint}</p>
        </div>
        {hasCloud ? (
          <>
            {!busy && <Button kind="primary" wide onPress={mode === 'ios' ? onIos : onExplore}>{t.explore}</Button>}
            {!busy && <p className="note entry-why">{t.why}</p>}
            <Ways onEmail={onEmail} />
          </>
        ) : <Button kind="primary" wide onPress={onExplore}>{t.start}</Button>}
      </div>
    </main>
  );
}
