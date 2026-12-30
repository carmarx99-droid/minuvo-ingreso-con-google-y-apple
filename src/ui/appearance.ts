import { STORAGE_PREFIX } from '../config/brand.ts';
import { STORE } from '../config/store.ts';
import { monoOf, paletteOf, readAmbient, readScene, toneOf, type Ambient, type LocalTime, type Scene, type Style } from '../domain/index.ts';
import { hint } from '../native/index.ts';

export interface Appearance {
  ambient: Ambient;
  /** El paisaje de Hoy. Solo se ve con Brote. */
  scene: Scene;
  /** «Modo legible»: texto secundario más fuerte y líneas visibles. Las superficies ya son opacas. */
  readable: boolean;
  /** Con Brote, o solo texto. */
  style: Style;
}

const KEY = `${STORAGE_PREFIX}.appearance`;
export const DEFAULT_APPEARANCE: Appearance = { ambient: 'daylight', scene: 'greenhouse', readable: false, style: 'companion' };

const hhmm = (): LocalTime => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

/** El claro u oscuro que lleva el teléfono. Solo lo sigue el Modo Estricto. */
export const DARK = '(prefers-color-scheme: dark)';
export const phoneDark = () => globalThis.matchMedia?.(DARK).matches ?? false;

/** Elige el bloque de `tokens.css`. `time` importa solo en «Luz del Día»; `strict` manda sobre el ambiente. */
export function applyAppearance({ ambient, readable, strict = false }: Pick<Appearance, 'ambient' | 'readable'> & { strict?: boolean }, time: LocalTime = hhmm(), root: HTMLElement = document.documentElement): void {
  const palette = strict ? monoOf(phoneDark()) : paletteOf(ambient, time);
  root.toggleAttribute('data-strict', strict);
  root.dataset.palette = palette;
  const tone = toneOf(palette);
  if (STORE && root.dataset.tone !== tone) hint((phone) => phone.bars(tone));
  root.dataset.tone = tone;
  root.toggleAttribute('data-readable', readable);
}

export function loadAppearance(): Appearance {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Record<keyof Appearance, unknown>>;
    return {
      ambient: readAmbient(raw.ambient),
      scene: readScene(raw.scene),
      readable: raw.readable === true,
      style: raw.style === 'text' ? 'text' : 'companion',
    };
  } catch {
    return DEFAULT_APPEARANCE; // sin almacenamiento o dato dañado
  }
}

export function saveAppearance(next: Appearance): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Navegación privada: el cambio vale hasta cerrar.
  }
}

/** El color de fondo de una parte de la pantalla; si no está, el de la página. */
const fill = (part: string) => getComputedStyle(document.querySelector(part) ?? document.body).backgroundColor;
/** En la app de Android: lo que queda detrás de la hora y de la barra de gestos. */
export const paintEdges = () => { if (STORE) hint((phone) => phone.edges(fill('.entry, .top'), fill('.entry-panel'))); };
/** La franja del teléfono toma el color de lo que está debajo: el encabezado, o el cielo de la entrada. */
export function paintBar(token?: '--sky-low' | '--sky-high'): void {
  paintEdges();
  const top = document.querySelector('.top');
  const color = token ? getComputedStyle(document.documentElement).getPropertyValue(token).trim() : top && getComputedStyle(top).backgroundColor;
  if (!color) return;
  for (const tag of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) tag.content = color;
}
