import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FOUNDER_PRICE, PRICES, PRICES_COP } from '../src/config/plans.ts';
import { APP_NAME } from '../src/config/brand.ts';
import { BUILT, FREE, usd } from '../src/domain/index.ts';
import { es } from '../src/i18n/es.ts';
import { DATOS, faltan } from './datos.ts';
import { cuentas, enPesos } from './precios.ts';
import { documento, PAGINAS } from './sitio.tsx';

const html = Object.fromEntries(PAGINAS.map((p) => [p.archivo, documento(p)])) as Record<string, string>;
const texto = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

it('las cuentas del precio salen de los dos precios y no exageran', () => {
  expect(cuentas()).toEqual({ mes: 'US$7.99', anio: 'US$44.99', doceMeses: 'US$95.88', porcentaje: 53, alMes: 'US$3.75', ahorrado: 'US$50.89', mesesGratis: 6 });
  expect(enPesos()).toEqual({ mes: '$24.900', anio: '$129.000', doceMeses: '$298.800', porcentaje: '56,8', fundador: '$159.000' });
  expect(PRICES_COP.year).toBeLessThan(PRICES_COP.month * 6);
  expect([FOUNDER_PRICE / PRICES.year, PRICES_COP.founder / PRICES_COP.year].map((n) => n.toFixed(2))).toEqual(['1.22', '1.23']);
  expect(PRICES.year).toBeLessThan(PRICES.month * 6); // lo dice el título de la sección
  expect(cuentas({ month: 5, year: 40 })).toMatchObject({ mes: 'US$5', anio: 'US$40', doceMeses: 'US$60', porcentaje: 33 });
  expect(usd(40.5)).toBe('US$40.50');
});
it('cada módulo aparece una vez, del lado que le toca, y sin contadores que comparen', () => {
  const [plus, gratis] = html['index.html']!.split('<div class="gratis"') as [string, string];
  for (const m of BUILT) {
    const fila = `<strong>${es.modules[m.id][0]}</strong>`;
    expect([gratis.split(fila).length - 1, plus.split(fila).length - 1], m.id).toEqual(FREE.has(m.id) ? [1, 0] : [0, 1]);
  }
  // «14 y 16 funciones» se leía como si Plus sumara dos.
  expect(texto(html['index.html']!)).not.toMatch(/\d+ funciones/);
});
it('el precio lleva al lado cómo se cobra, que se renueva y la garantía', () => {
  const venta = texto(html['index.html']!);
  for (const t of ['Se paga completo una vez al año', 'se renueva sola hasta que la canceles', '15 días siguientes a la compra', 'con los impuestos de tu país si aplican']) expect(venta).toContain(t);
  // La garantía se dice siempre como de la web, y sus condiciones van bajo los botones de compra.
  expect(html['index.html']!.split('class="letra"')[1]).toContain('15 días de garantía en la web');
});
it('un solo llamado principal, siete partes y ningún precio viejo', () => {
  const pagina = html['index.html']!, venta = texto(pagina);
  expect(venta.split('Probar 2 minutos gratis').length - 1).toBe(2);
  for (const viejo of ['6.99', 'US$39', '19.99', '83.88']) expect(venta).not.toContain(viejo);
  expect(pagina).toContain(`<title>${APP_NAME}: Hábitos sin culpa</title>`);
  expect(/name="description" content="([^"]+)"/.exec(pagina)![1]!.length).toBeLessThanOrEqual(150);
  expect(pagina).toContain('data-moneda="usd"');
});
it('la política nombra a cada proveedor y el mínimo que pide la ley', () => {
  const politica = texto(html['privacidad.html']!);
  for (const t of ['Supabase', 'Resend', 'Cloudflare', 'Hotmart', 'Google y Apple', 'no estás obligado', '10 días hábiles', '15 días hábiles', 'Superintendencia de Industria y Comercio', 'Rige desde']) expect(politica).toContain(t);
});
it('«Borrar mi cuenta» dice lo que pide Google Play, y «Soporte» cómo cancelar en cada lugar', () => {
  const borrar = texto(html['borrar-cuenta.html']!), soporte = texto(html['soporte.html']!);
  for (const t of [es.account.remove, es.account.removeYes, 'Si ya no tienes la app', 'Qué se borra', 'Qué se conserva', 'borrar la cuenta no detiene el cobro']) expect(borrar).toContain(t);
  for (const t of ['iPhone:', 'Android:', 'Web:', 'Restaurar compras', 'Copia de seguridad']) expect(soporte).toContain(t);
});
it('todo enlace interno existe y nada se carga de afuera', () => {
  for (const [archivo, pagina] of Object.entries(html)) {
    for (const [, destino] of pagina.matchAll(/href="([^"]+)"/g)) {
      const [a, ancla] = destino!.split('#') as [string, string?];
      if (/^(https:|mailto:)/.test(a) || /\.(png|css)$/.test(a)) continue;
      const otra = html[a || archivo];
      expect(otra, `${archivo} → ${destino}`).toBeDefined();
      if (ancla) expect(otra, `${archivo} → ${destino}`).toContain(`id="${ancla}"`);
    }
    expect(pagina).not.toMatch(/(src|srcSet|srcset)="https?:/);
  }
});
it('lo que falta no se ve: su frase se esconde hasta que Administración la complete', () => {
  for (const pagina of Object.values(html)) {
    expect(pagina).not.toContain('noindex');
    expect(pagina).not.toContain('Borrador');
    expect(pagina).toContain('src="legal.js"');
    for (const [, dato] of pagina.matchAll(/class="falta"([^>]*)>/g)) expect(dato).toContain('data-owner');
  }
  expect(readFileSync('web/sitio.css', 'utf8')).toContain(':is(p, tr):has(.falta)');
  expect(faltan({ ...DATOS, site: '  ' })).toContain('site');
  expect(readFileSync('scripts/web.ts', 'utf8')).toContain("'--publicar') && huecos.length) throw");
});
