/** Qué se ve y qué suena en cada segundo. Lo usan la animación (video.tsx) y la mezcla (audio/momentos.mjs). */
import tiempos from './tiempos.json' with { type: 'json' };

export const ESCENAS = tiempos.escenas as unknown as { id: string; desde: number; dura: number; voz: number; palabras: [string, number, number][] }[];
export const DURA = tiempos.dura;
const limpio = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export const escena = (id: string) => ESCENAS.find((e) => e.id === id)!;
/** El segundo, dentro de su escena, en que se dice esa palabra. */
export function W(id: string, palabra: string, n = 0) {
  const p = escena(id).palabras.filter((x) => limpio(x[0]) === limpio(palabra))[n];
  if (!p) throw new Error(`Falta «${palabra}» en ${id}`);
  return p[1];
}

/** Los tramos 3D: primer y último cuadro en public/muestra (30 por segundo). */
export const TRES: Record<string, { de: number; a: number; titulos: [number, string, number][] }> = {
  procrast: { de: 0, a: 110, titulos: [[0.2, 'La procrastinación empuja', 2.95]] },
  pereza: { de: 111, a: 179, titulos: [[0.1, 'La pereza atrapa', 2.1]] },
  distrac: { de: 600, a: 734, titulos: [[0.2, 'Las distracciones jalan', 2.3], [2.75, '¡Fuera!', 4.4]] },
  cima: { de: 180, a: 253, titulos: [[0.15, '¡Salta!', 1.65]] },
  pila: { de: 254, a: 419, titulos: [[0.5, 'De hoy a mañana', 3.1], [3.3, 'Innegociable: se queda', 5.5]] },
};

