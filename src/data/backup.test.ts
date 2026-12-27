import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { importFile, makeBackup, readBackup } from './backup.ts';
import { openDb, type AppDb } from './db.ts';
import { createRepo, TABLES, type Repo } from './repo.ts';

const HOY = '2026-12-25';
let n = 0;
let ms = Date.parse('2026-12-25T15:00:00Z');
const open: AppDb[] = [];
async function phone(): Promise<{ db: AppDb; repo: Repo }> {
  const db = openDb(`copia${n++}`);
  open.push(db);
  const repo = createRepo(db, { now: () => new Date(ms += 1000).toISOString(), today: () => HOY, time: () => '10:00', timeZone: 'America/Bogota' });
  await repo.start();
  return { db, repo };
}
afterEach(async () => { for (const db of open.splice(0)) await db.delete(); });

/** Todo lo que ve la persona, sin la identidad del teléfono. */
async function content(db: AppDb) {
  const out: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    const rows = await db[table].toArray() as { id: string; user_id: string }[];
    const moves = ['profiles', 'day_states', 'postcards', 'path_steps', 'weekly_reviews'].includes(table);
    out[table] = rows
      .map(({ user_id: _, id, ...row }) => {
        const shown = moves || ('template' in row && row.template) ? row : { id, ...row };
        return 'path_id' in shown ? { ...shown, path_id: null } : shown;
      })
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  return out;
}

