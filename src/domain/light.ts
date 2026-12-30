import type { LocalTime } from './model.ts';

/** Los ambientes que se eligen. `daylight` sigue la hora real. */
export const AMBIENTS = ['daylight', 'linen', 'cafe', 'forest', 'plum', 'ink'] as const;
export type Ambient = (typeof AMBIENTS)[number];
/** El paisaje de la cabecera de Hoy. */
export const SCENES = ['greenhouse', 'pond', 'night', 'forest'] as const;
export type Scene = (typeof SCENES)[number];
/** Los momentos de «Luz del Día». */
export const HOURS = ['dawn', 'morning', 'afternoon', 'dusk', 'night'] as const;
export type Hour = (typeof HOURS)[number];
/** Un bloque de colores de `tokens.css`. */
export type Palette = Hour | Exclude<Ambient, 'daylight'> | 'mono' | 'mono-dark';
/** Las del Modo Estricto: siguen el claro u oscuro del teléfono y no se eligen. */
export const monoOf = (dark: boolean): Palette => (dark ? 'mono-dark' : 'mono');

export const readAmbient = (raw: unknown): Ambient => AMBIENTS.find((a) => a === raw) ?? 'daylight';
export const readScene = (raw: unknown): Scene => SCENES.find((s) => s === raw) ?? 'greenhouse';

const FROM: readonly (readonly [LocalTime, Hour])[] = [['05:00', 'dawn'], ['08:00', 'morning'], ['12:00', 'afternoon'], ['17:00', 'dusk'], ['19:00', 'night']];
export const hourOf = (time: LocalTime): Hour => FROM.findLast(([from]) => time >= from)?.[1] ?? 'night';
export const paletteOf = (ambient: Ambient, time: LocalTime): Palette => (ambient === 'daylight' ? hourOf(time) : ambient);
const DARK: readonly Palette[] = ['night', 'forest', 'plum', 'mono-dark'];
export const toneOf = (palette: Palette): 'light' | 'dark' => (DARK.includes(palette) ? 'dark' : 'light');

const minutes = (time: LocalTime) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const RISE = minutes('05:00'), SET = minutes('19:00'), DAY = 24 * 60;
/** Dónde van el sol o la luna: `x` de este a oeste y `y` de alto, los dos de 0 a 1. */
export function sunAt(time: LocalTime): { x: number; y: number; moon: boolean } {
  const at = minutes(time);
  const moon = at < RISE || at >= SET;
  const x = moon ? ((at - SET + DAY) % DAY) / (DAY - (SET - RISE)) : (at - RISE) / (SET - RISE);
  return { x, y: Math.sin(Math.PI * x), moon };
}

/** Brotes, flores, hojas o luces que caben en una escena. */
export const LIGHTS = 8;
/**
 * Cuántas se encienden hoy. Se llena cuando el día ya cuenta, aunque quede algo por hacer:
 * en un día de poca energía, una sola acción basta.
 */
export function lightsOf(done: number, left: number, settled: boolean): number {
  if (done === 0) return 0;
  return settled || left === 0 ? LIGHTS : Math.min(LIGHTS - 1, Math.max(1, Math.round((LIGHTS * done) / (done + left))));
}
