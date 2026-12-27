import { describe, expect, it } from 'vitest';
import {
  addDays, daysBetween, EACH_SIDE, featuredWeek, goodDays, identitiesOf, indexPast, pixelOf, pixelsOf, rhythm, sameIdentity, scoreOf, sumPixels, tidyIdentity, votesSize, weekdayOf, weekStart, weekView,
  type DayState, type FocusSession, type Habit, type Item, type ItemLog, type LocalDate, type Past, type Task,
} from './index.ts';

const T = '2026-12-25T18:00:00Z';
const base = { user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0 };
const item = {
  ...base, system_id: null, micro_action: 'Lo mínimo', micro_seconds: 120, energy_level: 'medium' as const,
  target_value: null, unit: null, position: 0, paused_at: null,
};
const ALL = [0, 1, 2, 3, 4, 5, 6];
const habit = (id: string, weekdays: number[] | null = ALL, over: Partial<Habit> = {}): Habit => ({
  ...item, id, title: id, kind: 'habit', weekdays, due_on: null, identity: null, history: [{ from: '2026-01-01', weekdays, paused: false }], ...over,
});
const task = (id: string): Task => ({ ...item, id, title: id, kind: 'task', weekdays: null, due_on: null, identity: null });
const log = (item_id: string, local_date: LocalDate): ItemLog => ({ ...base, id: item_id + local_date, item_id, local_date, level: 'micro', value: null });
const dia = (local_date: LocalDate, over: Partial<DayState> = {}): DayState => ({
  ...base, id: local_date, local_date, energy: null, mood: null, rested: false, mission_id: null, closing_energy: null, good_things: [], closed_at: null, ...over,
});
const sesion = (local_date: LocalDate, minutes: number, kind: FocusSession['kind'] = 'timer'): FocusSession => ({
  ...base, id: local_date + kind + minutes, kind, title: null, item_id: null, local_date, started_at: `${local_date}T15:00:00Z`, ended_at: T,
  planned_seconds: minutes * 60, done_seconds: minutes * 60, strict: false, dried: false,
});
const past = (over: Partial<Past>): Past => ({ allItems: [], logs: [], days: [], sessions: [], pathSteps: [], reviews: [], ...over });
const HOY = '2026-12-25'; // viernes
const LUNES = '2026-12-21';
const range = (from: LocalDate, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

describe('un día', () => {
  const leer = habit('leer');
  const correr = habit('correr', [1, 3, 5]);
  const libre = habit('libre', null);
  const p = (days: DayState[], logs: ItemLog[], items: Item[] = [leer, correr, libre]) => indexPast({ allItems: items, logs, days });

  it('cuenta lo que tocaba y lo hecho de más, no lo que se ofrece sin exigirse', () => {
    expect(scoreOf(p([], [log('leer', HOY)]), HOY)).toEqual({ done: 1, planned: 2, ratio: 0.5, light: false });
    expect(scoreOf(p([], [log('leer', HOY), log('libre', HOY)]), HOY)).toMatchObject({ done: 2, planned: 3 });
    expect(scoreOf(p([], []), '2026-12-24')).toMatchObject({ done: 0, planned: 1, ratio: 0 }); // jueves: correr no toca
  });
  it('con energía baja o en descanso, uno solo completa el día; descansar sin hacer nada no cuenta', () => {
    expect(scoreOf(p([dia(HOY, { energy: 'low' })], [log('leer', HOY)]), HOY).ratio).toBe(1);
    expect(scoreOf(p([dia(HOY, { rested: true })], [log('leer', HOY)]), HOY).ratio).toBe(1);
    expect(scoreOf(p([dia(HOY, { rested: true })], []), HOY).ratio).toBeNull();
    expect(scoreOf(p([dia(HOY, { energy: 'low' })], []), HOY).ratio).toBe(0);
  });
  it('un hábito quitado conserva los días en que se hizo y no exige los demás', () => {
    const quitado = habit('leer', ALL, { deleted_at: T });
    expect(scoreOf(p([], [log('leer', HOY)], [quitado]), HOY)).toMatchObject({ done: 1, planned: 1, ratio: 1 });
    expect(scoreOf(p([], [], [quitado]), HOY).ratio).toBeNull();
  });
});

describe('tu semana', () => {
  it('empieza en lunes', () => {
    expect(weekStart(HOY)).toBe(LUNES);
    expect(weekStart(LUNES)).toBe(LUNES);
    expect(weekStart('2026-12-27')).toBe(LUNES); // domingo
    expect(weekStart('2027-01-01')).toBe('2026-12-28');
  });
  // Semana del 14 al 20 contada a mano.
  const [l, m, x, j, v, s, d] = range('2026-12-14', 7) as [string, string, string, string, string, string, string];
  const datos = past({
    allItems: [habit('leer'), habit('correr', [1, 3, 5]), habit('dibujar', ALL, { position: 1 }), task('pagar')],
    logs: [
      ...[l, m, x, j, s].map((q) => log('leer', q)), log('correr', l), ...[m, d].map((q) => log('dibujar', q)), log('pagar', m),
      log('leer', LUNES), log('leer', '2026-12-13'), // de otras semanas
    ],
    days: [
      dia(l, { mood: 3, closing_energy: 2, good_things: ['Llovió'] }), dia(m, { mood: 5, closing_energy: 4 }), dia(j, { energy: 'low' }),
      dia(v, { rested: true, mood: 4 }), dia(d, { good_things: ['Almuerzo en familia', 'Dormí bien'] }), dia(LUNES, { mood: 1 }),
    ],
    sessions: [sesion(m, 25), sesion(m, 10, 'routine'), { ...sesion(s, 1), done_seconds: 119 }, sesion(x, 3, 'breathe'), sesion(LUNES, 90)],
    pathSteps: [l, m, '2026-12-21'].map((local_date, i) => ({ ...base, id: `p${i}`, path_id: 'p', step_id: `${i}`, local_date })),
    reviews: [m, m, d].map((local_date, i) => ({ ...base, id: `r${i}`, card_id: `c${i}`, local_date, answer: 'good' as const })),
  });
  const vista = weekView(datos, indexPast(datos), l, HOY);

  it('cada número coincide con el contado a mano', () => {
    expect(vista).toMatchObject({
      from: l, to: d, open: false, actions: 9, activeDays: 6, focus: 36, breaths: 1, pathSteps: 2, reviewed: 3,
      mood: { mean: 4, days: 3 }, energy: { mean: 3, days: 2 }, empty: false,
    });
    expect(vista.days.map((q) => q.actions)).toEqual([2, 3, 1, 1, 0, 1, 1]);
    expect(vista.days.map((q) => q.mood)).toEqual([3, 5, null, null, 4, null, null]);
    expect(vista.good.map((g) => g.text)).toEqual(['Llovió', 'Almuerzo en familia', 'Dormí bien']);
    expect(vista.sessions).toHaveLength(3);
  });
  it('destaca lo que más se hizo y propone aflojar una sola cosa', () => {
    expect(vista.top).toMatchObject({ habit: { id: 'leer' }, done: 5, planned: 6 }); // el viernes descansó
    // dibujar: 2 hechos y faltó lunes, miércoles y sábado; el jueves tenía energía baja y el viernes descansó
    expect(vista.tight).toMatchObject({ habit: { id: 'dibujar' }, done: 2, planned: 5 });
  });
  it('la semana en curso no cuenta hoy ni lo que falta como olvido', () => {
    const datos2 = past({ allItems: [habit('leer')], logs: [log('leer', LUNES)] });
    const w = weekView(datos2, indexPast(datos2), LUNES, '2026-12-23');
    expect(w.open).toBe(true);
    expect(w.days.map((q) => q.future)).toEqual([false, false, false, true, true, true, true]);
    expect(w.tight).toBeNull(); // un solo día sin marcar
  });
  it('lunes y martes muestra la que terminó; desde el miércoles, la que corre', () => {
    const con = (...dias: string[]) => past({ logs: dias.map((q) => log('leer', q)) });
    expect(featuredWeek(con(d, LUNES), LUNES)).toBe(l);
    expect(featuredWeek(con(d, LUNES), '2026-12-22')).toBe(l);
    expect(featuredWeek(con(d, LUNES), '2026-12-23')).toBe(LUNES);
    expect(featuredWeek(con(d), HOY)).toBe(l); // esta aún no tiene nada
    expect(featuredWeek(con(LUNES), LUNES)).toBe(LUNES); // recién empieza con la app
    expect(featuredWeek(con(), HOY)).toBe(LUNES);
  });
});

describe('el año', () => {
  const leer = habit('leer', [1, 2, 3, 4, 5], { history: [{ from: '2026-12-01', weekdays: [1, 2, 3, 4, 5], paused: false }] });
  const p = indexPast({
    allItems: [leer, habit('libre', null, { history: [{ from: '2026-12-01', weekdays: null, paused: false }] })],
    logs: [log('leer', '2026-12-02'), log('leer', '2026-12-05')],
    days: [dia('2026-12-02', { mood: 5 }), dia('2026-12-03', { mood: 2, rested: true })],
  });
  const kind = (view: Parameters<typeof pixelOf>[1], day: string) => pixelOf(p, view, day, HOY).kind;

  it('tiene todos sus días, también en bisiesto', () => {
    expect(pixelsOf(p, 'mood', 2026, HOY)).toHaveLength(365);
    expect(pixelsOf(p, 'mood', 2028, HOY)).toHaveLength(366);
  });
  it('distingue lo que no se marcó de lo que no tocaba, el descanso y lo que no ha llegado', () => {
    const uno = { habit: 'leer' };
    expect(pixelOf(p, uno, '2026-12-02', HOY)).toMatchObject({ kind: 'value', level: 5 });
    expect(kind(uno, '2026-12-05')).toBe('value'); // sábado: lo hizo sin que tocara
    expect(kind(uno, '2026-12-04')).toBe('none');
    expect(kind(uno, '2026-12-06')).toBe('off');
    expect(kind(uno, '2026-12-03')).toBe('rest');
    expect(kind(uno, '2026-11-30')).toBe('before');
    expect(kind(uno, '2026-12-26')).toBe('future');
    expect(kind({ habit: 'libre' }, '2026-12-04')).toBe('free');
    expect(kind('mood', '2026-12-04')).toBe('none');
    expect(kind('mood', '2026-11-30')).toBe('before');
    expect(kind('all', '2026-12-03')).toBe('rest');
    expect(kind('all', '2026-12-06')).toBe('off');
  });
  it('el color sube con la parte cumplida y nunca se pasa', () => {
    const cinco = ['a', 'b', 'c', 'd', 'e'].map((id) => habit(id));
    const nivel = (n: number) => pixelOf(indexPast({ allItems: cinco, logs: cinco.slice(0, n).map((h) => log(h.id, '2026-12-01')), days: [] }), 'all', '2026-12-01', HOY).level;
    expect([0, 1, 2, 3, 4, 5].map(nivel)).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('el resumen promedia solo los días que cuentan, y hoy no resta', () => {
    const diciembre = pixelsOf(p, { habit: 'leer' }, 2026, HOY);
    // Lunes a viernes del 1 al 24, sin el descanso del 3: 17 días. Más el sábado 5.
    expect(sumPixels(diciembre)).toEqual({ count: 2, of: 18, mean: 2 / 18 });
    expect(sumPixels(pixelsOf(p, 'mood', 2026, HOY))).toEqual({ count: 2, of: 2, mean: 3.5 });
  });
});

/** Azar repetible: la prueba da siempre lo mismo. */
function azar(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('qué va con tus días buenos', () => {
  const inicio = '2026-09-01';
  /** Con el hábito en días alternos: ánimo `a` con él y `b` sin él. */
  const alterno = (n: number, a: number[], b: number[]) => {
    const dias = range(inicio, n);
    return indexPast({
      allItems: [habit('leer')], logs: dias.filter((_, i) => i % 2 === 0).map((q) => log('leer', q)),
      days: dias.map((q, i) => dia(q, { mood: i % 2 === 0 ? a[(i / 2) % a.length]! : b[((i - 1) / 2) % b.length]! })),
    });
  };
  it('calla hasta tener 14 días con el hábito y 14 sin él', () => {
    expect(EACH_SIDE).toBe(14);
    const con27 = goodDays(alterno(27, [5, 4], [2, 1]), HOY);
    expect(con27.found).toEqual([]);
    expect(con27.waiting).toMatchObject([{ with: 14, without: 13 }]);
    const con28 = goodDays(alterno(28, [5, 4], [2, 1]), HOY);
    expect(con28.waiting).toEqual([]);
    expect(con28.found).toMatchObject([{ with: { n: 14, mean: 4.5 }, without: { n: 14, mean: 1.5 }, diff: 3 }]);
  });
  it('dice también cuando el ánimo es más bajo con el hábito', () => {
    expect(goodDays(alterno(40, [2, 1], [5, 4]), HOY).found[0]?.diff).toBe(-3);
  });
  it('no cuenta una diferencia que el azar explica ni una demasiado chica', () => {
    const parecido = goodDays(alterno(40, [1, 5, 3, 4], [5, 1, 3, 3]), HOY);
    expect(parecido.found).toEqual([]);
    expect(parecido.unclear).toHaveLength(1);
    expect(goodDays(alterno(360, [4, 4, 4, 4, 5], [4]), HOY).found).toEqual([]); // 0,2 puntos, aunque sea constante
  });
  it('solo entran días con cierre en que el hábito se ofrecía y sin descanso', () => {
    const dias = range('2026-12-01', 14); // dos semanas
    const p = indexPast({
      allItems: [habit('correr', [1, 3, 5])], logs: [log('correr', '2026-12-02')],
      days: dias.slice(0, 10).map((q) => dia(q, { mood: 3, rested: q === '2026-12-04' })),
    });
    // Del 1 al 10 tocaba el 2, 4, 7 y 9; el 4 descansó.
    expect(goodDays(p, HOY).waiting).toMatchObject([{ with: 1, without: 2 }]);
  });

  /** Cuántas veces, en personas inventadas sin ninguna relación real, aparece al menos una. */
  function falsos(personas: number, dias: number, racha: number) {
    const r = azar(7);
    const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const items = Array.from({ length: 8 }, (_, i) => habit(`h${i}`));
    const fechas = range(addDays(HOY, 1 - dias), dias);
    let veces = 0;
    for (let n = 0; n < personas; n++) {
      const on = items.map(() => r() < 0.6);
      let z = normal();
      const logs: ItemLog[] = [];
      const days = fechas.map((q) => {
        items.forEach((h, i) => {
          if (r() > racha) on[i] = r() < 0.6;
          if (on[i]) logs.push(log(h.id, q));
        });
        z = racha * z + Math.sqrt(1 - racha ** 2) * normal();
        return dia(q, { mood: Math.min(5, Math.max(1, Math.round(3.4 + 0.9 * z))) });
      });
      if (goodDays(indexPast({ allItems: items, logs, days }), HOY).found.length) veces++;
    }
    return veces / personas;
  }
  it('con ánimo al azar y 8 hábitos inventa algo en cerca del 5 % de los casos', () => {
    expect(falsos(400, 90, 0)).toBeLessThan(0.08);
  });
  it('también cuando el ánimo y los hábitos vienen por rachas', () => {
    expect(falsos(400, 120, 0.6)).toBeLessThan(0.08);
  });
});

describe('tu ritmo por día', () => {
  const con = (dias: number, hecho: (day: string) => boolean, items = [habit('leer', ALL, { history: [{ from: addDays(HOY, -dias), weekdays: ALL, paused: false }] })]) =>
    indexPast({ allItems: items, logs: range(addDays(HOY, -dias), dias).filter(hecho).map((q) => log('leer', q)), days: [] });

  it('va de lunes a domingo, hasta ayer', () => {
    const r = rhythm(con(28, (q) => weekdayOf(q) !== 0), HOY);
    expect(r.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(r.days.map((d) => d.n)).toEqual([4, 4, 4, 4, 4, 4, 4]);
    expect(r.days.at(-1)?.mean).toBe(0);
  });
  it('espera cuatro semanas antes de nombrar el mejor día', () => {
    const martes = (q: string) => weekdayOf(q) === 2;
    expect(rhythm(con(20, martes), HOY)).toMatchObject({ best: [], left: 8 });
    expect(rhythm(con(28, martes), HOY)).toMatchObject({ best: [2], left: 0 });
  });
  it('nombra hasta dos; con la semana pareja no elige', () => {
    expect(rhythm(con(56, (q) => [2, 4].includes(weekdayOf(q))), HOY).best).toEqual([2, 4]);
    expect(rhythm(con(56, () => true), HOY).best).toEqual([]);
    expect(rhythm(con(56, (q) => [2, 3, 4].includes(weekdayOf(q))), HOY).best).toEqual([]);
  });
  it('mira solo las últimas 12 semanas y no se rompe sin datos', () => {
    expect(rhythm(con(200, () => true), HOY).days.every((d) => d.n === 12)).toBe(true);
    expect(rhythm(indexPast({ allItems: [], logs: [], days: [] }), HOY)).toMatchObject({ best: [], left: 28 });
  });
});

describe('en quién te estás convirtiendo', () => {
  it('escribirlo de distintas formas da lo mismo', () => {
    expect(tidyIdentity('  que  lee cada día. ')).toBe('alguien que lee cada día');
    expect(sameIdentity('Alguien que lee', 'que lee')).toBe(true);
    expect(sameIdentity('lectora', 'lector')).toBe(false);
    expect(sameIdentity(null, null)).toBe(false);
    expect(tidyIdentity('  ')).toBe('');
  });
  it('suma los votos de sus hábitos desde siempre; quitar un hábito no resta', () => {
    const items = [
      habit('leer', ALL, { identity: 'alguien que lee' }), habit('subrayar', ALL, { identity: 'Alguien que lee', deleted_at: T }),
      habit('correr', ALL, { identity: 'alguien que se mueve' }), habit('suelto'), task('pagar'),
    ];
    const logs = [...range('2026-10-01', 10), HOY].map((q) => log('leer', q)).concat(log('subrayar', '2026-01-05'), log('correr', HOY), log('suelto', HOY), log('pagar', HOY));
    const votos = identitiesOf({ allItems: items, logs }, HOY);
    expect(votos.map((i) => [i.name, i.votes, i.recent, i.habits.map((h) => h.id)])).toEqual([
      ['alguien que lee', 12, 1, ['leer']], ['alguien que se mueve', 1, 1, ['correr']],
    ]);
  });
  it('el dibujo crece con los votos', () => {
    expect([0, 1, 7, 21, 50, 100, 200, 999].map(votesSize)).toEqual([0, 0, 1, 2, 3, 4, 5, 5]);
  });
});

describe('contra una cuenta aparte', () => {
  /** Medio año de datos al azar, contado de otra forma: recorriendo cada marca sin usar el índice. */
  const r = azar(42);
  const desde = '2026-07-01';
  const fechas = range(desde, 178); // hasta hoy
  const items = [habit('a'), habit('b', [1, 3, 5]), habit('c', [6, 0]), habit('d', null)];
  const logs = fechas.flatMap((q) => items.filter(() => r() < 0.55).map((h) => log(h.id, q)));
  const days = fechas.filter(() => r() < 0.8).map((q) => dia(q, {
    mood: r() < 0.9 ? 1 + Math.floor(r() * 5) : null, rested: r() < 0.08, energy: r() < 0.2 ? 'low' : 'medium',
  }));
  const datos = past({ allItems: items, logs, days });
  const p = indexPast(datos);
  const toca = (id: string, q: string) => ({ a: true, b: [1, 3, 5].includes(new Date(`${q}T12:00:00Z`).getUTCDay()), c: [6, 0].includes(new Date(`${q}T12:00:00Z`).getUTCDay()), d: false })[id];
  const parte = (q: string) => {
    let hechos = 0;
    let total = 0;
    for (const h of items) {
      const hecho = logs.some((l) => l.item_id === h.id && l.local_date === q);
      if (hecho) hechos += 1;
      if (hecho || toca(h.id, q)) total += 1;
    }
    const estado = days.find((d) => d.local_date === q);
    if (total === 0 || (estado?.rested && hechos === 0)) return null;
    if (estado?.rested || estado?.energy === 'low') return hechos > 0 ? 1 : 0;
    return hechos / total;
  };
  it('el año y el ritmo dan lo mismo', () => {
    expect(fechas.at(-1)).toBe(HOY);
    for (const q of fechas.slice(0, -1)) expect(pixelOf(p, 'all', q, HOY).value ?? null).toBe(parte(q));
    for (const { weekday, mean } of rhythm(p, HOY).days) {
      const lista = fechas.filter((q) => q < HOY && daysBetween(q, HOY) <= 84 && new Date(`${q}T12:00:00Z`).getUTCDay() === weekday).map(parte).filter((x) => x !== null);
      expect(mean).toBeCloseTo(lista.reduce((a, b) => a + b, 0) / lista.length, 10);
    }
  });
  it('cada semana suma lo mismo que el total', () => {
    const semanas = Array.from({ length: 26 }, (_, i) => weekView(datos, p, addDays(weekStart(desde), i * 7), HOY));
    expect(semanas.reduce((n, w) => n + w.actions, 0)).toBe(logs.length);
    expect(semanas.reduce((n, w) => n + (w.mood?.days ?? 0), 0)).toBe(days.filter((d) => d.mood !== null).length);
  });
  it('los días con y sin cada hábito dan lo mismo', () => {
    const { found, unclear } = goodDays(p, HOY);
    for (const c of [...found, ...unclear]) {
      const con: number[] = [];
      const sin: number[] = [];
      for (const d of days) {
        if (d.mood === null) continue;
        if (logs.some((l) => l.item_id === c.habit.id && l.local_date === d.local_date)) con.push(d.mood);
        else if (!d.rested && (toca(c.habit.id, d.local_date) || c.habit.id === 'd')) sin.push(d.mood);
      }
      expect([c.with.n, c.without.n]).toEqual([con.length, sin.length]);
      expect(c.with.mean).toBeCloseTo(con.reduce((a, b) => a + b, 0) / con.length, 10);
      expect(c.without.mean).toBeCloseTo(sin.reduce((a, b) => a + b, 0) / sin.length, 10);
    }
    expect(found.length + unclear.length).toBeGreaterThan(2);
  });
});
