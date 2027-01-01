import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addDays, DEFAULT_LOOK, DEFAULT_MODULES, pendingOn, roleOn } from '../domain/index.ts';
import { EMPTY_DAY, openDb, type AppDb } from './db.ts';
import { createRepo, derivedId, type Repo } from './repo.ts';

const HOY = '2026-12-25';
let db: AppDb, repo: Repo, ms: number, day: string, n = 0;
beforeEach(async () => {
  db = openDb(`t${n++}`);
  ms = Date.parse('2026-12-25T18:00:00Z');
  day = HOY;
  repo = createRepo(db, { now: () => new Date(ms).toISOString(), today: () => day, time: () => '10:00', timeZone: 'America/Bogota' });
  await repo.start();
});
afterEach(() => db.delete());
const leer = { title: ' Leer ', micro_action: 'Lee una página' };
const pending = async () => pendingOn(await db.items.toArray(), await db.item_logs.toArray(), day).map((i) => i.title);

describe('guardar', () => {
  it('arranca con Brote encendido y no duplica el perfil', async () => {
    await repo.start();
    expect(await db.profiles.toArray()).toMatchObject([{ style: 'companion', ambient: 'daylight', scene: 'greenhouse', readable_mode: false, modules: DEFAULT_MODULES, closing_from: '19:00' }]);
  });
  it('toda escritura deja una sola entrada en la cola por fila', async () => {
    const a = await repo.addHabit(leer);
    await repo.editItem(a.id, { title: 'Leer más' });
    await repo.mark(a.id, 'micro');
    expect((await db.outbox.toArray()).map((o) => o.table).sort()).toEqual(['item_logs', 'items', 'profiles']);
  });
  it('si algo falla no queda nada a medias', async () => {
    const before = await db.outbox.count();
    await expect(repo.editItem('no-existe', { title: 'x' })).rejects.toThrow();
    await expect(repo.putAll({ items: [{ ...(await repo.addTask(leer)), id: 'b' }, null as never] })).rejects.toThrow();
    expect(await db.items.get('b')).toBeUndefined();
    expect(await db.outbox.count()).toBe(before + 1);
  });
  it('updated_at siempre avanza, incluso con el reloj quieto o atrasado', async () => {
    const a = await repo.addTask(leer);
    const b = await repo.editItem(a.id, { title: 'B' });
    ms -= 60_000;
    const c = await repo.editItem(a.id, { title: 'C' });
    expect([a.updated_at, b.updated_at, c.updated_at]).toEqual([...new Set([a.updated_at, b.updated_at, c.updated_at])].sort());
    expect(c.created_at).toBe(a.created_at);
  });
});

describe('Brote', () => {
  it('vestirlo se guarda y lo ganado no se puede perder', async () => {
    await repo.setCompanion({ earned: ['scarf'], wearing: { neck: 'scarf' } });
    await repo.setCompanion({ tint: 'sky', earned: [] });
    expect((await db.profiles.toArray())[0]?.companion).toEqual({ name: '', tint: 'sky', wearing: { neck: 'scarf' }, earned: ['scarf'] });
  });
});

