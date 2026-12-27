import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Cloud, Relayed } from './cloud.ts';
import { connectors, readConnectors, readHookLast } from './connectors.ts';
import { clock, db, repo } from './store.ts';

const HOOK = 'https://hook.ejemplo.com/abc';
const HOY = '2026-12-25';
const at = (text: string) => vi.setSystemTime(new Date(`2026-12-${text}-05:00`));
const relay = vi.fn<Cloud['relay']>();
const cloud = {
  relay, connectors: vi.fn<Cloud['connectors']>(), setHook: vi.fn<Cloud['setHook']>(() => Promise.resolve()), setFeed: vi.fn<Cloud['setFeed']>((on) => Promise.resolve(on ? 'a'.repeat(64) : null)),
} as unknown as Cloud;
const says = (result: Relayed['result'], status?: number) => relay.mockResolvedValue(status === undefined ? { result } : { result, status });
const queue = () => db.hooks.toArray();
const sent = () => relay.mock.calls.map(([w]) => w.event);
const stored = async () => readConnectors((await db.meta.get('connectors'))?.value);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.stubEnv('TZ', 'America/Bogota');
  at('25T10:00:00');
  relay.mockReset();
  says('sent', 200);
  for (const t of db.tables) await t.clear();
  await repo.start();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });
const habit = () => repo.addHabit({ title: 'Leer 15 minutos', micro_action: 'Abrir el libro' });
const session = (id: string, change: object = {}) => repo.saveSession({
  id, kind: 'timer', title: 'Leer', item_id: null, local_date: HOY, started_at: clock.now(), ended_at: clock.now(), planned_seconds: 1500, done_seconds: 1500, strict: false, dried: false, ...change });

describe('qué deja un aviso', () => {
  it('apagado, nada', async () => {
    const h = await habit();
    await repo.mark(h.id, 'full');
    await session('s1');
    await repo.setDay({ mood: 4, closed_at: clock.now() });
    expect(await queue()).toEqual([]);
  });
  it('encendido: la acción, el enfoque y el cierre, sin ánimo ni notas', async () => {
    await connectors.setHook(cloud, HOOK, true);
    const h = await habit();
    await repo.mark(h.id, 'micro');
    await session('s1');
    await repo.setDay({ mood: 4, closing_energy: 3, good_things: ['algo privado'] });
    expect(await queue()).toHaveLength(2); // el cierre avisa al guardarlo, no al tocarlo
    await repo.setDay({ closed_at: clock.now() });
    const list = (await queue()).map(({ id: _, ready_at, attempts, ...event }) => { expect([ready_at, attempts]).toEqual(['2026-12-25T15:00:08.000Z', 0]); return event; });
    expect(list).toHaveLength(3);
    expect(list).toEqual(expect.arrayContaining([
      { event: 'action_done', name: 'Leer 15 minutos', date: HOY }, { event: 'focus_done', name: 'Leer', minutes: 25, date: HOY }, { event: 'closing_saved', date: HOY },
    ]));
  });
  it('deshacer a tiempo lo cancela; cambiar de nivel, guardar otra vez o respirar no avisan', async () => {
    await connectors.setHook(cloud, HOOK, true);
    const h = await habit();
    await repo.mark(h.id, 'full');
    await repo.unmark(h.id);
    expect(await queue()).toEqual([]);
    await repo.mark(h.id, 'micro');
    await session('s1');
    await repo.setDay({ closed_at: clock.now() });
    await db.hooks.clear();
    await repo.mark(h.id, 'full');
    await session('s1');
    await repo.setDay({ closed_at: clock.now() });
    await session('s2', { kind: 'breathe' });
    await session('s3', { done_seconds: 40 });
    expect(await queue()).toEqual([]);
    await session('s4');
    await repo.dropSession('s4');
    expect(await queue()).toEqual([]);
  });
  it('la cola tiene un tope: sin internet por semanas no crece sin fin', async () => {
    await connectors.setHook(cloud, HOOK, true);
    await db.hooks.bulkPut(Array.from({ length: 200 }, (_, i) => ({ id: `v${i}`, event: 'closing_saved' as const, date: HOY, ready_at: clock.now(), attempts: 0 })));
    await repo.mark((await habit()).id, 'full');
    expect(await queue()).toHaveLength(200);
  });
});

