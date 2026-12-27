// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askFacing, facing, startFacing, stopFacing } from './facedown.ts';

const send = (beta: number | null, gamma: number | null) => dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma }));

describe('cómo está el teléfono', () => {
  it.each([[0, 0, 'up'], [45, 0, 'up'], [90, 0, 'up'], [180, 0, 'down'], [-178, 4, 'down'], [165, -20, 'down'], [140, 0, null], [175, 40, null], [178, 80, 'up']])('beta %s y gamma %s: %s', (beta, gamma, way) => {
    expect(facing(beta, gamma)).toBe(way);
  });
});

describe('escuchar el sensor', () => {
  const said: string[] = [];
  const lost = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    said.length = 0;
    lost.mockClear();
    vi.stubGlobal('DeviceOrientationEvent', class {});
    startFacing((way) => said.push(way), lost);
  });
  afterEach(() => { stopFacing(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('avisa cuando el gesto se sostiene, no con un temblor', () => {
    send(178, 0);
    vi.advanceTimersByTime(200);
    send(20, 0);
    vi.advanceTimersByTime(200);
    send(178, 0);
    expect(said).toEqual([]);
    vi.advanceTimersByTime(400);
    expect(said).toEqual(['down']);
    send(60, 0);
    vi.advanceTimersByTime(800);
    expect(said).toEqual(['down', 'up']);
    expect(lost).not.toHaveBeenCalled();
  });
  it('un computador responde vacío: se rinde pronto y sin errores', () => {
    send(null, null);
    vi.advanceTimersByTime(1300);
    expect(lost).toHaveBeenCalledOnce();
    send(178, 0);
    vi.advanceTimersByTime(1000);
    expect(said).toEqual([]);
  });
});

describe('permiso', () => {
  afterEach(() => vi.unstubAllGlobals());
  const ask = (requestPermission?: () => Promise<string>) => vi.stubGlobal('DeviceOrientationEvent', Object.assign(class {}, requestPermission ? { requestPermission } : {}));
  it('en iPhone vale lo que responda la persona; en los demás no se pregunta', async () => {
    ask();
    expect(await askFacing()).toBe(true);
    ask(() => Promise.resolve('granted'));
    expect(await askFacing()).toBe(true);
    ask(() => Promise.resolve('denied'));
    expect(await askFacing()).toBe(false);
    ask(() => Promise.reject(new Error('NotAllowedError')));
    expect(await askFacing()).toBe(false);
    vi.stubGlobal('DeviceOrientationEvent', undefined);
    expect(await askFacing()).toBe(false);
  });
});
