import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { account } from './data/account.ts';
import { takeArrival } from './data/providers.ts';
import { es } from './i18n/es.ts';
import { takeLink, takeLinked } from './link.ts';
import { keepFresh, startPwa } from './pwa.ts';
import { Returned } from './screens/entry/Returned.tsx';
import { FailureBoundary } from './screens/Failure.tsx';
import { seat } from './data/room.ts';
import { currentRun, isActive, startSessions } from './session/engine.ts';
import { startRooms } from './session/room.ts';
import { applyAppearance, loadAppearance } from './ui/appearance.ts';
import { keepTouch } from './ui/motion.ts';
import './ui/tokens.css';
import './ui/base.css';
import './ui/components.css';
import './ui/scenes.css';
import './ui/simulator.css';
import './screens/screens.css';
import './screens/entry/entry.css';

applyAppearance(loadAppearance());
startPwa();
keepTouch();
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
