// «Tu año con 10 minutos» en la página de venta: las mismas cuentas y textos que la app, sin cargar la app.
import { SIM, simulate, SPANS, type Aim, type Span } from '../src/domain/simulator.ts';
import { simulator as t } from '../src/i18n/simulator.ts';

const caja = document.querySelector<HTMLElement>('[data-simulador]')!;
const control = caja.querySelector('input')!;
const fichas = [...caja.querySelectorAll<HTMLButtonElement>('[data-aim]')];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const visto = new Map<Span, number>();
let meta: Aim = 'read';
let cuadro = 0;

function pinta() {
  const minutos = Number(control.value);
  const texto = t.each(minutos);
  document.querySelector('#anio-titulo')!.textContent = t.title(minutos);
  caja.querySelector('.slider-text')!.textContent = texto;
  control.setAttribute('aria-valuetext', texto);
  control.style.setProperty('--v', `${((minutos - SIM.min) / (SIM.max - SIM.min)) * 100}%`);
  caja.querySelector<HTMLElement>('.sim-spans')!.style.setProperty('--g', String(0.5 + 0.5 * Math.sqrt((minutos - SIM.min) / (SIM.max - SIM.min))));
  caja.querySelector('.sim-story')!.textContent = t.story(meta, simulate(meta, minutos, 'year'));
  caja.querySelector('[data-base]')!.textContent = t.basis[meta];
  for (const u of caja.querySelectorAll('.sim-unit')) u.textContent = t.units[meta];
  const inicio = performance.now(), desde = new Map(visto);
  cancelAnimationFrame(cuadro);
  const paso = (ahora: number) => {
    const x = quieto.matches ? 1 : Math.min(1, Math.max(0, (ahora - inicio) / 420));
    for (const plazo of Object.keys(SPANS) as Span[]) {
      const hasta = simulate(meta, minutos, plazo).main, antes = desde.get(plazo) ?? hasta;
      const n = antes + (hasta - antes) * (1 - (1 - x) ** 3);
      visto.set(plazo, n);
      caja.querySelector(`[data-span='${plazo}'] strong`)!.textContent = t.number(x === 1 ? hasta : hasta >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
    }
    if (x < 1) cuadro = requestAnimationFrame(paso);
  };
  paso(inicio);
}
control.addEventListener('input', pinta);
for (const f of fichas) f.addEventListener('click', () => {
  meta = f.dataset['aim'] as Aim;
  for (const otra of fichas) otra.setAttribute('aria-pressed', String(otra === f));
  pinta();
});
pinta();
