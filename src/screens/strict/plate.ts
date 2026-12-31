import { APP_DOMAIN, APP_NAME } from '../../config/brand.ts';
import type { Tally } from '../../domain/index.ts';
import { estricto } from '../../i18n/estricto.ts';

const W = 1080, H = 1920, EDGE = 110;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** La lámina del resultado: blanco sobre negro, igual en cualquier teléfono. Sin nombres de hábitos. */
export function drawPlate(pen: CanvasRenderingContext2D, title: string, record: Tally, days: number, figure: HTMLImageElement | null = null): void {
  const t = estricto.record;
  pen.canvas.width = W;
  pen.canvas.height = H;
  pen.fillStyle = '#000000';
  pen.fillRect(0, 0, W, H);
  pen.fillStyle = '#FFFFFF';
  pen.strokeStyle = '#FFFFFF';
  pen.textBaseline = 'alphabetic';
  const text = (s: string, x: number, y: number, size: number, weight = 400, width = W - EDGE * 2) => { pen.font = `${weight} ${size}px ${FONT}`; pen.fillText(s, x, y, width); };
  text(estricto.name, EDGE, 230, 44);
  text(title, EDGE, 330, figure ? 66 : 78, 700, figure ? 560 : undefined);
  // Lo único a color: Brote con lo que ganó.
  if (figure) {
    const scale = Math.min(280 / figure.width, 330 / figure.height);
    pen.drawImage(figure, W - EDGE - figure.width * scale, 405 - figure.height * scale, figure.width * scale, figure.height * scale);
  }

  // Un cuadro por día: lleno, tachado o vacío.
  const cols = days > 30 ? 10 : days > 7 ? 6 : 7;
  const gap = 14, side = (W - EDGE * 2 - gap * (cols - 1)) / cols;
  const size = Math.min(side, (900 - gap * (Math.ceil(days / cols) - 1)) / Math.ceil(days / cols));
  const top = 440;
  for (let i = 0; i < days; i++) {
    const x = EDGE + (i % cols) * (size + gap), y = top + Math.floor(i / cols) * (size + gap);
    const verdict = record.days[i]?.verdict;
    pen.globalAlpha = verdict ? 1 : 0.35;
    pen.lineWidth = 3;
    if (verdict === 'kept') pen.fillRect(x, y, size, size);
    else pen.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
    if (verdict === 'failed') {
      pen.beginPath();
      pen.moveTo(x, y); pen.lineTo(x + size, y + size);
      pen.moveTo(x + size, y); pen.lineTo(x, y + size);
      pen.stroke();
    }
  }
  pen.globalAlpha = 1;
  const base = 1500;
  ([[t.kept, String(record.kept)], [t.failed, String(record.failed)], [t.share, t.percent(record.share)]] as const).forEach(([name, value], i) => {
    const x = EDGE + (i * (W - EDGE * 2)) / 3;
    text(value, x, base, 84, 700, 270);
    text(name, x, base + 56, 34, 400, 270);
  });
  text(`${APP_NAME} · ${APP_DOMAIN}`, EDGE, 1770, 36);
}
