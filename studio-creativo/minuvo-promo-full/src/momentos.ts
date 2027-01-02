/** Cuándo pasa cada cosa, en segundos dentro de su escena. Lo usan la animación y el sonido. */
import tiempos from './tiempos.json' with { type: 'json' };

export const ESCENAS = tiempos.escenas as unknown as { id: string; desde: number; dura: number; palabras: [string, number, number][] }[];
export const DURA = tiempos.dura;
const limpio = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export const escena = (id: string) => ESCENAS.find((e) => e.id === id)!;
/** El segundo, dentro de la escena, en que empieza esa palabra. */
export function W(id: string, palabra: string, n = 0) {
  const p = escena(id).palabras.filter((x) => limpio(x[0]) === limpio(palabra))[n];
  if (!p) throw new Error(`Falta «${palabra}» en ${id}`);
  return p[1];
}

const c = 'culpa', p = 'pila', m = 'minimo', f = 'enfoque', s = 'salas', g = 'metas', e = 'estricto', z = 'cierre';
export const M = {
  culpa: { racha: W(c, 'racha'), lista: W(c, 'lista'), notis: W(c, 'notificaciones'), culpa: W(c, 'culpa'), brote: W(c, 'él'), salir: W(c, 'vamos'), saltos: [W(c, 'racha') - 0.1, W(c, 'notificaciones') + 0.15, W(c, 'rojo') + 0.25, W(c, 'culpa') - 0.05] },
  pila: {
    cuanta: W(p, 'cuánta'), baja: W(p, 'baja'), media: W(p, 'media'), alta: W(p, 'alta'), cabe: W(p, 'lo'), fin: W(p, 'lo', 1),
    pasan: [0, 1, 2, 3].map((i) => W(p, 'pasa') + i * 0.82), inneg: W(p, 'innegociable'), confirma: W(p, 'confirmas'), menos: W(p, 'menos'),
  },
  minimo: { sin: W(m, 'sin'), solo: W(m, 'solo'), salta: W(m, 'dos') - 0.15, toca: W(m, 'dos') + 0.75, minimo: W(m, 'mínimo'), luz: W(m, 'enciende'), descansa: W(m, 'toca'), nada: W(m, 'nada'), cero: W(m, 'cero') },
  enfoque: { audifonos: W(f, 'audífonos'), dos: W(f, 'dos'), noventa: W(f, 'noventa'), lluvia: W(f, 'lluvia'), olas: W(f, 'olas'), rio: W(f, 'río'), campana: W(f, 'campana') },
  salas: { solo: W(s, 'solo'), sala: W(s, 'sala'), dos: W(s, 'dos'), amigos: W(s, 'amigos'), gratis: W(s, 'gratis'), llegan: [0, 1, 2, 3, 4].map((i) => W(s, 'sala') + i * 0.38), choca: W(s, 'gratis') + 0.35, choca2: W(s, 'contigo') + 0.2 },
  metas: { siembra: W(g, 'siembra'), flor: W(g, 'flor'), animo: W(g, 'ánimo'), cumple: W(g, 'cumplimiento'), ano: W(g, 'año'), paso: W(g, 'paso') },
  estricto: {
    mano: W(e, 'mano'), modo: W(e, 'modo'), siete: W(e, 'siete'), noventa: W(e, 'noventa'), cumple: W(e, 'cumple'), gana: W(e, 'gana'),
    premios: ['cinta', 'farol', 'laurel', 'antifaz', 'telescopio', 'corona', 'alas', 'trofeo'].map((x) => W(e, x)),
  },
  cierre: {
    iconos: [W(z, 'calendario'), W(z, 'siri'), W(z, 'notion'), W(z, 'anki')], tus: W(z, 'tus'), sinR: W(z, 'sin'), gratis: W(z, 'empieza'), plus: W(z, 'con', 1), garantia: W(z, 'quince'), prueba: W(z, 'prueba'), web: W(z, 'en', 2),
  },
};

