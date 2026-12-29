import { MINUTES } from './focus.ts';
import { roomCode } from './room.ts';

/** Lo que cabe en una nota. */
export const NOTE_MAX = 300;

/** Lo que puede pedir un enlace: siempre preparar algo que la persona termina. Ninguno guarda, borra ni empieza solo. */
export type Link = { action: 'add'; text: string } | { action: 'focus'; minutes: number } | { action: 'quick2' } | { action: 'group'; code: string }
  /** Hotmart la devuelve aquí después de pagar: `?compra=1`. */
  | { action: 'paid' };

const nearest = (n: number) => MINUTES.reduce<number>((best, m) => (Math.abs(m - n) < Math.abs(best - n) ? m : best), MINUTES[0]);
/** Corta sin partir una letra compuesta por dos partes. */
const cut = (text: string) => text.slice(0, NOTE_MAX).replace(/[\ud800-\udbff]$/, '');

/** Lee `?action=…`. Lo desconocido se ignora; null: no pide nada. */
export function readLink(search: string): Link | null {
  const query = new URLSearchParams(search);
  if (query.get('compra') === '1') return { action: 'paid' };
  switch (query.get('action') ?? '') {
    case 'add':
      // eslint-disable-next-line no-control-regex -- caracteres invisibles: no van en una nota
      return { action: 'add', text: cut((query.get('text') ?? '').replace(/[\u0000-\u001f\u007f\u200b\u2028-\u202e\u2060-\u2069]+/g, ' ').replace(/ {2,}/g, ' ').trim()) };
    case 'focus': {
      const minutes = Number(query.get('minutes') || 25);
      return { action: 'focus', minutes: Number.isFinite(minutes) && minutes > 0 ? nearest(minutes) : 25 };
    }
    case 'quick2':
      return { action: 'quick2' };
    case 'group':
      return { action: 'group', code: roomCode(query.get('room') ?? '') };
    default:
      return null;
  }
}

/** La dirección completa de cada uno. `base` termina en `/`. */
export const linkTo = {
  /** Vacío: el texto se agrega al final desde Atajos. */
  add: (base: string, text = '') => `${base}?action=add&text=${encodeURIComponent(text)}`,
  focus: (base: string, minutes = 25) => `${base}?action=focus&minutes=${minutes}`,
  quick2: (base: string) => `${base}?action=quick2`,
  /** Invitación a una sala. No se llama `code`: ese es el que devuelven Google y Apple. Entrar lo toca la persona, con su apodo. */
  group: (base: string, code: string) => `${base}?action=group&room=${code}`,
};
