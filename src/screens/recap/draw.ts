import { APP_DOMAIN, APP_NAME } from '../../config/brand.ts';
import type { Card } from './cards.ts';

/** El tamaño de una historia. */
export const WIDTH = 1080, HEIGHT = 1920;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const EDGE = 90;
type Pen = CanvasRenderingContext2D;

const color = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const out = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
/** Cada parte entra un poco después de la anterior. */
const step = (t: number, from: number) => out((t - from) / 0.5);

function split(pen: Pen, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && pen.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
/** Escribe centrado y achica la letra hasta que quepa. Devuelve dónde terminó. */
function write(pen: Pen, text: string, top: number, size: number, max: number, weight: number, shown: number): number {
  const width = WIDTH - EDGE * 2;
  let lines: string[];
  for (;;) {
    pen.font = `${weight} ${size}px ${FONT}`;
    lines = split(pen, text, width);
    if (size <= 40 || (lines.length <= max && lines.every((l) => pen.measureText(l).width <= width))) break;
    size -= 6;
  }
  pen.save();
  pen.globalAlpha = shown;
  const line = size * 1.14;
  lines.slice(0, max).forEach((l, i) => pen.fillText(l, WIDTH / 2, top + size * 0.82 + i * line + (1 - shown) * 40, width));
  pen.restore();
  return top + Math.min(lines.length, max) * line;
}

/** Pétalos grandes que se asoman por los bordes, donde no hay texto. Cambian de lugar en cada lámina. */
function petals(pen: Pen, tone: number, t: number) {
  const tones = ['--wear-mustard', '--bloom-rose', '--brote', '--bloom-lilac', '--wear-coral'];
  const spots = [[90, 70, 190], [1070, 420, 120], [1000, 1880, 210], [0, 960, 110], [820, 50, 95], [130, 1840, 130]] as const;
  spots.forEach(([x, y, r], i) => {
    pen.save();
    pen.translate(tone % 2 ? x : WIDTH - x, y);
    pen.rotate(i + tone + out(t) * 0.7);
    pen.scale(out(t * 1.4 - i * 0.06), out(t * 1.4 - i * 0.06));
    pen.fillStyle = color(tones[(i + tone) % tones.length]!);
    pen.globalAlpha = 0.9;
    pen.beginPath();
    pen.moveTo(0, r);
    pen.bezierCurveTo(-r, r * 0.4, -r * 0.7, -r, 0, -r);
    pen.bezierCurveTo(r * 0.7, -r, r, r * 0.4, 0, r);
    pen.fill();
    pen.restore();
  });
}

/** Las figuras, una al lado de otra y paradas en la misma línea. */
function figures(pen: Pen, images: HTMLImageElement[], floor: number, tall: number, shown: number) {
  const wide = WIDTH - EDGE * 2 - 60, gap = 24;
  const total = images.reduce((n, i) => n + i.width, 0) + gap * (images.length - 1);
  const scale = Math.min(wide / total, tall / Math.max(...images.map((i) => i.height)));
  let x = (WIDTH - total * scale) / 2;
  pen.save();
  pen.globalAlpha = 0.16;
  pen.beginPath();
  pen.ellipse(WIDTH / 2, floor, Math.min(wide / 2, (total * scale) / 2 + 40) * shown, 20, 0, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
  for (const image of images) {
    const w = image.width * scale, h = image.height * scale;
    pen.drawImage(image, x + (w * (1 - shown)) / 2, floor - h * shown, w * shown, h * shown);
    x += w + gap * scale;
  }
}

/** Pinta una lámina en el instante `t`, de 0 a 1. En 1 es la imagen que se comparte: no hay otra versión. */
export function draw(pen: Pen, card: Card, images: HTMLImageElement[], t: number) {
  pen.globalAlpha = 1;
  pen.fillStyle = color(`--recap-${card.tone}`);
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  petals(pen, card.tone, t);
  pen.fillStyle = color(`--recap-${card.tone}-ink`);
  pen.textAlign = 'center';
  write(pen, card.kicker, 262, 62, 2, 700, step(t, 0));
  const sum = card.stats !== undefined;
  if (images.length) figures(pen, images, sum ? 1000 : 1080, card.tall ?? (sum ? 600 : 660), step(t, 0.1));
  const text = card.count === undefined ? card.big : String(Math.round(card.count * out(t * 1.1)));
  let y = write(pen, text, sum ? 1050 : 1140, card.count === undefined ? (sum ? 92 : 138) : 270, 2, 800, step(t, 0.25)) + 16;
  if (card.stats) {
    const each = (WIDTH - EDGE * 2) / card.stats.length;
    card.stats.forEach(([value, name], i) => {
      const x = EDGE + each * (i + 0.5);
      pen.save();
      pen.globalAlpha = step(t, 0.35 + i * 0.05);
      pen.font = `800 104px ${FONT}`;
      pen.fillText(value, x, y + 110, each - 20);
      pen.font = `600 40px ${FONT}`;
      pen.fillText(name, x, y + 170, each - 20);
      pen.restore();
    });
    y += 220;
  }
  card.lines.forEach((line, i) => { y = write(pen, line, y, 54, 3, 600, step(t, 0.4 + i * 0.05)) + 10; });
  pen.font = `800 50px ${FONT}`;
  pen.fillText(APP_NAME, WIDTH / 2, 1690);
  pen.font = `600 42px ${FONT}`;
  pen.fillText(APP_DOMAIN, WIDTH / 2, 1746);
}
