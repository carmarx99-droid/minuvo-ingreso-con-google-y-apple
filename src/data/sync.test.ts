import 'fake-indexeddb/auto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { v4 } from 'uuid';
import { openServer, type Server } from '../../supabase/tests/base.ts';
import { addDays } from '../domain/index.ts';
import { openDb } from './db.ts';
import { createRepo, TABLES } from './repo.ts';
import { createSync, type Account, type Remote } from './sync.ts';

const HOY = '2026-12-25';
let server: Server;
let ana: Account;
let n = 0;
beforeAll(async () => { server = await openServer(); }, 60_000);
afterAll(() => server.close());
beforeEach(async () => { ana = { id: await server.person(), email: 'ana@ejemplo.test' }; });

/** Un teléfono con su propia base y su propio reloj. */
async function phone(skew = 0) {
  const db = openDb(`s${n++}`);
  const state = { ms: Date.parse('2026-12-25T15:00:00Z') + skew, day: HOY, online: true, who: ana };
  const clock = { now: () => new Date(state.ms).toISOString(), today: () => state.day, time: () => '10:00', timeZone: 'America/Bogota' };
  const repo = createRepo(db, clock);
  const net = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => (...a: A) => (state.online ? f(...a) : Promise.reject(new TypeError('sin red')));
  const remote: Remote = { push: net((c) => server.push(state.who.id, c)), pull: net((since) => server.pull(state.who.id, since, 7)) };
  await repo.start();
  const allowed = { on: true, denied: 0 };
  const sync = createSync(db, clock, remote, { open: () => allowed.on, denied: () => { allowed.denied += 1; } });
  return {
    db, repo, sync, state, allowed,
    join: (how: 'add' | 'replace' = 'add', who = ana) => { state.who = who; return sync.join(who, how).then(() => sync.run()); },
    all: async () => Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, (await db.table<{ id: string }>(t).toArray()).sort((a, b) => (a.id < b.id ? -1 : 1))] as const))),
    waiting: () => db.outbox.count(),
    titles: async () => (await db.items.toArray()).filter((i) => i.deleted_at === null).map((i) => i.title).sort(),
  };
}
type Phone = Awaited<ReturnType<typeof phone>>;
const leer = { title: 'Leer', micro_action: 'Abrir el libro' };
const agua = { title: 'Tomar agua', micro_action: 'Llenar el vaso' };