describe('actualizar desde versiones anteriores', () => {
  const V1 = {
    profiles: 'id', areas: 'id', systems: 'id', items: 'id, system_id', item_logs: 'id, item_id, local_date',
    day_states: 'id, local_date', outbox: '[table+id], queued_at', meta: 'key',
  };
  const upgrade = async (version: 1 | 2, fill: (old: Dexie) => Promise<unknown>) => {
    const name = `v${n++}`;
    const old = new Dexie(name);
    old.version(version).stores(V1);
    await fill(old);
    old.close();
    return openDb(name);
  };
  it('conserva todo, completa lo nuevo y pregunta una vez cuánta app quiere', async () => {
    const next = await upgrade(1, async (old) => {
      await old.table('profiles').put({ id: 'u', style: 'text', disclosure_level: null });
      await old.table('items').put({ id: 'a', title: 'Leer' });
      await old.table('day_states').put({ id: 'd', local_date: HOY, energy: 'high', rested: true });
      await old.table('meta').put({ key: 'reached', value: 1 });
    });
    expect(await next.profiles.get('u')).toEqual({ id: 'u', style: 'text', ambient: 'daylight', scene: 'greenhouse', companion: DEFAULT_LOOK, modules: DEFAULT_MODULES, closing_from: '19:00', review_day: 0, review_questions: null });
    expect(await next.items.get('a')).toEqual({ id: 'a', title: 'Leer', identity: null });
    expect(await next.day_states.get('d')).toEqual({ ...EMPTY_DAY, id: 'd', local_date: HOY, energy: 'high', rested: true });
    expect(await next.meta.toArray()).toEqual([{ key: 'choose_level', value: true }]);
    await next.delete();
  });
  it('quien ya organizaba por sistemas los sigue viendo', async () => {
    const next = await upgrade(2, async (old) => {
      await old.table('profiles').put({ id: 'u', disclosure_level: null, companion: { ...DEFAULT_LOOK, tint: 'sky' } });
      await old.table('meta').put({ key: 'reached', value: 2 });
    });
    const p = await next.profiles.get('u');
    expect(p?.modules).toEqual({ level: 'essential', changes: { systems: true } });
    expect(p?.companion.tint).toBe('sky');
    expect(await next.meta.toArray()).toEqual([]); // sin nada guardado no hay a quién preguntarle
    await next.delete();
  });
});

describe('misión, cierre y notas', () => {
  const today = async () => (await db.day_states.toArray()).find((d) => d.local_date === day);
  it('la misión es una tarea de verdad y se puede cambiar', async () => {
    const { id, before } = await repo.newMission('  Terminar el informe ');
    expect(before).toBeNull();
    expect(await db.items.get(id)).toMatchObject({ kind: 'task', title: 'Terminar el informe', micro_action: 'Abre el documento y escribe una frase' });
    expect(await today()).toMatchObject({ mission_id: id, energy: null });
    expect((await repo.newMission('Otra')).before).toBe(id);
  });
  it('cerrar el día no pisa la energía de la mañana', async () => {
    await repo.setDay({ energy: 'high' });
    await repo.setDay({ mood: 4, closing_energy: 2, good_things: ['Caminé'] });
    await repo.setDay({ closed_at: 'x' }, '2026-12-24');
    expect(await today()).toMatchObject({ energy: 'high', mood: 4, closing_energy: 2, good_things: ['Caminé'], closed_at: null });
    expect(await db.day_states.count()).toBe(2);
  });
  it.each(['task', 'habit', 'mission'] as const)('una nota pasa a ser %s y se puede deshacer', async (kind) => {
    const old = await repo.newMission('La de antes');
    const note = await repo.addNote(' Llamar al banco ');
    const undo = await repo.noteTo(note, kind);
    const made = (await db.items.toArray()).find((i) => i.title === 'Llamar al banco');
    expect(made?.kind).toBe(kind === 'habit' ? 'habit' : 'task');
    expect((await db.notes.get(note.id))?.deleted_at).not.toBeNull();
    expect((await today())?.mission_id).toBe(kind === 'mission' ? made?.id : old.id);
    await undo();
    expect((await db.items.get(made!.id))?.deleted_at).not.toBeNull();
    expect((await db.notes.get(note.id))?.deleted_at).toBeNull();
    expect((await today())?.mission_id).toBe(old.id);
  });
});

