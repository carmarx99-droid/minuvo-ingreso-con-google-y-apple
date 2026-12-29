import { useSyncExternalStore } from 'react';
import { STORE } from '../config/store.ts';
import { inApp } from '../native/index.ts';

/** Mantiene la pantalla encendida durante una sesión. `denied`: el teléfono no lo permite, y en modo estricto hay que avisar. */
export type Awake = 'off' | 'held' | 'denied';
let state: Awake = 'off';
let wanted = false;
let lock: WakeLockSentinel | null = null;
const listeners = new Set<() => void>();
function set(next: Awake) {
  if (next === state) return;
  state = next;
  for (const f of listeners) f();
}
export const useAwake = (): Awake => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => state);

async function request() {
  try {
    if (STORE) {
      await inApp((phone) => phone.awake(wanted));
      return void (wanted && set('held'));
    }
    const next = await navigator.wakeLock.request('screen');
    if (!wanted) return void next.release();
    lock = next;
    set('held');
  } catch {
    if (wanted) set('denied'); // sin soporte, con ahorro de batería o con la app en segundo plano
  }
}
export function stayAwake(on: boolean) {
  if (on === wanted) return;
  wanted = on;
  if (on) return void request();
  if (STORE) void request();
  void lock?.release().catch(() => undefined);
  lock = null;
  set('off');
}
/** El teléfono suelta la pantalla al salir de la app: hay que volver a pedirla. */
export const renewAwake = () => { if (!STORE && wanted && (lock?.released ?? true)) void request(); };
