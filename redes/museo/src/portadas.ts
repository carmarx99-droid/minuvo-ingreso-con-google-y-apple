// La portada es el primer cuadro: Brote grande delante de la pieza, unas veces vestido y otras con otra planta. Luego salta y se va, y empieza la escena.
import { brote, plantaCara, type Pose } from './capa.ts'; import { g2, tramo, suave } from './puente.ts';
type P = { pose?: Pose, planta?: string, tint?: string, x: number, y?: number, h?: number };
export const PORTADA: Record<string, P> = {
  '01': { pose: { stage: 3, bloom: true, wearing: { head: 'beanie', neck: 'medal' } }, x: 540 },
  '03': { pose: { stage: 3, bloom: true, mood: 'wilted', wearing: { head: 'crown', neck: 'bowtie' } }, x: 760 },
  '04': { pose: { stage: 3, bloom: true, mood: 'rest', wearing: { head: 'beanie', side: 'cup', neck: 'scarf' } }, x: 540 },
  '05': { planta: 'moonflower', x: 720 }, '06': { pose: { stage: 4, bloom: true, wearing: { head: 'crown', neck: 'medal', side: 'can' } }, x: 540 },
  '09': { planta: 'cactus', x: 780 }, '10': { pose: { stage: 3, bloom: true, wearing: { face: 'shades', neck: 'bowtie' } }, x: 540 },
  '11': { planta: 'bamboo', x: 700 }, '12': { pose: { stage: 3, bloom: true, wearing: { face: 'glasses', side: 'books' } }, x: 690 },
  '13': { planta: 'sunflower', x: 540 }, '14': { pose: { stage: 3, bloom: true, wearing: { face: 'shades', head: 'beanie', neck: 'scarf' } }, x: 540, y: 1880, h: 760 },
  '15': { planta: 'oak', x: 760 }, '16': { pose: { stage: 3, bloom: true, wearing: { face: 'glasses', neck: 'scarf', side: 'cup' } }, x: 300 },
};
export const sale0 = .55, fin0 = 1; let im: HTMLImageElement | undefined, p: P | undefined;
export async function preparaPortada(id: string) { p = PORTADA[id]; im = p && await (p.planta ? plantaCara(p.planta, p.tint) : brote(p.pose)); }
export const tapando = (t: number) => !!p && t < fin0;
export function pintaPortada(t: number) { if (!p || !im || t >= fin0) return; const h = p.h ?? 900, w = h * im.width / im.height, u = tramo(t, sale0, fin0), carga = Math.exp(-Math.pow((t - sale0) / .07, 2)); const y = (p.y ?? 1700) - 900 * u + 3300 * u * u; const sy = 1 + Math.sin(t * 9) * .012 - .16 * carga + .1 * suave(tramo(u, 0, .3));
  g2.save(); g2.translate(p.x, y); g2.rotate(.5 * u); g2.scale(1 / Math.sqrt(sy), sy); g2.shadowColor = 'rgba(0,0,0,.35)'; g2.shadowBlur = 40; g2.shadowOffsetY = 18; g2.drawImage(im, -w / 2, -h, w, h); g2.restore(); }
