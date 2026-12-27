import { registerSW } from 'virtual:pwa-register';

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}
let pending: InstallPrompt | null = null;

/** Se llama una vez al arrancar: el aviso de instalación puede llegar antes que la interfaz. */
export function startPwa(): void {
  // Una versión nueva espera a que se cierre la app; nunca recarga a mitad de una edición.
  registerSW({ onRegisterError: () => undefined });
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pending = e as InstallPrompt;
  });
  addEventListener('appinstalled', () => { pending = null; });
}

/** Solo iPhone y iPad tienen esta propiedad. */
export const isIos = (): boolean => (navigator as Navigator & { standalone?: boolean }).standalone !== undefined;

export function installMode(): 'installed' | 'prompt' | 'ios' | 'none' {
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
  const worker = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  await worker?.update().catch(() => undefined); // sin internet, sigue con lo que hay
  await installed(worker?.installing);
  const kept = await navigator.storage?.persisted?.().catch(() => false);
  return { version: __BUILD__, installed: installMode() === 'installed', offline: Boolean(worker?.active), kept: kept ?? false, update: Boolean(worker?.waiting && worker.active) };
}

/** Solo cuando la persona lo pide: recarga la app. Lo guardado no cambia. */
export async function applyUpdate(): Promise<void> {
  const worker = await navigator.serviceWorker.getRegistration();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  worker?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

export async function install(): Promise<void> {
  await pending?.prompt();
  pending = null;
}
