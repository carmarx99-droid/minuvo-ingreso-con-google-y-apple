import { useSyncExternalStore } from 'react';
import { PROVIDERS, type Provider } from '../config/providers.ts';
import { STORE } from '../config/store.ts';
import { hint, inApp } from '../native/index.ts';
import { installMode, isIos } from '../pwa.ts';
import { account } from './account.ts';
import type { Tokens } from './cloud.ts';
import { consent } from './consent.ts';
import { DEEP, home } from './home.ts';
import { phoneStore } from './phone.ts';
import { challengeOf, hexOf, newVerifier } from './pkce.ts';
import { CLOUD, savedUser } from './session.ts';

export type LoginProblem =
  /** Todavía no se activa en Supabase, o la app no está entre las direcciones a las que puede volver. */
  | 'off'
  | 'offline'
  /** Cerró o rechazó el permiso. */
  | 'cancelled'
  /** El teléfono no dejó abrir la ventana. */
  | 'blocked'
  /** El enlace del correo ya se usó o venció. */
  | 'expired'
  | 'failed';
export interface Login {
  /** Cuáles están activos en Supabase; null si aún no se sabe. */
  on: Readonly<Record<Provider, boolean>> | null;
  step: 'idle' | 'leaving' | 'waiting' | 'entering';
  provider: Provider | null;
  problem: LoginProblem | null;
  /** Volvió a abrirse la app para terminar de entrar: el resultado se dice donde esté la persona. */
  returning: boolean;
  /** Abrió el enlace de un correo que este teléfono no pidió: antes de entrar se pregunta. */
  link: { email: string; tokens: Tokens } | null;
}

let state: Login = { on: null, step: 'idle', provider: null, problem: null, returning: false, link: null };
const listeners = new Set<() => void>();
const set = (change: Partial<Login>) => {
  state = { ...state, ...change };
  for (const f of listeners) f();
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};
export const useLogin = (): Login => useSyncExternalStore(subscribe, () => state);

const TRIP_LIFE = 15 * 60_000;
interface Trip {
  provider: Provider;
  verifier: string;
  at: number;
  /** Se abrió en otra ventana y la app sigue esperando en la suya. */
  apart: boolean;
}
/** Salió hacia Google o Apple. Queda en el teléfono porque la página se descarga al salir. */
const trip = phoneStore<Trip | null>('trip', (raw) => {
  const r = raw as Partial<Record<keyof Trip, unknown>> | null;
  const provider = PROVIDERS.find((p) => p === r?.provider);
  return provider && typeof r?.verifier === 'string' && typeof r.at === 'number' && Date.now() - r.at < TRIP_LIFE
    ? { provider, verifier: r.verifier, at: r.at, apart: r.apart === true } : null;
});

/** Listo para salir con un solo toque: un teléfono solo deja abrir otra ventana en respuesta directa a él. */
let ready: { verifier: string; challenge: string } | null = null;
/** ¿Supabase devolvería a la persona a esta misma dirección? Apple, en la app de las tiendas, no sale de ella. Si no, la dejaría en otra parte, y es mejor no salir. null: no se pudo saber. */
async function returnsHere(url: string): Promise<boolean | null> {
  try {
    const reply = await fetch(`${url}/functions/v1/health?app=${encodeURIComponent(STORE ? BACK : home())}`, { signal: AbortSignal.timeout(5000) });
    const { returns } = (await reply.json()) as { returns?: unknown };
    return typeof returns === 'boolean' ? returns : null;
  } catch {
    return null;
  }
}
/** Pregunta qué se puede usar. No envía nada de la persona. */
async function prepare(): Promise<void> {
  if (!CLOUD) return;
  if (!ready) {
    const verifier = newVerifier();
    ready = { verifier, challenge: await challengeOf(verifier) };
  }
  const [reply, back] = await Promise.all([
    fetch(`${CLOUD.url}/auth/v1/settings`, { headers: { apikey: CLOUD.key }, signal: AbortSignal.timeout(10_000) }),
    returnsHere(CLOUD.url),
  ]);
  if (!reply.ok) throw new Error(`settings: ${reply.status}`);
  const { external } = (await reply.json()) as { external?: Partial<Record<Provider, unknown>> };
  set({ on: { google: back !== false && external?.google === true, apple: (STORE || back !== false) && external?.apple === true } });
}