describe('enfoque', () => {
  const session = {
    id: 'c0a6f7a2-5b1e-4d0b-9a35-2f0c7f1d8e60', kind: 'timer' as const, title: 'Leer', item_id: null, local_date: HOY,
    started_at: '2026-12-25T15:00:00.000Z', ended_at: '2026-12-25T15:25:00.000Z', planned_seconds: 1500, done_seconds: 1500, strict: false, dried: false,
  };
  it('guardar dos veces la misma sesión deja una sola, y seguirla la quita hasta que termine', async () => {
    await repo.saveSession(session);
    await repo.saveSession(session);
    expect(await db.focus_sessions.count()).toBe(1);
    await repo.dropSession(session.id);
    expect((await db.focus_sessions.toArray())[0]?.deleted_at).not.toBeNull();
    await repo.saveSession({ ...session, done_seconds: 1600 });
    expect(await db.focus_sessions.toArray()).toMatchObject([{ done_seconds: 1600, deleted_at: null }]);
    await repo.dropSession('no-existe'); // una sesión muy corta nunca se guardó
  });
  it('un ejemplo cambiado tiene siempre el mismo identificador; una rutina propia, uno nuevo', async () => {
    const steps = [{ title: ' Agua ', minutes: 1, item_id: null }];
    const a = await repo.saveRoutine({ name: ' Mañana ', steps, template: 'morning' });
    const b = await repo.saveRoutine({ name: 'Mi mañana', steps, template: 'morning' });
    expect([a.name, a.steps[0]?.title]).toEqual(['Mañana', 'Agua']);
    expect(b).toMatchObject({ id: a.id, position: a.position, template: 'morning' });
    const own = await repo.saveRoutine({ name: 'Mía', steps });
    expect(own.template).toBeNull();
    expect((await repo.saveRoutine({ id: own.id, name: 'Mía 2', steps })).id).toBe(own.id);
    expect(await db.routines.count()).toBe(2);
  });
  it('quitar un ejemplo que nadie tocó también se guarda y se puede deshacer', async () => {
    const undo = await repo.removeRoutine({ id: null, name: 'Bajar el ritmo', steps: [], template: 'night' });
    expect((await db.routines.toArray())[0]?.deleted_at).not.toBeNull();
    await undo();
    expect(await db.routines.toArray()).toMatchObject([{ template: 'night', deleted_at: null }]);
  });
});