export type Son = 'salto' | 'cae' | 'pop' | 'clic' | 'aire' | 'golpe' | 'campana' | 'carta' | 'premio' | 'choque' | 'gota';
const lista: [string, number, Son, number?][] = [];
const pon = (id: string, t: number, son: Son, nota = 0) => lista.push([id, t, son, nota]);
for (const t of M.culpa.saltos) { pon(c, t, 'salto'); pon(c, t + 0.8, 'cae'); }
pon(c, M.culpa.racha, 'golpe'); pon(c, M.culpa.culpa, 'golpe'); pon(c, M.culpa.brote, 'pop', 4); pon(c, M.culpa.salir, 'aire');
[M.pila.baja, M.pila.media, M.pila.alta].forEach((t, i) => pon(p, t, 'clic', i)); pon(p, M.pila.cabe + 0.5, 'aire');
M.pila.pasan.forEach((t, i) => { pon(p, t, 'clic'); pon(p, t + 0.1, 'carta'); pon(p, t + 0.62, 'pop', i * 2); });
pon(p, M.pila.inneg, 'campana'); pon(p, M.pila.confirma, 'clic'); pon(p, M.pila.confirma + 0.1, 'premio', 5); pon(p, M.pila.menos, 'salto'); pon(p, M.pila.menos + 0.8, 'cae');
pon(m, M.minimo.solo, 'golpe'); pon(m, M.minimo.salta, 'salto'); pon(m, M.minimo.toca, 'clic'); pon(m, M.minimo.toca, 'cae'); pon(m, M.minimo.toca + 0.1, 'premio', 3); pon(m, M.minimo.luz, 'aire'); pon(m, M.minimo.descansa, 'aire'); pon(m, M.minimo.cero, 'campana');
pon(f, M.enfoque.audifonos, 'pop', 3); for (let i = 0; i < 6; i++) pon(f, M.enfoque.dos + ((M.enfoque.noventa - M.enfoque.dos) * i) / 5, 'clic', i);
for (const t of [M.enfoque.lluvia, M.enfoque.olas, M.enfoque.rio]) pon(f, t, 'aire'); pon(f, M.enfoque.campana, 'campana');
M.salas.llegan.forEach((t, i) => { pon(s, t, 'salto'); pon(s, t + 0.45, 'pop', i * 2); }); pon(s, M.salas.choca, 'choque'); pon(s, M.salas.choca2, 'choque');
for (let i = 0; i < 6; i++) pon(g, M.metas.flor + i * 0.14, 'pop', i * 2); pon(g, M.metas.animo, 'carta'); pon(g, M.metas.cumple, 'carta'); pon(g, M.metas.ano, 'aire'); for (let i = 0; i < 12; i++) pon(g, M.metas.ano + 0.2 + i * 0.09, 'gota', i);
pon(e, M.estricto.mano, 'golpe'); pon(e, M.estricto.modo, 'golpe'); for (let i = 0; i < 12; i++) pon(e, M.estricto.siete + ((M.estricto.noventa - M.estricto.siete) * i) / 11, 'clic', i);
for (let i = 0; i < 8; i++) pon(e, M.estricto.cumple + 0.15 + i * 0.075, 'gota', i); pon(e, M.estricto.cumple + 0.75, 'campana'); pon(e, M.estricto.gana, 'golpe');
M.estricto.premios.forEach((t, i) => { pon(e, t, 'premio', [0, 2, 4, 5, 7, 9, 11, 12][i]); });
M.cierre.iconos.forEach((t, i) => pon(z, t, 'pop', i * 3)); pon(z, M.cierre.tus, 'aire'); pon(z, M.cierre.sinR, 'golpe'); pon(z, M.cierre.gratis, 'pop', 5);
for (let i = 0; i < 3; i++) { pon(z, M.cierre.plus + i * 0.16, 'carta'); pon(z, M.cierre.plus + 0.1 + i * 0.16, 'pop', i * 4); }
pon(z, M.cierre.garantia, 'campana'); pon(z, M.cierre.prueba, 'aire'); pon(z, M.cierre.prueba + 0.3, 'salto'); pon(z, M.cierre.prueba + 1.1, 'cae'); pon(z, M.cierre.web, 'premio', 7);
/** Los efectos con su segundo en el video. */
export const SONIDOS = lista.map(([id, t, son, nota]) => [Number((escena(id).desde + t).toFixed(3)), son, nota ?? 0] as const);
export const AMBIENTE = (() => { const d = escena(f).desde, x = M.enfoque; return [['rain', d + x.lluvia, x.olas - x.lluvia + 0.1], ['waves', d + x.olas, x.rio - x.olas + 0.1], ['river', d + x.rio, x.campana - x.rio + 0.3]] as const; })();