/** En el iPhone instalado, salir de la página abre una ventana ajena que no comparte la sesión; una propia, sí. */
const needsWindow = () => !STORE && isIos() && installMode() === 'installed';

/** Google vuelve aquí. Debe estar en Redirect URLs de Supabase. */
const BACK = `${DEEP}entrar`;

/** En la app de las tiendas: Google, en el navegador seguro del teléfono; Apple, en su propia hoja. */
function leaveInApp(provider: Provider) {
  const cloud = CLOUD;
  if (!cloud || !ready || !state.on?.[provider]) return set({ step: 'idle', problem: 'off' });
  const { verifier, challenge } = ready;
  ready = null;
  if (provider === 'apple') {
    set({ step: 'waiting' });
    // Apple firma la huella de `verifier`, y Supabase la compara con el original: esa sesión solo sirve aquí.
    inApp((phone) => phone.apple(hexOf(challenge))).then((said) => (said ? take(() => account.vouch('apple', said.token, verifier)) : set({ step: 'idle', problem: 'cancelled' })),
      () => set({ step: 'idle', problem: 'failed' }));
    return void prepare().catch(() => undefined);
  }
  trip.set({ provider, verifier, at: Date.now(), apart: false });
  const query = new URLSearchParams({ provider, redirect_to: BACK, code_challenge: challenge, code_challenge_method: 's256' });
  set({ step: 'waiting' });
  // Si cerró el navegador sin entrar, se dice; un momento después, porque el regreso puede venir en camino.
  const closed = () => setTimeout(() => { if (state.step === 'waiting') set({ step: 'idle', problem: 'cancelled' }); }, 1500);
  inApp((phone) => phone.browse(`${cloud.url}/auth/v1/authorize?${query}`, closed)).catch(() => { trip.set(null); set({ step: 'idle', problem: 'blocked' }); });
  void prepare().catch(() => undefined);
}
/** Vuelve de Google con un código de un solo uso. Sin un viaje empezado aquí, no se hace nada. */
export function arriveInApp(url: string): boolean {
  if (!url.startsWith(BACK)) return false;
  hint((phone) => phone.closeBrowser());
  const from = trip.get();
  trip.set(null);
  if (!from) return true;
  const code = new URL(url).searchParams.get('code');
  set({ provider: from.provider, returning: true });
  if (code) void take(() => account.finish(code, from.verifier));
  else set({ step: 'idle', problem: /access_denied/.test(url) ? 'cancelled' : 'failed' });
  return true;
}

/** Una huella nueva para volver a preguntarle a Apple quién es, sin entrar. */
export const appleAsks = async () => hexOf(await challengeOf(newVerifier()));

function leave(provider: Provider) {
  if (STORE) return leaveInApp(provider);
  if (!CLOUD || !ready || !state.on?.[provider]) return set({ step: 'idle', problem: 'off' });
  const { verifier, challenge } = ready;
  ready = null; // un solo uso
  const apart = needsWindow();
  trip.set({ provider, verifier, at: Date.now(), apart });
  const query = new URLSearchParams({ provider, redirect_to: home(), code_challenge: challenge, code_challenge_method: 's256' });
  const to = `${CLOUD.url}/auth/v1/authorize?${query}`;
  if (!apart) {
    set({ step: 'leaving' });
    location.assign(to);
    return;
  }
  expected = true;
  if (window.open(to, '_blank')) set({ step: 'waiting' });
  else {
    trip.set(null);
    set({ step: 'idle', problem: 'blocked' });
  }
  void prepare().catch(() => undefined); // por si toca otra vez
}

/** Hay una ventana aparte que puede traer la sesión, aunque la persona ya haya cancelado la espera. */
let expected = false;
async function take(enter: () => Promise<unknown>, otherwise: LoginProblem = 'failed') {
  expected = false;
  set({ step: 'entering', problem: null });
  try {
    await enter();
    set({ step: 'idle' });
  } catch (error) {
    set({ step: 'idle', problem: (error as { problem?: string }).problem === 'offline' ? 'offline' : otherwise });
  }
}
const follow = (tokens: Tokens) => take(() => account.resume(tokens), 'expired');
const look = () => { if (expected && savedUser()) void take(() => account.adopt()); };
/** Volvió a mirar la app. Si en un momento no llegó la sesión, cerró la otra ventana sin entrar. */
function back() {
  look();
  setTimeout(() => {
    look();
    if (state.step === 'waiting') set({ step: 'idle', problem: 'cancelled' });
  }, 2500);
}
function watch() {
  addEventListener('storage', look);
  addEventListener('focus', () => { if (state.step === 'waiting') back(); });
  document.addEventListener('visibilitychange', () => { if (state.step === 'waiting' && document.visibilityState === 'visible') back(); });
  // Volvió con «atrás» desde Google: el navegador muestra la página tal como quedó.
  addEventListener('pageshow', (e) => { if (e.persisted && state.step === 'leaving') set({ step: 'idle' }); });
}
let watching = false;

