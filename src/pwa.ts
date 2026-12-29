import { registerSW } from 'virtual:pwa-register';
import { STORE } from './config/store.ts';

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}
let pending: InstallPrompt | null = null;

/** Se llama una vez al arrancar: el aviso de instalación puede llegar antes que la interfaz. */
export function startPwa(): void {
  if (STORE) return; // en la app de las tiendas, las versiones las trae la tienda
  // Cuándo entra una versión nueva lo decide `keepFresh`; nunca a mitad de una edición.
  registerSW({ onRegisterError: () => undefined });
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pending = e as InstallPrompt;
  });
  addEventListener('appinstalled', () => { pending = null; });
}

/** Solo iPhone y iPad tienen esta propiedad. En la app de las tiendas lo dice el puente con el teléfono. */
export const isIos = (): boolean => (STORE ? Boolean((globalThis as { webkit?: { messageHandlers?: { bridge?: unknown } } }).webkit?.messageHandlers?.bridge) : (navigator as Navigator & { standalone?: boolean }).standalone !== undefined);

export function installMode(): 'installed' | 'prompt' | 'ios' | 'none' {
  if (STORE) return 'installed';
  const { standalone } = navigator as Navigator & { standalone?: boolean };
  if (matchMedia('(display-mode: standalone)').matches || standalone) return 'installed';
  if (pending) return 'prompt';
  return isIos() ? 'ios' : 'none';
}
export interface AppStatus {
  version: string;
  installed: boolean;
  /** El service worker activo ya guardó todos los archivos. */
  offline: boolean;
  /** El navegador aceptó no borrar los datos por falta de espacio. */
  kept: boolean;
  /** Hay una versión más nueva, lista para usarse. */
  update: boolean;
}
const installed = (worker: ServiceWorker | null | undefined) => new Promise<void>((done) => {
  if (worker?.state !== 'installing') return done();
  worker.addEventListener('statechange', () => done(), { once: true });
});
export async function appStatus(): Promise<AppStatus> {
  if (STORE) return { version: __BUILD__, installed: true, offline: true, kept: true, update: false };
  const worker = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  await worker?.update().catch(() => undefined); // sin internet, sigue con lo que hay
  await installed(worker?.installing);
  const kept = await navigator.storage?.persisted?.().catch(() => false);
  return { version: __BUILD__, installed: installMode() === 'installed', offline: Boolean(worker?.active), kept: kept ?? false, update: Boolean(worker?.waiting && worker.active) };
}

/** La pide la persona, o `keepFresh` cuando no hay nada a medias: recarga la app. Lo guardado no cambia. */
export async function applyUpdate(): Promise<void> {
  const worker = await navigator.serviceWorker.getRegistration();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  worker?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

/** Menos que esto es ir y volver: nadie quiere que la app parpadee. */
const AWAY = 60_000;
/** Algo a medio escribir o una hoja abierta: recargar lo perdería. */
const WRITING = 'dialog[open], textarea, select, input:not([type="checkbox"], [type="radio"], [type="range"])';

/**
 * Pone la versión nueva sola, al abrir la app o al volver a ella. Solo si la persona no ha tocado nada todavía
 * y no hay nada a medias; si no, queda lista para la próxima vez que vuelva.
 */
export function keepFresh(busy: () => boolean, atStart: boolean): void {
  if (STORE) return;
  const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined;
  if (!workers) return;
  let touched = false, left = 0, changed = false, asked = false;
  const free = () => !touched && !busy() && document.visibilityState === 'visible' && !document.querySelector(WRITING);
  const renew = async () => {
    const worker = await workers.getRegistration().catch(() => undefined);
    if (!worker?.active) return;
    if (!worker.waiting && !changed) {
      await worker.update().catch(() => undefined); // sin internet, sigue con lo que hay
      await installed(worker.installing);
    }
    if (asked || !free()) return;
    if (changed) return location.reload(); // otra ventana ya la puso
    if (!worker.waiting) return;
    asked = true;
    await applyUpdate();
  };
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { touched = true; }, { capture: true, passive: true });
  if (workers.controller) workers.addEventListener('controllerchange', () => { changed = true; });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { left = Date.now(); return; }
    if (!left || Date.now() - left < AWAY) return;
    touched = false;
    void renew();
  });
  if (atStart) void renew();
}

export async function install(): Promise<void> {
  await pending?.prompt();
  pending = null;
}
