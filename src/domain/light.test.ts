import { describe, expect, it } from 'vitest';
import { AMBIENTS, hourOf, LIGHTS, lightsOf, paletteOf, readAmbient, readScene, sunAt, toneOf } from './light.ts';

describe('Luz del Día', () => {
  it.each([['04:59', 'night'], ['05:00', 'dawn'], ['07:59', 'dawn'], ['08:00', 'morning'], ['12:00', 'afternoon'], ['17:00', 'dusk'], ['18:59', 'dusk'], ['19:00', 'night'], ['00:00', 'night']])('a las %s es %s', (time, hour) => {
    expect(hourOf(time)).toBe(hour);
    expect(paletteOf('daylight', time)).toBe(hour);
  });
  it('un ambiente fijo no cambia con la hora', () => {
    for (const ambient of AMBIENTS.slice(1)) expect(paletteOf(ambient, '03:00')).toBe(paletteOf(ambient, '15:00'));
  });
  it('el sol sale a un lado, llega alto a mediodía y se pone al otro; de noche va la luna', () => {
    expect(sunAt('05:00')).toEqual({ x: 0, y: 0, moon: false });
    expect(sunAt('12:00')).toEqual({ x: 0.5, y: 1, moon: false });
    expect(sunAt('19:00')).toMatchObject({ x: 0, moon: true });
    expect(sunAt('00:00')).toEqual({ x: 0.5, y: 1, moon: true });
    for (let h = 0; h < 24; h++) {
      const { x, y } = sunAt(`${String(h).padStart(2, '0')}:30`);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(1);
    }
  });
  it('el tono decide los colores de Brote', () => {
    expect(['dusk', 'night', 'forest', 'plum', 'ink'].map((p) => toneOf(p as 'dusk'))).toEqual(['light', 'dark', 'dark', 'dark', 'light']);
  });
  it('un valor desconocido vuelve a lo de siempre', () => {
    expect([readAmbient('neon'), readAmbient('plum'), readScene(undefined), readScene('pond')]).toEqual(['daylight', 'plum', 'greenhouse', 'pond']);
  });
});

describe('lo que se enciende con el progreso', () => {
  it('nada antes de empezar, todo cuando el día cuenta', () => {
    expect(lightsOf(0, 5, false)).toBe(0);
    expect(lightsOf(0, 0, true)).toBe(0);
    expect(lightsOf(1, 9, true)).toBe(LIGHTS);
    expect(lightsOf(3, 0, false)).toBe(LIGHTS);
  });
  it('una sola acción siempre se nota, y no se llena antes de tiempo', () => {
    expect(lightsOf(1, 40, false)).toBe(1);
    expect(lightsOf(40, 1, false)).toBe(LIGHTS - 1);
    expect(lightsOf(2, 2, false)).toBe(4);
  });
});