describe('unir un teléfono con una cuenta', () => {
  it('sube lo que ya había, a nombre de la cuenta', async () => {
    const a = await phone();
    const habit = await a.repo.addHabit(leer);
    await a.repo.mark(habit.id, 'full');
    await a.repo.setDay({ energy: 'low' });
    await a.repo.receivePostcard();
    const path = await a.repo.savePath({ name: 'Camino', note: '', color: 'sky', template: 'x', steps: [{ id: 'uno', title: 'Uno', action: '', why: '' }] });
    await a.repo.doStep(path.id, 'uno');
    await a.join();
    expect(await a.waiting()).toBe(0);
    const { rows } = await server.pull(ana.id);
    expect(rows.map(([t]) => t).sort()).toEqual(['day_states', 'item_logs', 'items', 'path_steps', 'paths', 'postcards', 'profiles']);
    expect(new Set(rows.map(([, r]) => r['user_id']))).toEqual(new Set([ana.id]));
    // Lo que se escriba después usa los mismos identificadores: no duplica el día ni el paso.
    await a.repo.setDay({ energy: 'high' });
    const [again] = await a.db.paths.toArray();
    await a.repo.undoStep(again!.id, 'uno');
    await a.sync.run();
    expect(await a.db.day_states.toArray()).toMatchObject([{ energy: 'high' }]);
    expect((await a.db.path_steps.toArray()).map((s) => s.deleted_at !== null)).toEqual([true]);
  });
  it('la nota de una flor viaja; su foto se queda aquí y sigue a su camino', async () => {
    const a = await phone();
    const path = await a.repo.savePath({ name: 'Camino', note: '', color: 'sky', template: 'x', steps: [{ id: 'uno', title: 'Uno', action: '', why: '' }] });
    await a.repo.rememberPath(path.id, { name: 'Mi flor', memory: ' Lo logré ' });
    await a.repo.setPhoto(path.id, 'data:image/jpeg;base64,AAAA');
    await a.join();
    const [mine] = await a.db.paths.toArray();
    expect(mine).toMatchObject({ name: 'Mi flor', memory: 'Lo logré' });
    expect(mine!.id).not.toBe(path.id);
    expect(await a.db.photos.toArray()).toEqual([{ id: mine!.id, image: 'data:image/jpeg;base64,AAAA' }]);
    expect(JSON.stringify((await server.pull(ana.id)).rows)).not.toContain('data:image');
    const b = await phone();
    await b.join();
    expect(await b.db.paths.toArray()).toMatchObject([{ name: 'Mi flor', memory: 'Lo logré' }]);
    expect(await b.db.photos.count()).toBe(0);
    // Editar el camino no borra la nota; quitarlo se lleva la foto, y deshacer la devuelve.
    await a.repo.savePath({ ...mine!, note: 'otra' });
    expect(await a.db.paths.toArray()).toMatchObject([{ memory: 'Lo logré' }]);
    const undo = await a.repo.removePath(mine!);
    expect(await a.db.photos.count()).toBe(0);
    await undo();
    expect(await a.db.photos.count()).toBe(1);
    await a.sync.erase();
    expect(await a.db.photos.count()).toBe(0);
  });
  it('un teléfono nuevo recibe todo, y manda el perfil de la cuenta', async () => {
    const a = await phone();
    await a.repo.addHabit(leer);
    await a.repo.setProfile({ modules: { level: 'full', changes: {} }, style: 'text' });
    await a.join();
    const b = await phone(3_600_000); // recién abierto: su perfil vacío es más nuevo
    await b.join();
    expect(await b.db.profiles.toArray()).toMatchObject([{ id: ana.id, modules: { level: 'full' }, style: 'text' }]);
    expect(await b.all()).toEqual(await a.all());
    expect(await b.waiting()).toBe(0);
  });
  it('suma lo de los dos y conserva lo ganado en cada uno', async () => {
    const a = await phone(), b = await phone(60_000);
    await a.repo.addHabit(leer);
    await a.repo.setCompanion({ earned: ['scarf'], name: 'Lola' });
    await b.repo.addHabit(agua);
    await b.repo.setCompanion({ earned: ['cup'], name: 'Pepe' });
    await a.join();
    await b.join();
    await a.sync.run();
    expect(await a.titles()).toEqual(['Leer', 'Tomar agua']);
    expect(await a.all()).toEqual(await b.all());
    expect((await a.db.profiles.toArray())[0]?.companion).toMatchObject({ name: 'Lola', earned: ['scarf', 'cup'] });
  });
  it('si guarda datos de otra cuenta, se pueden quitar o sumar', async () => {
    const beto = { id: await server.person(), email: 'beto@ejemplo.test' };
    const a = await phone(), b = await phone();
    for (const p of [a, b]) {
      await p.repo.addHabit(p === a ? leer : agua);
      await p.join();
      expect(await p.sync.owner()).toEqual(ana);
    }
    await a.join('replace', beto);
    expect(await a.titles()).toEqual([]);
    await b.join('add', beto);
    expect(await b.titles()).toEqual(['Leer', 'Tomar agua']);
    expect(await b.waiting()).toBe(0);
    // Lo de Ana sigue igual en su cuenta.
    expect((await server.pull(ana.id)).rows.filter(([t]) => t === 'items')).toHaveLength(2);
  });
  it('sin red no cambia nada, y se puede repetir', async () => {
    const a = await phone();
    await a.repo.addHabit(leer);
    const before = await a.all();
    a.state.online = false;
    await expect(a.join()).rejects.toThrow();
    expect(await a.all()).toEqual(before);
    expect(await a.sync.owner()).toBeNull();
    a.state.online = true;
    await a.join();
    expect(await a.waiting()).toBe(0);
  });
});

