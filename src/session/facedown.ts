import { useSyncExternalStore } from 'react';
import { STORE } from '../config/store.ts';
import { hint } from '../native/index.ts';

/**
 * El sensor de posición, para el modo «Boca abajo». Solo se lee mientras hay una sesión que lo usa,
 * y nada de lo que mide se guarda ni sale del teléfono.
 * off: sin usar. waiting: pedido, aún sin datos. on: funciona. none: no hay sensor o no dio permiso.
 */
export type Sensor = 'off' | 'waiting' | 'on' | 'none';
let state: Sensor = 'off';
const listeners = new Set<() => void>();
function set(next: Sensor) {
  if (next === state) return;
  state = next;
  for (const f of listeners) f();
}
export const useSensor = (): Sensor => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => state);

/** Lo que tarda un teléfono con sensor en dar el primer dato. Un computador no da ninguno. */
const FIRST = 1200;
/** Cuánto debe durar un gesto para creerle: ni un golpe en la mesa ni un temblor de la mano. */
const STEADY = { down: 350, up: 700 } as const;

/** `beta` es la inclinación adelante y atrás, `gamma` a los lados: de cara al techo están en 0, de cara a la mesa `beta` llega a 180. */
export function facing(beta: number, gamma: number): 'down' | 'up' | null {
  const tilt = Math.abs(beta), side = Math.abs(gamma);
  if (tilt > 150 && side < 30) return 'down';
  return tilt < 130 || side > 55 ? 'up' : null; // en medio no se decide: evita que parpadee
}

type Ask = { requestPermission?: () => Promise<'granted' | 'denied'> };
let first: ReturnType<typeof setTimeout> | undefined;
let steady: ReturnType<typeof setTimeout> | undefined;
let told: 'down' | 'up' | null = null;
let candidate: 'down' | 'up' | null = null;
let tell: (now: 'down' | 'up') => void = () => undefined;
let lost: () => void = () => undefined;

function read(e: DeviceOrientationEvent) {
  if (e.beta === null || e.gamma === null) return; // un computador responde vacío
  clearTimeout(first);
  set('on');
  const now = facing(e.beta, e.gamma);
  if (now === null || now === candidate) return;
  candidate = now;
  clearTimeout(steady);
  if (now !== told) steady = setTimeout(() => { told = now; tell(now); }, STEADY[now]);
}
const fail = () => { stopFacing(); set('none'); lost(); };

/** iPhone pide permiso, y solo en respuesta a un toque. En los demás teléfonos no se pregunta. */
export async function askFacing(): Promise<boolean> {
  if (typeof DeviceOrientationEvent === 'undefined') return false;
  const { requestPermission } = DeviceOrientationEvent as unknown as Ask;
  if (!requestPermission) return true;
  try {
    return (await requestPermission.call(DeviceOrientationEvent)) === 'granted';
  } catch {
    return false; // sin un toque de por medio, o ya había dicho que no
  }
}
/** Empieza a escuchar. `onLost` si no hay sensor: la sesión sigue como modo estricto. */
export function startFacing(onChange: (now: 'down' | 'up') => void, onLost: () => void) {
  stopFacing();
  tell = onChange;
  lost = onLost;
  if (typeof DeviceOrientationEvent === 'undefined') return fail();
  set('waiting');
  addEventListener('deviceorientation', read);
  first = setTimeout(fail, FIRST);
}
export function stopFacing() {
  removeEventListener('deviceorientation', read);
  clearTimeout(first);
  clearTimeout(steady);
  told = candidate = null;
  set('off');
}
/** Un toque en la mano. iPhone no lo permite desde la web: ahí avisan el sonido, la luz y el texto. */
export const nudge = (): void => { if (STORE) return hint((phone) => phone.buzz()); try { navigator.vibrate?.([70, 60, 70]); } catch { /* bloqueado por el navegador */ } };