/** Una toma dentro del celular: cuándo, qué pantalla, a qué altura mirar (en sus píxeles) y cuánto acercarse. */
export type Toma = { t: number; img: string; y: number; z: number };
export interface Recorrido { fondo: string; bola: [string, string]; titulos: [number, string][]; tomas: Toma[]; brote: 'saluda' | 'salto' | 'giro' | 'duerme'; lado: 1 | -1 }
const T = (t: number, img: string, y = 960, z = 1): Toma => ({ t: Math.max(0, t), img, y, z });
const en = (id: string) => (p: string, n = 0) => W(id, p, n) - 0.15;
const e = en('energia'), h = en('hoy'), f = en('enfoque'), s = en('salas'), c = en('crecer'), g = en('progreso'), m = en('mas');
export const RECORRIDOS: Record<string, Recorrido> = {
  energia: { fondo: '#FFE9CC', bola: ['#F8BFB0', '#F8DC8F'], brote: 'saluda', lado: 1, titulos: [[0.15, '¿Cuánta energía?']], tomas: [T(0, 't-hoy', 700, 1), T(e('cuánta'), 't-hoy', 1120, 1.6)] },
  hoy: {
    fondo: '#DDF0E2', bola: ['#BFE8CF', '#F8DC8F'], brote: 'salto', lado: -1,
    titulos: [[0.2, 'Tu día, sin listas eternas'], [h('misión'), 'Misión del día'], [h('frase'), 'Una frase del coach'], [h('pendientes'), 'Pendientes e ideas'], [h('sin'), 'Solo 2 minutos'], [h('toca'), 'Hoy descanso'], [h('nada', 1), 'Nada vuelve a cero'], [h('noche'), 'Cierre del día']],
    tomas: [T(0, 't-hoy', 700, 1), T(h('misión'), 't-hoy', 680, 1.5), T(h('frase'), 't-hoy', 320, 1.5), T(h('pendientes'), 't-hoy', 1575, 1.5), T(h('sin'), 'minimo/'), T(h('toca'), 'descanso/'), T(h('noche'), 'cierre')],
  },
  enfoque: {
    fondo: '#D6E9F5', bola: ['#CBE6F4', '#BFE8CF'], brote: 'duerme', lado: 1,
    titulos: [[0.2, 'Enfoque: 2 a 90 min'], [f('lluvia'), 'Lluvia, olas o río'], [f('sin'), 'Sin salir de la app'], [f('boca'), 'Boca abajo'], [f('respira'), 'Respira'], [f('rutinas'), 'Rutinas guiadas'], [f('invernadero'), 'Tu invernadero']],
    tomas: [T(0, 't-enfoque', 640, 1), T(f('dos'), 't-enfoque', 1185, 1.55), T(f('lluvia'), 't-enfoque', 1320, 1.55), T(f('sin'), 't-enfoque', 1690, 1.55), T(f('boca'), 'bocabajo'), T(f('respira'), 'respira'), T(f('rutinas'), 'rutinas'), T(f('invernadero'), 'invernadero')],
  },
  salas: { fondo: '#FBE0D8', bola: ['#F8BFB0', '#D6CBF4'], brote: 'saluda', lado: 1, titulos: [[0.2, 'Salas de 2 a 6'], [s('unirse'), 'Unirse es gratis']], tomas: [T(0, 'sala-crear'), T(s('dos'), 'sala/'), T(s('unirse'), 'sala')] },
  crecer: {
    fondo: '#E9E2F8', bola: ['#D6CBF4', '#BFE8CF'], brote: 'salto', lado: -1,
    titulos: [[0.2, 'Siembra tu meta'], [c('repasa'), 'Repaso con tarjetas'], [c('gana'), 'Postales de viaje'], [c('descubre'), '¿Qué planta eres?']],
    tomas: [T(0, 't-crecer', 700, 1), T(c('paso'), 't-crecer', 700, 1.4), T(c('repasa'), 't-crecer', 2220, 1.4), T(c('gana'), 't-crecer', 3320, 1.35), T(c('descubre'), 'resumen')],
  },
  progreso: {
    fondo: '#E2F2E6', bola: ['#BFE8CF', '#CBE6F4'], brote: 'giro', lado: 1,
    titulos: [[0.2, 'Tu semana en un minuto'], [g('año'), 'Tu año en colores'], [g('dónde'), 'Tu año con 10 minutos'], [g('días'), 'Tus días buenos'], [g('ritmo'), 'Tu ritmo por día'], [g('quién'), 'En quién te conviertes']],
    tomas: [T(0, 'semana'), T(g('año'), 't-progreso', 825, 1.45), T(g('dónde'), 't-progreso', 2230, 1.15), T(g('días'), 't-progreso', 3310, 1.45), T(g('ritmo'), 't-progreso', 4220, 1.4), T(g('quién'), 't-progreso', 5050, 1.45)],
  },
  mas: {
    fondo: '#FFF0D2', bola: ['#F8DC8F', '#F8BFB0'], brote: 'saluda', lado: -1,
    titulos: [[0.2, 'Calendario'], [m('metas'), 'Metas'], [m('revisión'), 'Revisión semanal'], [m('áreas'), 'Áreas y sistemas'], [m('viste'), 'Viste a Brote'], [m('apariencia'), 'Apariencia'], [m('guarda'), 'Copia de seguridad']],
    tomas: [T(0, 'calendario'), T(m('metas'), 'metas'), T(m('revisión'), 'revision'), T(m('áreas'), 't-mas', 940, 1.6), T(m('viste'), 'brote'), T(m('apariencia'), 'apariencia'), T(m('guarda'), 't-mas', 2480, 1.6)],
  },
};

export const E = { mano: W('estricto', 'modo') - 0.15, dias: W('estricto', 'siete') - 0.1, cumple: W('estricto', 'cumple') - 0.15, gana: W('estricto', 'gana') - 0.15 };
const z = en('cierre');
export const Z = { iconos: [z('calendario'), z('siri'), z('notion'), z('anki')], tus: z('tus'), sinR: z('sin'), internet: z('internet'), gratis: z('empieza'), plus: z('con', 1), garantia: z('quince'), prueba: z('prueba') };