describe('dos teléfonos', () => {
  let a: Phone, b: Phone;
  beforeEach(async () => {
    [a, b] = [await phone(), await phone()];
    await a.repo.addHabit(leer);
    await a.join();
    await b.join();
  });
  const both = async () => { for (const p of [a, b, a, b]) await p.sync.run(); };

  it('un borrado viaja, y deshacerlo también', async () => {
    const [item] = await b.db.items.toArray();
    await b.repo.removeItem(item!.id);
    await both();
    expect(await a.titles()).toEqual([]);
    a.state.ms += 1000;
    await a.repo.restoreItem(item!.id);
    await both();
    expect(await b.titles()).toEqual(['Leer']);
  });
  it('sin red los dos editan lo mismo: queda lo último', async () => {
    const [item] = await a.db.items.toArray();
    a.state.ms += 60_000;
    await a.repo.editItem(item!.id, { title: 'Leer en la cama' });
    b.state.ms += 120_000;
    await b.repo.editItem(item!.id, { title: 'Leer en el bus' });
    await a.repo.mark(item!.id, 'micro');
    await b.repo.mark(item!.id, 'full');
    await both();
    expect(await a.titles()).toEqual(['Leer en el bus']);
    expect(await a.db.item_logs.toArray()).toMatchObject([{ level: 'full' }]);
    expect(await a.all()).toEqual(await b.all());
  });
  it('una postal repetida en los dos conserva los dos días', async () => {
    a.state.day = '2026-12-26';
    const mine = await a.repo.receivePostcard();
    b.state.day = '2026-12-27';
    b.state.ms += 1000;
    const { rev: _, user_id: _u, created_at: _c, updated_at: _d, ...row } = mine!;
    await b.repo.putAll({ postcards: [{ ...row, dates: ['2026-12-27'] }] });
    await both();
    expect((await a.db.postcards.toArray()).map((p) => p.dates)).toEqual([['2026-12-26', '2026-12-27']]);
    expect(await a.all()).toEqual(await b.all());
    expect([await a.waiting(), await b.waiting()]).toEqual([0, 0]);
  });
  it('lo que se edita mientras viaja sigue pendiente', async () => {
    const [item] = await a.db.items.toArray();
    await a.repo.editItem(item!.id, { title: 'Uno' });
    const slow = createSync(a.db, { now: () => new Date(a.state.ms).toISOString() }, {
      push: async (c) => { const r = await server.push(ana.id, c); await a.repo.editItem(item!.id, { title: 'Dos' }); return r; },
      pull: (since) => server.pull(ana.id, since),
    });
    await slow.run();
    expect(await a.titles()).toEqual(['Dos']);
    expect(await a.waiting()).toBe(1);
    await both();
    expect(await b.titles()).toEqual(['Dos']);
  });
  it('una fila que el servidor no acepta queda aparte y no frena al resto', async () => {
    const [item] = await a.db.items.toArray();
    await a.repo.editItem(item!.id, { title: 'x'.repeat(201) });
    await a.repo.addNote('Comprar pan');
    await a.sync.run();
    expect(await a.db.outbox.toArray()).toMatchObject([{ table: 'items', attempts: 1 }]);
    await b.sync.run();
    expect((await b.db.notes.toArray()).map((x) => x.text)).toEqual(['Comprar pan']);
    await a.repo.editItem(item!.id, { title: 'Corto' });
    await both();
    expect(await b.titles()).toEqual(['Corto']);
    expect(await a.waiting()).toBe(0);
  });
  it('medio emoji o un carácter nulo no detienen el envío', async () => {
    await a.repo.addNote(`Pan ${'😀'.slice(0, 1)}y leche\0`);
    await a.repo.addNote('Una familia 👩‍👧');
    await both();
    expect((await b.db.notes.toArray()).map((x) => x.text).sort()).toEqual(['Pan y leche', 'Una familia 👩‍👧']);
    expect(await a.all()).toEqual(await b.all());
  });
  it('un reloj adelantado no deja filas sin poder cambiar', async () => {
    const [item] = await a.db.items.toArray();
    a.state.ms += 400 * 86_400_000;
    await a.repo.editItem(item!.id, { title: 'Del futuro' });
    await both();
    expect(await b.titles()).toEqual(['Del futuro']);
    await b.repo.editItem(item!.id, { title: 'De hoy' });
    await both();
    expect(await a.titles()).toEqual(['De hoy']);
  });
  it('lo que una versión más nueva guarde no rompe esta', async () => {
    const [item] = (await server.pull(ana.id)).rows.filter(([t]) => t === 'items');
    await a.sync.run();
    const newer: Remote = {
      push: () => Promise.resolve([]),
      pull: () => Promise.resolve({ rows: [['tabla_nueva', { id: 'x' }], ['items', { ...item![1], energy_level: 'altísima' }]], cursor: 9_999, more: false }),
    };
    await createSync(a.db, { now: () => '' }, newer).run();
    expect(await a.titles()).toEqual(['Leer']);
  });
  it('borrar la cuenta deja lo del teléfono, y sirve para una cuenta nueva', async () => {
    await a.sync.part();
    expect(await a.sync.owner()).toBeNull();
    expect(await a.titles()).toEqual(['Leer']);
    const nueva = { id: await server.person(), email: 'nueva@ejemplo.test' };
    await a.join('add', nueva);
    expect((await server.pull(nueva.id)).rows.map(([t]) => t).sort()).toEqual(['items', 'profiles']);
  });
  it('quitar todo deja el teléfono como nuevo', async () => {
    await a.sync.erase();
    await a.repo.start();
    expect(await a.titles()).toEqual([]);
    expect(await a.sync.owner()).toBeNull();
    expect((await a.db.profiles.toArray())[0]?.id).not.toBe(ana.id);
  });
});