export const login = {
  /**
   * Al mostrar los botones, solo pregunta si hace falta: en el iPhone instalado, para poder abrir la ventana al instante.
   * En los demás casos, nada sale del teléfono hasta el primer toque (`chosen`).
   */
  prepare: (chosen = false) => { if (needsWindow() || (chosen && !state.on)) void prepare().catch(() => undefined); },
  /** Llamar directo desde el toque. */
  start: (provider: Provider) => {
    if (state.step === 'leaving' || state.step === 'entering') return;
    if (!watching) watch();
    watching = true;
    set({ provider, problem: null, returning: false });
    if (!navigator.onLine) return set({ problem: 'offline' });
    if (state.on && ready) return leave(provider);
    set({ step: 'leaving' });
    prepare().then(() => leave(provider), () => set({ step: 'idle', problem: navigator.onLine ? 'failed' : 'offline' }));
  },
  cancel: () => set({ step: 'idle', problem: null }),
  /** Sí es suyo: entra con el enlace del correo. */
  follow: () => {
    const { link } = state;
    if (!link) return;
    set({ link: null, provider: null, returning: true });
    void follow(link.tokens);
  },
  dropLink: () => set({ link: null }),
};

/** De quién es una sesión. Solo para mostrarlo: al entrar, lo confirma el servidor. */
function emailIn(token: string): string {
  try {
    const { email } = JSON.parse(atob(token.split('.')[1]!.replaceAll('-', '+').replaceAll('_', '/'))) as { email?: unknown };
    return typeof email === 'string' ? email : '';
  } catch {
    return '';
  }
}

export type Arrival = { apart: false; finish: () => void } | { apart: true; finish: () => Promise<boolean> };
/**
 * Al arrancar: ¿la app se abrió porque Google, Apple o el enlace de un correo devolvió a la persona? Limpia la dirección para que recargar no lo repita.
 * Sin un viaje empezado aquí, un código ajeno se ignora.
 */
export function takeArrival(): Arrival | null {
  const query = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.slice(1));
  const code = query.get('code');
  const error = query.get('error') ?? hash.get('error');
  const [access_token, refresh_token] = [hash.get('access_token'), hash.get('refresh_token')];
  if (!code && !error && !access_token) return null;
  history.replaceState(history.state, '', location.pathname);
  if (access_token && refresh_token) return byLink({ access_token, refresh_token });
  const from = trip.get();
  trip.set(null);
  if (!from) {
    if ((hash.get('error_code') ?? query.get('error_code')) === 'otp_expired') set({ provider: null, problem: 'expired', returning: true });
    return isIos() && installMode() !== 'installed' && code ? { apart: true, finish: () => Promise.resolve(false) } : null;
  }
  const { provider, verifier } = from;
  if (from.apart) return { apart: true, finish: () => (code ? account.exchange(code, verifier).then(() => true, () => false) : Promise.resolve(false)) };
  if (!code) {
    set({ provider, problem: error === 'access_denied' ? 'cancelled' : 'failed', returning: true });
    return null;
  }
  set({ provider, step: 'entering', returning: true });
  return { apart: false, finish: () => { void take(() => account.finish(code, verifier)); } };
}
/** Si este teléfono pidió el código, entra solo. Si no, alguien más pudo mandar ese enlace: se pregunta. */
function byLink(tokens: Tokens): Arrival | null {
  const email = emailIn(tokens.access_token);
  if (!email) return null;
  if (!consent.given() || account.askedFor()?.toLowerCase() !== email.toLowerCase()) {
    set({ link: { email, tokens } });
    return null;
  }
  set({ provider: null, step: 'entering', returning: true });
  return { apart: false, finish: () => { void follow(tokens); } };
}