describe('enviar', () => {
  const start = async () => {
    await connectors.setHook(cloud, HOOK, true);
    const h = await habit();
    await repo.mark(h.id, 'full');
    return h;
  };
  it('espera a que pase el aviso con Deshacer, y al cerrar la app sale ya', async () => {
    await start();
    await connectors.send(cloud, false);
    expect(relay).not.toHaveBeenCalled();
    at('25T10:00:09');
    await connectors.send(cloud, false);
    expect(sent()).toEqual(['action_done']);
    expect(await queue()).toEqual([]);
    expect(readHookLast((await db.meta.get('hook_last'))?.value)).toEqual({ at: '2026-12-25T15:00:09.000Z', ok: true, status: 200 });
    await session('s1');
    await connectors.send(cloud, true);
    expect(sent()).toEqual(['action_done', 'focus_done']);
  });
  it('sin internet se queda, y después de tres días ya no se envía', async () => {
    await start();
    at('25T10:01:00');
    relay.mockRejectedValue({ problem: 'offline' });
    await connectors.send(cloud, false);
    await connectors.send(cloud, false);
    expect(await queue()).toMatchObject([{ attempts: 0 }]);
    expect(await db.meta.get('hook_last')).toBeUndefined();
    at('29T10:00:00');
    says('sent', 200);
    relay.mockClear();
    await connectors.send(cloud, false);
    expect(relay).not.toHaveBeenCalled();
    expect(await queue()).toEqual([]);
  });
  it('si el servicio falla lo intenta tres veces, cada vez más tarde, y lo deja', async () => {
    await start();
    says('failed', 500);
    at('25T10:01:00');
    await connectors.send(cloud, false);
    await connectors.send(cloud, false);
    expect(relay).toHaveBeenCalledTimes(1);
    expect(await queue()).toMatchObject([{ attempts: 1, ready_at: '2026-12-25T15:11:00.000Z' }]);
    await connectors.send(cloud, true); // cerrar la app no adelanta un reintento
    expect(relay).toHaveBeenCalledTimes(1);
    at('25T10:12:00');
    await connectors.send(cloud, false);
    at('25T10:40:00');
    relay.mockRejectedValue({ problem: 'server' });
    await connectors.send(cloud, false);
    expect(relay).toHaveBeenCalledTimes(3);
    expect(await queue()).toEqual([]);
    expect(readHookLast((await db.meta.get('hook_last'))?.value)).toMatchObject({ ok: false, status: 500 });
  });
  it('si el servidor dice que está apagado o sin Plus, se apaga aquí también', async () => {
    for (const result of ['off', 'plan'] as const) {
      await start();
      says(result);
      at('25T10:01:00');
      await connectors.send(cloud, false);
      expect([await queue(), (await stored()).on, (await stored()).hook]).toEqual([[], false, HOOK]);
      at('25T10:00:00');
    }
    await start();
    says('limit');
    at('25T10:01:00');
    await connectors.send(cloud, false);
    expect([await queue(), (await stored()).on]).toEqual([[], true]);
    expect(readHookLast((await db.meta.get('hook_last'))?.value)).toMatchObject({ ok: false, status: null });
  });
  it('apagarlo vacía la cola', async () => {
    await start();
    await connectors.setHook(cloud, HOOK, false);
    expect(await queue()).toEqual([]);
    expect(await stored()).toEqual({ feed: null, hook: HOOK, on: false });
  });
});

it('guarda lo que dice la cuenta y conserva lo de los demás conectores', async () => {
  const ask = vi.mocked(cloud.connectors);
  ask.mockResolvedValue(null);
  await connectors.refresh(cloud);
  expect(await db.meta.get('connectors')).toBeUndefined();
  ask.mockResolvedValue({ feed: 'b'.repeat(64), hook: HOOK, on: true });
  await connectors.refresh(cloud);
  expect(await stored()).toEqual({ feed: 'b'.repeat(64), hook: HOOK, on: true });
  await connectors.setFeed(cloud, true);
  expect(await stored()).toEqual({ feed: 'a'.repeat(64), hook: HOOK, on: true });
  await connectors.setFeed(cloud, false);
  expect(await stored()).toEqual({ feed: null, hook: HOOK, on: true });
  ask.mockResolvedValue(null); // lo apagó todo desde otro teléfono
  await connectors.refresh(cloud);
  expect(await stored()).toEqual({ feed: null, hook: null, on: false });
});
it('un dato raro cuenta como apagado', () => {
  for (const raw of [null, undefined, 5, 'x', {}, { feed: 'corta', hook: 'http://x.com', on: true }, { hook: 'https://127.0.0.1/', on: true }]) expect(readConnectors(raw)).toEqual({ feed: null, hook: null, on: false });
  for (const raw of [null, undefined, {}, { at: 1, ok: true }]) expect(readHookLast(raw)).toBeNull();
});