/** Azar con semilla: si falla, se puede repetir. */
function dice(seed: number) {
  const next = () => { seed = (seed * 1_664_525 + 1_013_904_223) >>> 0; return seed / 2 ** 32; };
  return { to: (max: number) => Math.floor(next() * max), of: <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)] };
}
it.each([1, 2, 3, 4, 5, 6])('tres teléfonos al azar, con y sin red, terminan iguales (%i)', async (seed) => {
  const r = dice(seed);
  const phones = [await phone(), await phone(-600_000), await phone(240_000)];
  const joined = new Set<Phone>();
  for (let i = 0; i < 220; i++) {
    const p = r.of(phones)!;
    for (const x of phones) x.state.ms += r.to(5000);
    const { repo, db } = p;
    const item = r.of(await db.items.toArray());
    const day = addDays(HOY, -r.to(4));
    const goal = r.of(await db.goals.toArray());
    const acts = [
      () => repo.addHabit({ ...leer, title: `Hábito ${i}` }),
      () => repo.addTask({ ...agua, title: `Tarea ${i}`, due_on: day }),
      () => item && repo.editItem(item.id, { title: `Editado ${i}`, ...(r.to(2) ? { paused: r.to(2) === 0 } : {}) }),
      () => item && (item.deleted_at ? repo.restoreItem(item.id) : repo.removeItem(item.id)),
      () => item && repo.repeatDaily(item.id),
      () => item && repo.mark(item.id, r.to(2) ? 'full' : 'micro', day),
      async () => { const log = r.of(await db.item_logs.toArray()); if (log) await repo.unmark(log.item_id, log.local_date); },
      () => repo.setDay({ mood: 1 + r.to(5), ...(item ? { mission_id: item.id } : {}) }, day),
      () => repo.receivePostcard(day),
      () => repo.setCompanion({ earned: [r.of(['scarf', 'cup', 'cape'] as const)!], name: `N${i}` }),
      () => repo.savePath({ name: `Camino ${i}`, note: '', color: 'sky', template: 'attention', steps: [{ id: 'a', title: 'A', action: '', why: '' }, { id: 'b', title: 'B', action: '', why: '' }] })
        .then((path) => repo.doStep(path.id, r.of(['a', 'b'])!, day)),
      () => repo.saveRoutine({ name: `Rutina ${i}`, template: 'morning', steps: [{ title: 'Agua', minutes: 1, item_id: item?.id ?? null }] }),
      () => repo.saveGoal({ name: `Meta ${i}`, why: '', target: 10, unit: '', habit_id: null, counts_from: null, due_on: null }),
      () => goal && repo.changeGoal(goal.id, (g) => ({ amount: g.amount + 1 })),
      () => repo.answerReview('2026-12-21', { id: 'next', question: '¿Qué sigue?', text: `R${i}` }, ['next']),
      () => repo.addNote(`Nota ${i}`),
      () => repo.saveSystem({ name: `Sistema ${i}`, cue: '', area: r.of(['Casa', 'Estudio', ''])! }),
      () => repo.addCards([{ front: `F${i}`, back: 'x' }], null),
      async () => { const card = r.of(await db.cards.toArray()); if (card) await repo.reviewCard(card.id, r.of(['again', 'hard', 'good'] as const)!, day); },
      () => repo.saveDate({ title: `Fecha ${i}`, on_date: day, at_time: r.to(2) ? '09:30' : null, yearly: r.to(2) === 0 }),
      () => repo.saveSession({ id: v4(), kind: 'timer', title: 'Leer', item_id: item?.id ?? null, local_date: day, started_at: `${day}T10:00:00.000Z`, ended_at: `${day}T10:25:00.000Z`, planned_seconds: 1500, done_seconds: 1500, strict: true, dried: r.to(2) === 0 }),
      () => item && repo.saveIdentity(null, 'alguien que lee', [item.id]),
      async () => { const note = r.of(await db.notes.toArray()); if (note) await repo.noteTo(note, r.of(['task', 'habit', 'mission'] as const)!, day); },
      () => repo.closeReview('2026-12-21'),
      () => goal && repo.saveGoal({ id: goal.id, name: goal.name, why: 'x', target: null, unit: '', habit_id: item?.kind === 'habit' ? item.id : null, counts_from: day, due_on: null }),
    ];
    await r.of(acts)!();
    if (r.to(8) === 0) {
      p.state.online = r.to(3) > 0;
      if (joined.has(p)) await p.sync.run().catch(() => undefined);
      else await p.join().then(() => joined.add(p), () => undefined);
    }
  }
  for (const p of phones) p.state.online = true;
  for (const p of phones) if (!joined.has(p)) await p.join();
  // Una vuelta de más: si alguien escribe encima de algo ganado en otro teléfono, ese otro lo repone al enterarse.
  for (let i = 0; i < 3; i++) for (const p of phones) await p.sync.run();
  const [x, y, z] = await Promise.all(phones.map((p) => p.all()));
  expect(await Promise.all(phones.map((p) => p.waiting()))).toEqual([0, 0, 0]);
  expect(y).toEqual(x);
  expect(z).toEqual(x);
  expect(x!['items']!.length).toBeGreaterThan(4);
  for (const t of TABLES) expect(await server.sql(`select count(*)::int as c from ${t} where user_id = $1`, [ana.id]), t).toEqual([{ c: x![t]!.length }]);
}, 60_000);