export type Son = 'salto' | 'cae' | 'pop' | 'clic' | 'aire' | 'golpe' | 'campana' | 'carta' | 'premio' | 'gota';
const lista: [string, number, Son, number?][] = [];
const pon = (id: string, t: number, son: Son, nota = 0) => lista.push([id, t, son, nota]);
for (const t of [0.25, 0.95, 1.75]) pon('procrast', t, 'salto'); for (const t of [0.7, 1.4, 2.5]) pon('procrast', t, 'cae'); for (const t of [1.2, 1.55, 1.9, 2.35]) pon('procrast', t, 'golpe');
pon('pereza', 0, 'aire'); pon('pereza', 0.45, 'aire'); pon('pereza', 1.6, 'pop', 8); pon('pereza', 1.65, 'salto');
[0.1, 0.28, 0.46].forEach((t, i) => pon('distrac', t, 'pop', i * 2)); pon('distrac', 0.7, 'golpe'); pon('distrac', 1.5, 'aire'); pon('distrac', 2.35, 'salto'); [2.75, 2.82, 2.9].forEach((t, i) => pon('distrac', t, 'pop', i * 4)); pon('distrac', 2.75, 'campana'); pon('distrac', 3.2, 'cae');
pon('cima', 0.25, 'salto'); pon('cima', 0.6, 'cae'); pon('cima', 1.35, 'salto'); pon('cima', 1.6, 'aire'); pon('cima', 2.4, 'golpe');
[0, 1, 2, 3, 4].forEach((i) => pon('pila', 0.17 + i * 0.11, 'pop', i * 2)); [1.35, 2.35, 3.35, 4.35].forEach((t, i) => { pon('pila', t, 'clic'); pon('pila', t + 0.05, 'carta'); pon('pila', t + 0.62, 'pop', i * 3); });
for (const [id, r] of Object.entries(RECORRIDOS)) r.tomas.forEach((x, i) => { if (i === 0) pon(id, 0.05, 'aire'); else if (x.img === r.tomas[i - 1]!.img) pon(id, x.t, 'clic'); else { pon(id, x.t, 'carta'); pon(id, x.t + 0.2, 'pop', (i * 2) % 12); } });
pon('estricto', 0.05, 'aire'); pon('estricto', E.mano, 'golpe'); for (let i = 0; i < 8; i++) pon('estricto', E.cumple + i * 0.075, 'gota', i); pon('estricto', E.cumple + 0.65, 'campana'); pon('estricto', E.gana, 'golpe');
for (let i = 0; i < 9; i++) pon('estricto', E.gana + 0.15 + i * 0.08, 'premio', [0, 2, 4, 5, 7, 9, 11, 12, 14][i]);
Z.iconos.forEach((t, i) => pon('cierre', t, 'pop', i * 3)); pon('cierre', Z.tus, 'aire'); pon('cierre', Z.sinR, 'golpe'); pon('cierre', Z.internet, 'clic'); pon('cierre', Z.gratis, 'pop', 5);
for (let i = 0; i < 3; i++) { pon('cierre', Z.plus + i * 0.14, 'carta'); pon('cierre', Z.plus + 0.1 + i * 0.14, 'pop', i * 4); }
pon('cierre', Z.garantia, 'campana'); pon('cierre', Z.prueba, 'aire'); pon('cierre', Z.prueba + 0.25, 'salto'); pon('cierre', Z.prueba + 1.0, 'cae'); pon('cierre', Z.prueba + 1.1, 'premio', 7);
export const SONIDOS = lista.map(([id, t, son, nota]) => [Number((escena(id).desde + t).toFixed(3)), son, nota ?? 0] as const);
export const AMBIENTE = (() => { const d = escena('enfoque').desde, a = W('enfoque', 'lluvia'), b = W('enfoque', 'olas'), c2 = W('enfoque', 'río'); return [['rain', d + a, b - a + 0.1], ['waves', d + b, c2 - b + 0.1], ['river', d + c2, 1.4]] as const; })();
