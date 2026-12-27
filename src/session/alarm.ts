import { chime } from './chime.ts';

/**
 * La alarma de «Boca abajo». Usa Web Audio, y es la única: puede sonar sin un toque de por medio, justo al levantar el teléfono.
 * Solo suena con la app a la vista. Al ir a otra app, iPhone calla a las páginas: sigue al volver.
 */
export type Alarm = 'off' | 'soft' | 'loud';

/** Sube de a poco, insiste, y tras tres minutos sola baja sin callarse. */
const LEVEL = { first: 0.38, loud: 1, soft: 0.16 } as const;
const RISE = 10, INSIST = 180;

let ctx: AudioContext | null = null;
let gain: GainNode | null = null;
let source: AudioBufferSourceNode | null = null;
let wanted: Alarm = 'off';
let resting: ReturnType<typeof setTimeout> | undefined;

/** Con el botón lateral en silencio, iPhone calla Web Audio, salvo que se le diga que esto es para oírse. */
function session(type: 'auto' | 'playback') {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) try { audioSession.type = type; } catch { /* una versión que no lo permite */ }
}
/** iPhone cuenta como toque el dedo que se levanta, no el que se apoya. */
const TOUCH = ['pointerdown', 'touchend', 'click'] as const;
const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => undefined); };

/** Llamar directo desde el toque de «Empezar»: iPhone solo deja sonar después si la página ya sonó en respuesta a un toque. */
export function unlockAlarm() {
  clearTimeout(resting);
  try {
    if (!ctx) {
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
    }
    wake();
    const blank = ctx.createBufferSource();
    blank.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    blank.connect(ctx.destination);
    blank.start();
  } catch {
    ctx = gain = null; // sin Web Audio queda el aviso en pantalla
  }
}

export function setAlarm(next: Alarm) {
  if (next === wanted) return;
  wanted = next;
  if (!ctx || !gain) return;
  const at = ctx.currentTime, level = gain.gain;
  const from = source ? level.value : LEVEL.first;
  level.cancelScheduledValues(at);
  if (next === 'off') {
    level.setValueAtTime(from, at);
    level.linearRampToValueAtTime(0, at + 0.06); // cortar de golpe suena a clic
    source?.stop(at + 0.08);
    source = null;
    for (const e of TOUCH) removeEventListener(e, wake);
    return session('auto');
  }
  session('playback');
  if (!source) {
    const wave = chime(ctx.sampleRate);
    source = ctx.createBufferSource();
    source.buffer = ctx.createBuffer(1, wave.length, ctx.sampleRate);
    source.buffer.copyToChannel(wave, 0);
    source.loop = true;
    source.connect(gain);
    source.start(at);
    for (const e of TOUCH) addEventListener(e, wake); // si el teléfono la detuvo, el primer toque la devuelve
  }
  level.setValueAtTime(from, at);
  if (next === 'soft') level.linearRampToValueAtTime(LEVEL.soft, at + 0.8);
  else {
    level.linearRampToValueAtTime(LEVEL.loud, at + RISE);
    level.setValueAtTime(LEVEL.loud, at + INSIST);
    level.linearRampToValueAtTime(LEVEL.soft, at + INSIST + 6);
  }
  wake();
}
/** Al volver a la app: una llamada o ir a otra app la detienen. */
export const renewAlarm = () => { if (wanted !== 'off') wake(); };
/** Terminó la sesión: deja de ocupar el sonido del teléfono. */
export function restAlarm() {
  setAlarm('off');
  clearTimeout(resting);
  resting = setTimeout(() => { ctx?.suspend().catch(() => undefined); }, 200);
}
