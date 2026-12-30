import { graba, type E } from './motor3.ts';
const TAREAS = [['Responder correos', 'Abrir el correo'], ['Tender la cama', 'Estirar la sábana'], ['Estudiar inglés', 'Ver una frase'], ['Lavar la ropa', 'Meter una tanda'], ['Comprar fruta', 'Anotar la lista']];
const pila = `<div class=pila>${TAREAS.map(([t], i) => `<div style="--i:${i};--w:${i < 2 ? 760 : 640}px;--r:${[-2.5, 2, -1.5, 2.5, -2][i]}deg"><b>${t}</b></div>`).join('')}</div>`;
// Los mismos días que muestra la app en la escena siguiente.
const dias = [['Lavar la ropa', 'Mañana'], ['Responder correos', 'Domingo'], ['Estudiar inglés', 'Lunes'], ['Comprar fruta', 'Martes']];
const sale = dias.map(([t, d], i) => `<div style="--i:${i};--w:${i < 2 ? 800 : 660}px;${i % 2 ? '--c:#17694A;--t:#F3FAF5' : ''}">${t}<span>${d}</span></div>`).join('');
const VERDE = { bg: '#0E4B32', halo: '#1B6A49', ink: '#F3FAF5', acc: '#F0B06C' };
const NARANJA = { bg: '#F0B06C', halo: '#F6C791', ink: '#2A1804', acc: '#8F2F12' };
const CIELO = { bg: '#CFE7F2', halo: '#EAF6FB', ink: '#0D2B22', acc: '#17694A' };
const MENTA = { bg: '#A9D9B5', halo: '#C6E9CF', ink: '#0D2B22', acc: '#0E4B32' };
const cam = (e: E, ...a: number[]) => e.p.evaluate((a: any) => (window as any).cam3(...a), a);
const baja = (e: E, busca: string, top: number, suave = true) => e.app.evaluate(([q, top, s]: any) => {
  const el = q.startsWith('.') ? document.querySelector(q) : [...document.querySelectorAll('h2,h3,p,span')].find((x) => x.textContent === q);
  if (el) window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: s ? 'smooth' : 'instant' });
  return !!el;
}, [busca, top, suave]);
async function arrastra(e: E, desde: number, hasta: number) {
  const [x, y, w] = await e.app.evaluate(() => { const r = document.querySelector('.battery input')!.getBoundingClientRect(); return [r.x, r.y + r.height / 2, r.width]; });
  const dedo = (v: number, o: number) => e.p.evaluate(([x, y, o]: any) => { const d = document.getElementById('dedo')!; d.classList.remove('t'); d.style.left = 202 + x * 1.7334 + 'px'; d.style.top = 630 + y * 1.7334 + 'px'; d.style.opacity = o; }, [x + (w * v) / 100, y, o]);
  const toca = (tipo: string) => e.app.evaluate((t: string) => { document.querySelector('.battery input')!.dispatchEvent(new PointerEvent(t, { bubbles: true })); }, tipo);
  await dedo(desde, .85); await e.ya(150); await toca('pointerdown');
  for (let i = 1; i <= 22; i++) {
    const t = i / 22, v = Math.round(desde + (hasta - desde) * (t * t * (3 - 2 * t)));
    await e.app.evaluate((v: number) => { const i = document.querySelector('.battery input') as HTMLInputElement; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, String(v)); i.dispatchEvent(new Event('input', { bubbles: true })); }, v);
    await dedo(v, .85); await e.ya(24);
  }
  await e.ya(120); await toca('pointerup'); await dedo(hasta, 0);
}
await graba('10-anuncio', {
  datos: true, desde: '2026-12-24',
  filtra: (d: any) => {
    d.item_logs = d.item_logs.filter((l: any) => l.local_date !== '2026-12-25');
    const base = d.items[0];
    TAREAS.forEach(([title, micro], i) => d.items.push({ ...base, id: 't' + i, kind: 'task', title, micro_action: micro, identity: null, position: 10 + i, weekdays: [], history: [], due_on: '2026-12-25', energy_level: i % 2 ? 'medium' : 'high' }));
    return d;
  },
}, async (e) => {
  // Espacio de más abajo, para poder subir la batería hasta el centro del celular.
  await e.app.addStyleTag({ content: '.page{padding-bottom:760px!important}.bubble,.toast{display:none!important}.top p{visibility:hidden}' });
  await e.color(VERDE); await cam(e, .9, 500, 700, 10, -40, 8); await e.esc(pila); await e.di('¿Hoy sin *pilas?*');
}, async (e) => {
  await e.ya(1900);
  e.son('golpe'); await baja(e, '.battery', 300, false); await e.color(NARANJA); await e.esc(''); await cam(e, 1.06, 0, 30, 8, -16, 2); await e.di('Baja la *batería*');
  await e.ya(850); await arrastra(e, 50, 6); await e.ya(350);
  e.son('golpe'); await e.color(CIELO); await e.di('4 tareas se corren *solas*'); await cam(e, .8, 90, 420, 24, 20, -7); await e.p.evaluate((h: string) => (window as any).sale(h), sale); await e.ya(250);
  console.log('lista', await baja(e, 'Pasa a otro día', 110, false)); await e.ya(2250);
  e.son('aire'); await e.p.evaluate(() => (window as any).sale()); await cam(e, 1.08, 0, 40, 6, 14, -2); await e.ya(2000);
  e.son('golpe'); await e.color(MENTA); await e.di('Hoy, solo *una*'); await e.app.evaluate(() => window.scrollTo(0, 0)); await cam(e, 1.04, 0, 20, 4, -10, 1); await e.ya(1100);
  await e.toca(e.b('Hecho'), 100); e.son('campana'); await e.ya(1700);
  await e.fin('Tu día se acomoda a ti', 'Empieza gratis, sin crear cuenta'); await e.ya(2700);
});