describe('copia de seguridad', () => {
  let a: { db: AppDb; repo: Repo };
  beforeEach(async () => {
    a = await phone();
    const habit = await a.repo.addHabit({ title: 'Leer', micro_action: 'Lee una página' });
    await a.repo.saveSystem({ name: 'Mañana', cue: 'Al despertar', area: 'Mente' });
    await a.repo.mark(habit.id, 'micro');
    await a.repo.saveIdentity(null, 'alguien que lee', [habit.id]);
    await a.repo.newMission('Terminar el capítulo');
    await a.repo.addNote('Comprar pan');
    await a.repo.removeNote((await a.repo.addNote('Ya no')).id);
    await a.repo.setDay({ energy: 'medium', mood: 4, good_things: ['Sol'], closed_at: '2026-12-26T01:00:00Z' });
    await a.repo.setCompanion({ earned: ['scarf'], wearing: { neck: 'scarf' }, tint: 'sky', name: 'Pepe' });
    await a.repo.saveRoutine({ name: 'Mi mañana', template: 'morning', steps: [{ title: 'Agua', minutes: 1, item_id: habit.id }] });
    await a.repo.saveRoutine({ name: 'Propia', steps: [{ title: 'Barrer', minutes: 5, item_id: null }] });
    await a.repo.saveSession({
      id: 'c0a6f7a2-5b1e-4d0b-9a35-2f0c7f1d8e61', kind: 'timer', title: 'Leer', item_id: habit.id, local_date: HOY, started_at: '2026-12-25T15:00:00Z',
      ended_at: '2026-12-25T15:25:00Z', planned_seconds: 1500, done_seconds: 1500, strict: true, dried: true,
    });
    const path = await a.repo.savePath({ name: 'Mi camino', note: '', color: 'rose', template: 'attention', started_on: HOY, steps: [{ title: 'Uno', action: '', why: '' }] });
    await a.repo.doStep(path.id, path.steps[0]!.id);
    const own = await a.repo.savePath({ name: 'Propio', note: '', color: 'sky', started_on: HOY, steps: [{ title: 'Uno', action: '', why: '' }] });
    await a.repo.doStep(own.id, own.steps[0]!.id);
    const [card] = await a.repo.addCards([{ front: 'Dog', back: 'Perro' }], null);
    await a.repo.reviewCard(card!.id, 'good');
    await a.repo.receivePostcard();
    await a.repo.saveDate({ title: 'Aniversario', on_date: '2020-02-29', at_time: '20:00', yearly: true });
    const goal = await a.repo.saveGoal({ name: 'Leer', why: 'Por gusto', target: 12, unit: 'libros', habit_id: habit.id, counts_from: HOY, due_on: '2027-06-01' });
    await a.repo.changeGoal(goal.id, () => ({ amount: 2.5, steps: [{ id: 'p', title: 'Elegir', done_on: HOY }] }));
    await a.repo.answerReview('2026-12-21', { id: 'next', question: '¿Qué cambias?', text: 'Dormir antes' }, ['next']);
    await a.repo.setProfile({ review_day: 5, review_questions: [{ id: 'next', text: '¿Qué cambias?' }] });
    await a.repo.setProfile({ modules: { level: 'full', changes: { coach: false } }, closing_from: '21:00' });
  });
  const copy = () => makeBackup(a.db, '2026-12-25T16:00:00Z');

  it('trae las fotos del jardín a su camino, y una dañada no estorba', async () => {
    const [from] = (await a.db.paths.toArray()).filter((p) => p.template);
    const image = 'data:image/jpeg;base64,AAAA';
    await a.repo.setPhoto(from!.id, image);
    const file = JSON.parse(await makeBackup(a.db, HOY)) as { photos: object[] };
    file.photos.push({ id: 'x', image: 'https://otro.test/a.jpg' }, { id: 3 });
    const b = await phone();
    await importFile(b.repo, JSON.stringify(file));
    const [to] = (await b.db.paths.toArray()).filter((p) => p.template);
    expect(await b.db.photos.toArray()).toEqual([{ id: to!.id, image }]);
  });
  it('en otro teléfono deja exactamente lo mismo', async () => {
    const b = await phone(); // su perfil es más nuevo, pero está sin estrenar
    expect(await importFile(b.repo, await copy())).toEqual({ items: 2, logs: 1 });
    expect(await content(b.db)).toEqual(await content(a.db));
    const own = (await b.db.profiles.toArray())[0]!;
    for (const table of TABLES) for (const row of await b.db[table].toArray()) expect(row.user_id).toBe(own.id);
    expect(await b.db.outbox.count()).toBeGreaterThan(5); // queda listo para enviarse
  });
  it('importar dos veces no duplica ni cambia nada', async () => {
    const b = await phone();
    const file = await copy();
    await importFile(b.repo, file);
    const once = await content(b.db);
    await importFile(b.repo, file);
    expect(await content(b.db)).toEqual(once);
  });
  it('suma sin pisar lo más reciente ni quitar accesorios', async () => {
    const file = await copy();
    const item = (await a.db.items.toArray())[0]!;
    await a.repo.editItem(item.id, { title: 'Leer más' });
    await a.repo.addNote('Nota nueva');
    await a.repo.setCompanion({ earned: ['cup'], name: 'Lola' });
    await importFile(a.repo, file);
    expect((await a.db.items.get(item.id))?.title).toBe('Leer más');
    expect((await a.db.notes.toArray()).filter((x) => x.deleted_at === null)).toHaveLength(2);
    expect((await a.db.profiles.toArray())[0]?.companion).toMatchObject({ name: 'Lola', earned: ['scarf', 'cup'] });
  });
  it('un ejemplo cambiado en los dos teléfonos no queda repetido', async () => {
    const b = await phone();
    await b.repo.saveRoutine({ name: 'La de aquí', template: 'morning', steps: [] }); // la más reciente
    await importFile(b.repo, await copy());
    expect((await b.db.routines.toArray()).filter((r) => r.template === 'morning').map((r) => r.name)).toEqual(['La de aquí']);
  });
  it('los pasos hechos siguen a su camino, aunque el ejemplo tenga otro identificador en este teléfono', async () => {
    const b = await phone();
    await importFile(b.repo, await copy());
    const paths = await b.db.paths.toArray();
    for (const step of await b.db.path_steps.toArray()) {
      const path = paths.find((p) => p.id === step.path_id);
      expect(path?.steps.map((s) => s.id)).toContain(step.step_id);
    }
    expect(paths.find((p) => p.template)?.id).not.toBe((await a.db.paths.toArray()).find((p) => p.template)?.id);
    // Y marcarlo aquí usa la misma fila.
    const path = paths.find((p) => p.template)!;
    await b.repo.doStep(path.id, path.steps[0]!.id);
    expect(await b.db.path_steps.count()).toBe(2);
  });
  it('lee una copia hecha antes de que existieran las sesiones', async () => {
    const b = await phone();
    const old = JSON.parse(await copy()) as { rows: Record<string, unknown> };
    delete old.rows['routines'];
    delete old.rows['focus_sessions'];
    for (const later of ['paths', 'path_steps', 'cards', 'card_reviews', 'postcards', 'dates', 'goals', 'weekly_reviews']) delete old.rows[later];
    for (const i of old.rows['items'] as Record<string, unknown>[]) delete i['identity'];
    expect(await importFile(b.repo, JSON.stringify(old))).toMatchObject({ items: 2, logs: 1 });
    expect((await b.db.items.toArray()).map((i) => i.identity)).toEqual([null, null]);
    expect(await b.db.focus_sessions.count()).toBe(0);
  });
  it('un archivo dañado no cambia nada', async () => {
    const b = await phone();
    const before = await content(b.db);
    const good = JSON.parse(await copy()) as { rows: Record<string, Record<string, unknown>[]> };
    const broken = [
      { ...good, format: 9 },
      { ...good, rows: { ...good.rows, notes: undefined } },
      { ...good, rows: { ...good.rows, items: [{ ...good.rows['items']!.find((i) => i['kind'] === 'habit'), history: 'x' }] } },
      { ...good, rows: { ...good.rows, day_states: [{ ...good.rows['day_states']![0], good_things: [3] }] } },
      { ...good, rows: { ...good.rows, focus_sessions: [{ ...good.rows['focus_sessions']![0], done_seconds: '25' }] } },
      { ...good, rows: { ...good.rows, cards: [{ ...good.rows['cards']![0], due_on: 'mañana' }] } },
      { ...good, rows: { ...good.rows, paths: [{ ...good.rows['paths']![0], steps: [{ title: 'sin id' }] }] } },
      { ...good, rows: { ...good.rows, postcards: [{ ...good.rows['postcards']![0], postcard: 'otra' }] } },
      { ...good, rows: { ...good.rows, goals: [{ ...good.rows['goals']![0], target: 0 }] } },
      { ...good, rows: { ...good.rows, dates: [{ ...good.rows['dates']![0], at_time: '8 pm' }] } },
      { ...good, rows: { ...good.rows, weekly_reviews: [{ ...good.rows['weekly_reviews']![0], answers: [{ id: 'a' }] }] } },
      { ...good, rows: { ...good.rows, routines: [{ ...good.rows['routines']![0], steps: ['Agua'] }] } },
    ];
    for (const file of broken) await expect(importFile(b.repo, JSON.stringify(file))).rejects.toThrow();
    expect(await content(b.db)).toEqual(before);
    expect(() => readBackup(good)).not.toThrow();
  });
});
