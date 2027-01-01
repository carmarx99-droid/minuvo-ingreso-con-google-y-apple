import { STORE } from '../config/store.ts';
import { phoneStore } from '../data/phone.ts';
import { calm } from './motion.ts';

/** Sonido y vibración, apagables en Apariencia. Vale en este teléfono. */
export const feedbackOn = phoneStore<boolean>('feedback', (raw) => raw !== false);

const BEATS = { pile: [10], pet: [8], done: [15, 40, 25] };

/** Vibración desde la web (Android). Con movimiento reducido no vibra. En las tiendas vibra `feel`. */
export function buzz(what: keyof typeof BEATS): void {
  if (STORE || !feedbackOn.get() || calm()) return;
  try { if ('vibrate' in navigator) navigator.vibrate(BEATS[what]); } catch { /* bloqueado por el navegador */ }
}

/** [cuándo empieza, cuánto dura, desde qué nota, hasta cuál]. */
type Note = readonly [number, number, number, number];
const SOUNDS = {
  pop: { wave: 'sine', notes: [[0, 0.16, 440, 660]] },
  cheer: { wave: 'triangle', notes: [[0, 0.55, 523, 523], [0.07, 0.55, 659, 659], [0.14, 0.6, 784, 784]] },
} satisfies Record<string, { wave: OscillatorType; notes: Note[] }>;

let ctx: AudioContext | null = null;

function wake(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  } catch { /* sin Web Audio */ }
  return ctx;
}

/** El navegador solo deja sonar después de un toque: el primero deja el audio listo. */
export function keepSound(): void {
  addEventListener('pointerup', () => { if (feedbackOn.get()) wake(); }, { once: true, capture: true });
}

/** Un sonido corto, calculado aquí y sin archivos. */
export function sound(name: keyof typeof SOUNDS): void {
  if (!feedbackOn.get()) return;
  const audio = wake();
  if (!audio) return;
  try {
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    // Si otro (la alarma) ya la pidió, no se toca.
    if (audioSession && audioSession.type !== 'playback') {
      audioSession.type = 'playback';
      setTimeout(() => { try { audioSession.type = 'auto'; } catch { /* igual */ } }, 900);
    }
  } catch { /* una versión que no lo permite */ }
  try {
    const { wave, notes } = SOUNDS[name];
    for (const [at, length, from, to] of notes) {
      const start = audio.currentTime + at;
      const tone = audio.createOscillator(), level = audio.createGain();
      tone.type = wave;
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + length / 2);
      level.gain.setValueAtTime(0.0001, start);
      level.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      level.gain.exponentialRampToValueAtTime(0.0001, start + length);
      tone.connect(level).connect(audio.destination);
      tone.start(start);
      tone.stop(start + length + 0.02);
    }
  } catch { /* sin sonido queda lo que se ve */ }
}
