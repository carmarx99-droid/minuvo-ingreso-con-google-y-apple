// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class Param { value = 0; cancelScheduledValues = vi.fn(); setValueAtTime = vi.fn(); linearRampToValueAtTime = vi.fn(); }
const gain = { gain: new Param(), connect: vi.fn() };
const sources: { loop: boolean; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
let resumed = 0;
class Fake {
  state = 'suspended'; currentTime = 5; sampleRate = 8000; destination = {};
  resume() { resumed++; this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  createGain() { return gain; }
  createBuffer(_: number, length: number) { return { length, copyToChannel: vi.fn() }; }
  createBufferSource() { const s = { loop: false, buffer: null, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }; sources.push(s); return s; }
}
const load = async () => { vi.resetModules(); return import('./alarm.ts'); };
const loops = () => sources.filter((s) => s.loop);

describe('la alarma de «Boca abajo»', () => {
  beforeEach(() => { sources.length = 0; resumed = 0; vi.stubGlobal('AudioContext', Fake); vi.stubGlobal('navigator', { audioSession: { type: 'auto' } }); });
  afterEach(() => vi.unstubAllGlobals());
  const kind = () => (navigator as unknown as { audioSession: { type: string } }).audioSession.type;

  it('se desbloquea en el toque sin que se oiga nada', async () => {
    const { unlockAlarm } = await load();
    unlockAlarm();
    expect([resumed, sources.length, loops().length, kind()]).toEqual([1, 1, 0, 'auto']);
  });
  it('suena una sola vez aunque se pida varias, baja de volumen y calla', async () => {
    const { unlockAlarm, setAlarm } = await load();
    unlockAlarm();
    setAlarm('loud');
    setAlarm('loud');
    expect([loops().length, kind()]).toEqual([1, 'playback']);
    setAlarm('soft');
    expect(loops()).toHaveLength(1);
    setAlarm('off');
    expect(loops()[0]!.stop).toHaveBeenCalledOnce();
    expect(kind()).toBe('auto');
  });
  it('sin Web Audio, o sin el toque, no falla: queda el aviso en pantalla', async () => {
    const quiet = await load();
    quiet.setAlarm('loud');
    quiet.setAlarm('off');
    vi.stubGlobal('AudioContext', undefined);
    const none = await load();
    expect(() => { none.unlockAlarm(); none.setAlarm('loud'); none.renewAlarm(); none.restAlarm(); }).not.toThrow();
    expect(loops()).toHaveLength(0);
  });
});
