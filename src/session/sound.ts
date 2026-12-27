import { useSyncExternalStore } from 'react';
import { APP_NAME } from '../config/brand.ts';
import type { Sound } from '../domain/index.ts';
import { audioUrl, loadAudio, type AudioName } from './audioFiles.ts';

/**
 * off: no debe sonar · on: suena · stopped: el teléfono lo detuvo y hace falta un toque
 * failed: no se pudo, y el tiempo sigue igual
 */
export type SoundState = 'off' | 'on' | 'stopped' | 'failed';

let state: SoundState = 'off';
let wanted: Exclude<Sound, 'silence'> | null = null;
let loop: HTMLAudioElement | null = null;
let bell: HTMLAudioElement | null = null;
let beat: () => void = () => undefined;
const listeners = new Set<() => void>();
function set(next: SoundState) {
  if (next === state) return;
  state = next;
  for (const f of listeners) f();
}
export const useSound = (): SoundState => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => state);

/** Mientras hay sonido, avisa varias veces por segundo aunque la pantalla esté bloqueada y los relojes de la página, lentos. */
export const onBeat = (f: () => void) => { beat = f; };

export function prepare(sound: Sound) {
  if (sound === 'silence') return;
  loadAudio(sound).catch(() => undefined); // se vuelve a intentar al empezar
  loadAudio('bell').catch(() => undefined);
}

/**
 * Un `<audio>` normal, no audio generado por código: es lo único que el iPhone puede dejar sonando
 * con la pantalla bloqueada. El volumen lo maneja el teléfono; la web no puede cambiarlo.
 */
function element(): HTMLAudioElement {
  const el = new Audio();
  el.loop = true;
  // Una llamada, los audífonos o el control de la pantalla bloqueada también lo detienen.
  el.addEventListener('pause', () => { if (el === loop && wanted) set('stopped'); });
  el.addEventListener('playing', () => { if (el === loop && wanted) set('on'); });
  el.addEventListener('error', () => { if (el === loop && wanted) set('failed'); });
  el.addEventListener('timeupdate', () => {
    if (el === loop && wanted && !el.paused && el.currentTime > 0) set('on'); // arrancó tarde
    beat();
  });
  return el;
}

/** A veces iOS dice que suena y no avanza. Si pasa, hay que decirlo. */
function watch(el: HTMLAudioElement) {
  const at = el.currentTime;
  setTimeout(() => { if (el === loop && wanted && !el.paused && el.currentTime === at) set('failed'); }, 3000);
}

function start(sound: AudioName, url: string) {
  const el = (loop ??= element());
  el.src = url; // siempre justo antes de sonar: al reabrir la app, iOS 26 se queda mudo con una fuente vieja
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: names[sound] ?? '', artist: APP_NAME });
  el.play().then(() => watch(el), (e: unknown) => {
    const name = e instanceof DOMException ? e.name : '';
    if (name === 'AbortError' || el !== loop || !wanted) return; // la reemplazó otra orden
    set(name === 'NotAllowedError' ? 'stopped' : 'failed');
  });
}
let names: Partial<Record<AudioName, string>> = {};
/** Los nombres que se ven en la pantalla bloqueada. */
export const nameSounds = (next: typeof names) => { names = next; };

/** Llamar directo desde el toque. */
export function play(sound: Sound) {
  if (sound === 'silence') return silence();
  wanted = sound;
  unlockBell();
  const url = audioUrl(sound);
  if (url) return start(sound, url);
  loadAudio(sound).then((u) => { if (wanted === sound) start(sound, u); }, () => { if (wanted === sound) set('failed'); });
}
/** Otra vez y con un reproductor nuevo: es lo que recupera el sonido cuando iOS lo deja mudo. */
export function retry() {
  if (!wanted) return;
  const old = loop;
  loop = null;
  old?.pause();
  play(wanted);
}
/** Al volver a la app: si el teléfono lo detuvo, intenta seguir; si no lo deja, la pantalla ofrece el toque. */
export function wake() {
  const url = wanted && audioUrl(wanted);
  if (wanted && url && (!loop || loop.paused)) start(wanted, url);
}
export function silence() {
  wanted = null;
  loop?.pause();
  set('off');
}

/** iOS pide un toque por reproductor: la campana se habilita al empezar, para poder sonar sola al final. */
function unlockBell() {
  const url = audioUrl('bell');
  if (bell || !url) return;
  bell = new Audio(url);
  bell.play().catch(() => undefined);
  bell.pause();
}
export function ring() {
  const url = audioUrl('bell');
  if (!url) return;
  bell ??= new Audio(url);
  bell.currentTime = 0;
  bell.play().catch(() => undefined);
}