describe('crecer', () => {
  const base = { name: ' Mío ', note: '', color: 'sky' as const, steps: [{ title: ' Uno ', action: '', why: '' }, { title: 'Dos', action: '', why: '' }] };
  const done = async () => (await db.path_steps.toArray()).filter((s) => s.deleted_at === null).length;
  it('editar un camino conserva sus pasos y el día en que empezó; un ejemplo es siempre el mismo', async () => {
    const a = await repo.savePath({ ...base, started_on: HOY });
    expect(a).toMatchObject({ name: 'Mío', started_on: HOY, template: null });
    expect(new Set(a.steps.map((s) => s.id)).size).toBe(2);
    const b = await repo.savePath({ ...base, id: a.id, name: 'Otro', steps: [...a.steps.toReversed(), { title: 'Tres', action: '', why: '' }] });
    expect(b.started_on).toBe(HOY);
    expect(b.steps.slice(0, 2).map((s) => s.id)).toEqual(a.steps.map((s) => s.id).toReversed());
    const e = await repo.savePath({ ...base, template: 'attention' });
    expect((await repo.savePath({ ...base, template: 'attention', name: 'Cambiado' })).id).toBe(e.id);
  });
  it('un paso se guarda una vez; empezar de nuevo y quitar se deshacen', async () => {
    const p = await repo.savePath({ ...base, started_on: '2026-12-01' });
    await repo.doStep(p.id, p.steps[0]!.id);
    await repo.doStep(p.id, p.steps[0]!.id);
    expect(await db.path_steps.count()).toBe(1);
    const undo = await repo.restartPath(p.id);
    expect([await done(), (await db.paths.get(p.id))?.started_on]).toEqual([0, HOY]);
    await undo();
    expect([await done(), (await db.paths.get(p.id))?.started_on]).toEqual([1, '2026-12-01']);
    const back = await repo.removePath({ ...base, id: null, template: 'language' }); // un ejemplo que nadie tocó
    expect((await db.paths.toArray()).find((x) => x.template === 'language')?.deleted_at).not.toBeNull();
    await back();
    expect((await db.paths.toArray()).find((x) => x.template === 'language')?.deleted_at).toBeNull();
  });
  it('no repite tarjetas y el repaso del día guarda la primera respuesta', async () => {
    const [card] = await repo.addCards([{ front: 'Dog', back: 'Perro' }, { front: ' dog ', back: 'x' }, { front: '', back: 'y' }], ' Francés ');
    expect(await db.cards.toArray()).toMatchObject([{ front: 'Dog', topic: 'Francés', box: 0, due_on: HOY }]);
    await repo.reviewCard(card!.id, 'again');
    const undo = await repo.reviewCard(card!.id, 'good');
    expect(await db.cards.get(card!.id)).toMatchObject({ box: 1, due_on: addDays(HOY, 1) });
    expect(await db.card_reviews.toArray()).toMatchObject([{ answer: 'again', deleted_at: null }]);
    await undo();
    expect(await db.cards.get(card!.id)).toMatchObject({ box: 0, due_on: HOY });
    expect((await db.card_reviews.toArray())[0]?.deleted_at).toBeNull(); // la primera respuesta sigue contando
  });
  it('llega una postal por día aunque se pida dos veces a la vez, y con el álbum completo se vuelve a un lugar', async () => {
    const [a, b] = await Promise.all([repo.receivePostcard(), repo.receivePostcard()]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    for (let i = 1; i <= 12; i++) await repo.receivePostcard(addDays(HOY, i));
    const all = await db.postcards.toArray();
    expect(all).toHaveLength(12);
    expect(all.map((p) => p.dates.length).sort()).toEqual([...Array<number>(11).fill(1), 2]);
  });
});

describe('marcar', () => {
  it('marcar, deshacer y volver a marcar usa la misma fila', async () => {
    const a = await repo.addHabit(leer);
    expect(await pending()).toEqual(['Leer']);
    await repo.mark(a.id, 'micro');
    expect(await pending()).toEqual([]);
    await repo.unmark(a.id);
    expect(await pending()).toEqual(['Leer']);
    await repo.mark(a.id, 'full');
    expect(await db.item_logs.toArray()).toMatchObject([{ level: 'full', deleted_at: null, id: derivedId('log', a.id, HOY) }]);
  });
  it('convertir en hábito conserva lo hecho hoy y vuelve mañana', async () => {
    const a = await repo.addTask(leer);
    await repo.mark(a.id, 'micro');
    await repo.repeatDaily(a.id);
    expect(await pending()).toEqual([]);
    day = addDays(HOY, 1);
    expect(await pending()).toEqual(['Leer']);
  });
  it('energía y descanso comparten el registro del día', async () => {
    await repo.setDay({ energy: 'low' });
    await repo.setDay({ rested: true });
    expect(await db.day_states.toArray()).toMatchObject([{ local_date: HOY, energy: 'low', rested: true }]);
  });
});

describe('editar', () => {
  it('cambiar días o pausar no reescribe el pasado', async () => {
    const a = await repo.addHabit(leer);
    day = addDays(HOY, 3);
    const b = await repo.editItem(a.id, { weekdays: [1], paused: true });
    if (b.kind !== 'habit') throw new Error();
    expect(roleOn(b, HOY)).toBe('planned');
    expect(roleOn(b, day)).toBe('off');
  });
  it('quitar se puede deshacer', async () => {
    const a = await repo.addTask(leer);
    await repo.removeItem(a.id);
    expect(await pending()).toEqual([]);
    await repo.restoreItem(a.id);
    expect(await pending()).toEqual(['Leer']);
  });
  it('quitar un sistema conserva sus ítems, y deshacer los devuelve', async () => {
    const s = await repo.saveSystem({ name: 'Mañana', cue: 'Al despertar', area: 'Cuerpo' });
    await repo.saveSystem({ name: 'Noche', cue: '', area: ' cuerpo ' });
    expect(await db.areas.count()).toBe(1);
    const a = await repo.addTask({ ...leer, system_id: s.id });
    const inside = await repo.removeSystem(s.id);
    expect((await db.items.get(a.id))?.system_id).toBeNull();
    await repo.restoreSystem(s.id, inside);
    expect((await db.items.get(a.id))?.system_id).toBe(s.id);
  });
});

describe('identidad', () => {
  const votan = async () => Object.fromEntries((await db.items.toArray()).map((i) => [i.title, i.identity]));
  it('une hábitos, la renombra, suelta los que ya no están y todo se deshace', async () => {
    const [a, b, c] = [await repo.addHabit({ ...leer, title: 'A' }), await repo.addHabit({ ...leer, title: 'B' }), await repo.addHabit({ ...leer, title: 'C' })];
    await repo.saveIdentity(null, ' que lee. ', [a.id, b.id]);
    expect(await votan()).toEqual({ A: 'alguien que lee', B: 'alguien que lee', C: null });
    const undo = await repo.saveIdentity('Alguien que lee', 'lectora', [b.id, c.id]);
    expect(await votan()).toEqual({ A: null, B: 'lectora', C: 'lectora' });
    await undo();
    expect(await votan()).toEqual({ A: 'alguien que lee', B: 'alguien que lee', C: null });
    await repo.saveIdentity('alguien que lee', '', []);
    expect(await votan()).toEqual({ A: null, B: null, C: null });
  });
  it('un hábito quitado sigue a su identidad y las tareas no votan', async () => {
    const a = await repo.addHabit(leer);
    const t = await repo.addTask({ ...leer, title: 'Pagar' });
    await repo.saveIdentity(null, 'alguien que lee', [a.id, t.id]);
    await repo.removeItem(a.id);
    const b = await repo.addHabit({ ...leer, title: 'Releer' });
    await repo.saveIdentity('alguien que lee', 'lectora', [b.id]);
    expect(await votan()).toEqual({ Leer: 'lectora', Pagar: null, Releer: 'lectora' });
  });
});

describe('metas, fechas y revisión', () => {
  const meta = { name: ' Leer 12 libros ', why: '', target: 12, unit: 'libros', habit_id: null, counts_from: null, due_on: null };
  it('editar una meta conserva lo avanzado, y cada cambio se deshace', async () => {
    const g = await repo.saveGoal(meta);
    await repo.changeGoal(g.id, (old) => ({ amount: old.amount + 2 }));
    const undo = await repo.changeGoal(g.id, (old) => ({ amount: old.amount + 1, steps: [{ id: 'a', title: 'Elegir', done_on: null }] }));
    await repo.saveGoal({ ...meta, id: g.id, name: 'Leer 15 libros', target: 15 });
    expect(await db.goals.get(g.id)).toMatchObject({ name: 'Leer 15 libros', target: 15, amount: 3, steps: [{ id: 'a' }], position: 1 });
    await undo();
    expect(await db.goals.get(g.id)).toMatchObject({ target: 15, amount: 2, steps: [] });
    expect((await repo.saveGoal({ ...meta, name: 'Otra' })).position).toBe(2);
    await (await repo.removeGoal(g.id))();
    expect((await db.goals.get(g.id))?.deleted_at).toBeNull();
  });
  it('dos toques a la vez suman los dos', async () => {
    const g = await repo.saveGoal(meta);
    await Promise.all([1, 2, 3].map(() => repo.changeGoal(g.id, (old) => ({ amount: old.amount + 1 }))));
    expect((await db.goals.get(g.id))?.amount).toBe(3);
  });
  it('una fecha se cambia y se quita', async () => {
    const d = await repo.saveDate({ title: ' Examen ', on_date: HOY, at_time: '09:00', yearly: false });
    await repo.saveDate({ id: d.id, title: 'Examen final', on_date: HOY, at_time: null, yearly: false });
    expect(await db.dates.toArray()).toMatchObject([{ title: 'Examen final', at_time: null }]);
    await (await repo.removeDate(d.id))();
    expect((await db.dates.get(d.id))?.deleted_at).toBeNull();
  });
  it('hay una revisión por semana, con las respuestas en el orden de las preguntas', async () => {
    const orden = ['good', 'hard', 'next'];
    expect(await repo.closeReview('2026-12-21')).toBe(false);
    await repo.answerReview('2026-12-21', { id: 'next', question: '¿Qué cambias?', text: 'Dormir antes' }, orden);
    await repo.answerReview('2026-12-21', { id: 'good', question: '¿Qué salió bien?', text: ' ' }, orden);
    await repo.answerReview('2026-12-21', { id: 'good', question: '¿Qué salió bien?', text: 'Caminé' }, orden);
    expect(await repo.closeReview('2026-12-21')).toBe(true);
    const [una, ...otras] = await db.weekly_reviews.toArray();
    expect(otras).toEqual([]);
    expect(una?.answers.map((a) => a.text)).toEqual(['Caminé', 'Dormir antes']);
    expect(una?.closed_at).toBeTruthy();
  });
  it('una tarea puede tener fecha, y quitársela', async () => {
    const t = await repo.addTask({ ...leer, due_on: addDays(HOY, 3) });
    expect(await pending()).toEqual([]);
    await repo.editItem(t.id, { due_on: null });
    expect(await pending()).toEqual(['Leer']);
  });
});

describe('la pila', () => {
  const tareas = async () => { for (const title of ['A', 'B', 'C', 'D']) await repo.addTask({ title, micro_action: 'm', due_on: title === 'D' ? null : HOY }); };
  const fechas = async () => Object.fromEntries((await db.items.toArray()).map((i) => [i.title, i.due_on]));
  const deHoy = { A: HOY, B: HOY, C: HOY, D: null };
  it('baja deja una cosa y pasa el resto a mañana; al subirla vuelven con la fecha que tenían', async () => {
    await tareas();
    expect(await repo.setEnergy('low')).toMatchObject({ moved: 3, back: 0 });
    expect(await fechas()).toEqual({ A: HOY, B: '2026-12-26', C: '2026-12-26', D: '2026-12-26' });
    expect(await pending()).toEqual(['A']);
    expect(await repo.setEnergy('medium')).toMatchObject({ moved: 0, back: 2 });
    expect(await repo.setEnergy('high')).toMatchObject({ moved: 0, back: 1 });
    expect(await fechas()).toEqual(deHoy);
    expect((await db.day_states.toArray()).map((d) => d.energy)).toEqual(['high']);
  });
  it('lo innegociable no pasa a mañana, y marcarlo lo trae de vuelta', async () => {
    await tareas();
    const id = async (x: string) => (await db.items.toArray()).find((i) => i.title === x)!.id;
    await repo.setAnchor(await id('C'), true);
    await repo.setEnergy('low', { level: 0 });
    expect(await pending()).toEqual(['C']);
    await repo.setAnchor(await id('B'), true);
    expect((await pending()).sort()).toEqual(['B', 'C']);
  });
  it('deshacer las deja en hoy, y la pila no las vuelve a mover ese día', async () => {
    await tareas();
    await (await repo.setEnergy('low')).undo();
    expect(await fechas()).toEqual(deHoy);
    expect(await repo.setEnergy('low')).toMatchObject({ moved: 0 });
  });
  it('se puede traer una sola', async () => {
    await tareas();
    await repo.setEnergy('low');
    await repo.keepToday((await db.items.toArray()).find((i) => i.title === 'C')!.id);
    expect((await pending()).sort()).toEqual(['A', 'C']);
    await repo.setEnergy('low');
    expect((await fechas())['C']).toBe(HOY);
  });
  it('respeta la fecha que la persona puso después y lo que ya hizo', async () => {
    await tareas();
    await repo.setEnergy('low');
    const [b, c] = ['B', 'C'].map((x) => db.items.toArray().then((all) => all.find((i) => i.title === x)!.id));
    await repo.editItem(await b!, { due_on: '2027-02-01' });
    await repo.mark(await c!, 'full');
    await repo.setEnergy('high');
    expect(await fechas()).toEqual({ A: HOY, B: '2027-02-01', C: '2026-12-26', D: null });
  });
  it('al día siguiente cada una ya es de su día: subir la pila no las regresa', async () => {
    await tareas();
    await repo.setEnergy('low');
    day = '2026-12-26';
    expect(await repo.setEnergy('high')).toMatchObject({ moved: 0, back: 0 });
    expect((await fechas())['C']).toBe('2026-12-26');
    expect((await pending()).sort()).toEqual(['A', 'B', 'C', 'D']);
  });
});

describe('Modo Estricto', () => {
  const cada = [0, 1, 2, 3, 4, 5, 6];
  /** Firma y salta al primer día. */
  const start = async (days = 30, plus = true) => {
    const a = await repo.addHabit(leer), b = await repo.addHabit({ title: 'Correr', micro_action: 'x' });
    const pact = await repo.signPact({ days, habits: [{ id: a.id, weekdays: cada }] }, plus);
    return { a, b, pact };
  };
  const list = async () => (await pending()).sort();
  const next = () => { ms += 86_400_000; day = addDays(day, 1); };

  it('empieza mañana, y lo que no entra descansa hasta el final y vuelve solo', async () => {
    const { a, b, pact } = await start();
    expect(pact).toMatchObject({ starts_on: addDays(HOY, 1), days: 30, time_zone: 'America/Bogota', habits: [{ id: a.id, title: 'Leer', weekdays: cada }] });
    expect(await list()).toEqual(['Correr', 'Leer']); // hoy sigue igual
    next();
    expect(await pending()).toEqual(['Leer']);
    const run = (await db.items.get(b.id))!;
    expect(run.kind === 'habit' && roleOn(run, addDays(HOY, 31))).toBe('planned');
  });
  it('sin Plus solo la prueba, y una vez; con Plus no hay dos retos a la vez', async () => {
    const a = await repo.addHabit(leer);
    const sign = (days: number, plus: boolean) => repo.signPact({ days, habits: [{ id: a.id, weekdays: cada }] }, plus);
    await expect(sign(30, false)).rejects.toThrow();
    const trial = await sign(7, false);
    await expect(sign(30, true)).rejects.toThrow();
    await repo.cancelPact(trial.id); // antes de empezar no la gasta
    const again = await sign(7, false);
    expect(again.id).toBe(trial.id); // una sola por persona
    for (let i = 0; i < 8; i++) next();
    await repo.closePact(again.id);
    await expect(sign(7, false)).rejects.toThrow();
    await expect(sign(30, true)).resolves.toBeTruthy();
  });
  it('con Plus, 7 días las veces que quiera; al dejar Plus la prueba sigue sin usar', async () => {
    const a = await repo.addHabit(leer);
    const sign = (plus: boolean) => repo.signPact({ days: 7, habits: [{ id: a.id, weekdays: cada }] }, plus);
    const ids = new Set<string>();
    for (let n = 0; n < 2; n++) {
      const pact = await sign(true);
      ids.add(pact.id);
      for (let i = 0; i < 8; i++) next();
      await repo.closePact(pact.id);
    }
    expect(ids.size).toBe(2);
    await expect(sign(false)).resolves.toBeTruthy();
  });
  it('lo que pide prueba no se marca sin ella, venga de donde venga; quitar la marca quita su foto', async () => {
    const a = await repo.addHabit(leer);
    await repo.signPact({ days: 30, habits: [{ id: a.id, weekdays: cada, proof: 'photo' }] }, true);
    await expect(repo.mark(a.id, 'full')).resolves.toBeTruthy(); // hoy todavía no ha empezado
    next();
    await expect(repo.mark(a.id, 'full')).rejects.toThrow('proof');
    await repo.mark(a.id, 'full', day, false, { image: 'data:image/jpeg;base64,AA' });
    expect(await db.photos.count()).toBe(1);
    await repo.unmark(a.id);
    expect(await db.photos.count()).toBe(0);
  });
  it('la versión corta entra una vez cada 14 días', async () => {
    const { a } = await start();
    next();
    await repo.mark(a.id, 'micro');
    next();
    await expect(repo.mark(a.id, 'micro')).rejects.toThrow('emergency');
    for (let i = 0; i < 13; i++) next();
    await expect(repo.mark(a.id, 'micro')).resolves.toBeTruthy();
  });
  it('hace falta al menos un hábito con días', async () => {
    const a = await repo.addHabit(leer);
    await expect(repo.signPact({ days: 30, habits: [{ id: a.id, weekdays: [] }] }, true)).rejects.toThrow();
    expect(await db.commitments.count()).toBe(0);
  });
  it('cancelar antes de empezar deja los hábitos como estaban', async () => {
    const { a, b, pact } = await start();
    await expect(repo.editItem(a.id, { weekdays: [1] })).rejects.toThrow('signed');
    await expect(repo.removeItem(a.id)).rejects.toThrow('signed');
    await repo.cancelPact(pact.id);
    expect((await db.items.get(b.id))).toMatchObject({ history: [{ from: HOY, weekdays: cada, paused: false }] });
    next();
    await expect(repo.cancelPact(pact.id)).rejects.toThrow('signed');
    expect(await list()).toEqual(['Correr', 'Leer']);
  });
  it('durante el reto no deja quitar, pausar, aflojar, descansar ni marcar otro día', async () => {
    const { a } = await start();
    const t = await repo.addTask({ ...leer, title: 'Pagar', due_on: addDays(HOY, 1) });
    next();
    for (const change of [{ paused: true }, { weekdays: [1] }, { title: 'Otra' }]) await expect(repo.editItem(a.id, change)).rejects.toThrow('habit');
    await expect(repo.removeItem(a.id)).rejects.toThrow('habit');
    await expect(repo.repeatDaily(t.id)).rejects.toThrow('habit');
    await expect(repo.editItem(t.id, { due_on: addDays(day, 1) })).rejects.toThrow('arrived');
    await expect(repo.mark(a.id, 'full', HOY)).rejects.toThrow('past');
    await expect(repo.unmark(a.id, HOY)).rejects.toThrow('past');
    await expect(repo.setDay({ rested: true })).rejects.toThrow('rest');
    await expect(repo.setEnergy('low')).rejects.toThrow('rest');
    await repo.mark(a.id, 'full');
    await repo.unmark(a.id);
    await repo.mark(a.id, 'full', HOY, true); // una sesión que empezó antes de medianoche
  });
  it('se pueden agregar hábitos, y cuentan desde mañana', async () => {
    await start();
    next();
    const c = await repo.addHabit({ title: 'Agua', micro_action: 'x' });
    expect(await pending()).toEqual(['Leer']);
    const d = await repo.addHabit({ title: 'Error', micro_action: 'x' });
    await repo.removeItem(d.id); // todavía no cuenta
    next();
    expect(await list()).toEqual(['Agua', 'Leer']);
    await expect(repo.removeItem(c.id)).rejects.toThrow('habit');
  });
  it('salir tarda 24 horas, se puede desistir, y queda escrito', async () => {
    const { a, b, pact } = await start();
    next();
    await repo.askQuit(pact.id);
    await repo.keepPact(pact.id);
    next();
    await repo.closePact(pact.id); // en curso: no hace nada
    expect(await db.commitments.get(pact.id)).toMatchObject({ quit_asked_at: null, closed_at: null });
    await repo.askQuit(pact.id);
    next();
    await repo.keepPact(pact.id); // ya es tarde
    await repo.closePact(pact.id);
    const row = (await db.commitments.get(pact.id))!;
    expect(row.quit_asked_at).not.toBeNull();
    expect(row.closed_at).not.toBeNull();
    expect(row.deleted_at).toBeNull();
    expect(await list()).toEqual(['Correr', 'Leer']); // vuelve lo que descansaba
    await repo.editItem(b.id, { paused: true });
    await repo.removeItem(a.id);
  });
});
