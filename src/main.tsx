import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { STORE } from './config/store.ts';
import { account } from './data/account.ts';
import { arriveInApp, takeArrival } from './data/providers.ts';
import { es } from './i18n/es.ts';
import { arriveLink, takeLink, takeLinked } from './link.ts';
import { hint } from './native/index.ts';
import { keepFresh, startPwa } from './pwa.ts';
import { Returned } from './screens/entry/Returned.tsx';
import { FailureBoundary } from './screens/Failure.tsx';
import { shop } from './data/shop.ts';
import { held } from './data/strict.ts';
import { seat } from './data/room.ts';
import { currentRun, isActive, startSessions } from './session/engine.ts';
import { startRooms } from './session/room.ts';
import { applyAppearance, loadAppearance } from './ui/appearance.ts';
import { keepFeel } from './ui/feel.ts';
import { keepSound } from './ui/feedback.ts';
import { keepTouch } from './ui/motion.ts';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import './ui/scenes.css';
import './ui/simulator.css';
import './screens/screens.css';
import './screens/entry/entry.css';
import './ui/blocks.css';
import './ui/strict.css';

applyAppearance({ ...loadAppearance(), strict: held.get() !== null });
startPwa();
keepTouch();
keepFeel();
keepSound();
/** El botón de volver de Android: cierra la hoja, después la pantalla, y al final deja la app abierta por detrás. */
const goBack = () => {
  const sheet = [...document.querySelectorAll('dialog[open]')].at(-1);
  const depth = (history.state as { depth?: number } | null)?.depth ?? 0;
  if (sheet) sheet.dispatchEvent(new Event('cancel', { cancelable: true }));
  else if (depth > 0) history.back();
  return Boolean(sheet) || depth > 0;
};
if (STORE) {
  hint((phone) => phone.start({ onBack: goBack, onUrl: (url) => { if (!arriveInApp(url)) arriveLink(url); } }));
  shop.start();
}
const linked = takeLinked();
const arrival = takeArrival(); // antes que el enlace: los dos leen la dirección y la limpian
const opened = takeLink();
const apart = linked ?? (arrival?.apart ? arrival.finish() : null);
if (!apart) {
  startSessions();
  startRooms();
  keepFresh(() => isActive(currentRun()) || seat.get() !== null, !arrival && !opened);
  void account.start().then(() => { if (arrival && !arrival.apart) arrival.finish(); });
}
// Safari en iPhone solo muestra el estado :active si la página escucha toques.
document.addEventListener('touchstart', () => undefined, { passive: true });

const root = document.getElementById('root');
if (!root) throw new Error('Falta #root en index.html');
createRoot(root).render(<StrictMode><FailureBoundary>{apart ? <Returned result={apart} {...(linked ? { texts: es.connectors.permit.returned } : {})} /> : <App opened={opened} />}</FailureBoundary></StrictMode>);