describe('lo sensible sube solo con autorización', () => {
  const tables = async (uid: string) => [...new Set((await server.pull(uid)).rows.map(([t]) => t))].sort();
  const write = async (p: Awaited<ReturnType<typeof phone>>) => {
    await p.repo.addTask({ title: 'Leer', micro_action: 'Una página' });
    await p.repo.addNote('Privado');
    await p.repo.setDay({ mood: 2 });
  };
  it('sin ella se queda en el teléfono, no cuenta como pendiente y lo demás sube', async () => {
    const p = await phone();
    p.allowed.on = false;
    await write(p);
    await p.join();
    await p.sync.share();
    await p.sync.run();
    expect(await tables(ana.id)).toEqual(['items', 'profiles']);
    expect([await p.db.outbox.count(), await p.db.notes.count(), await p.db.day_states.count()]).toEqual([0, 1, 1]);
  });
  it('al autorizar sube lo que ya había; al retirarla deja de subir, y al volver a darla sube todo otra vez', async () => {
    const p = await phone();
    p.allowed.on = false;
    await write(p);
    await p.join();
    const settle = async () => { await p.sync.share(); await p.sync.run(); };
    await settle();
    p.allowed.on = true;
    await settle();
    expect(await tables(ana.id)).toEqual(['day_states', 'items', 'notes', 'profiles']);
    p.allowed.on = false;
    await server.as(ana.id, () => server.sql(`select set_sensitive(false, '1')`));
    await settle();
    await p.repo.addNote('Otra');
    await settle();
    expect([await tables(ana.id), await p.db.notes.count(), await p.db.outbox.count()]).toEqual([['items', 'profiles'], 2, 0]);
    await server.as(ana.id, () => server.sql(`select set_sensitive(true, '1')`));
    p.allowed.on = true;
    await settle();
    expect((await server.pull(ana.id)).rows.filter(([t]) => t === 'notes')).toHaveLength(2);
  });
  it('si otro teléfono la retiró, el servidor no acepta: se avisa, nada se pierde y no se marca como error', async () => {
    const p = await phone();
    await write(p);
    await p.join();
    await server.as(ana.id, () => server.sql(`select set_sensitive(false, '1')`));
    await p.repo.addNote('Tarde');
    await p.sync.run();
    expect(p.allowed.denied).toBe(1);
    expect((await p.db.outbox.toArray()).map((e) => [e.table, e.attempts])).toEqual([['notes', 0]]);
    expect(await p.db.notes.count()).toBe(2);
  });
});
