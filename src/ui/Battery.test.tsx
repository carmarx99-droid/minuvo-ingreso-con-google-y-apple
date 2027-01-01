// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Energy } from '../domain/index.ts';
import { Battery } from './Battery.tsx';

afterEach(cleanup);

function arma(value: Energy | null) {
  const onFeel = vi.fn(), onPick = vi.fn();
  render(<Battery label="Energía" value={value} onFeel={onFeel} onPick={onPick} />);
  return { onFeel, onPick, control: screen.getByRole<HTMLInputElement>('slider', { name: 'Energía' }) };
}

describe('Battery', () => {
  it('sin responder no afirma nada; un toque en el medio ya elige', () => {
    const { control, onPick } = arma(null);
    expect(control.getAttribute('aria-valuetext')).toBe('Sin elegir');
    fireEvent.pointerDown(control);
    fireEvent.pointerUp(control);
    expect(onPick.mock.calls).toEqual([['medium', true, 50]]);
  });
  it('mientras arrastra solo avisa; guarda una vez, al soltar', () => {
    const { control, onFeel, onPick } = arma('low');
    fireEvent.pointerDown(control);
    fireEvent.input(control, { target: { value: '60' } });
    fireEvent.input(control, { target: { value: '90' } });
    expect(control.getAttribute('aria-valuetext')).toBe('Alta');
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.pointerUp(control);
    fireEvent.change(control);
    expect(onPick.mock.calls).toEqual([['high', true, 90]]);
    expect(onFeel.mock.calls).toEqual([[60], [90], [null]]);
  });
  it('si el dedo iba a deslizar la página, vuelve a como estaba', () => {
    const { control, onFeel, onPick } = arma(null);
    fireEvent.pointerDown(control);
    fireEvent.input(control, { target: { value: '90' } });
    fireEvent.pointerCancel(control);
    expect(control.getAttribute('aria-valuetext')).toBe('Sin elegir');
    expect(onPick).not.toHaveBeenCalled();
    expect(onFeel).toHaveBeenLastCalledWith(null);
  });
  it('con el teclado guarda en cada paso sin cerrarse, y Enter confirma', () => {
    const { control, onPick } = arma('medium');
    fireEvent.input(control, { target: { value: '70' } });
    expect(onPick).toHaveBeenLastCalledWith('high', false, 70);
    fireEvent.keyUp(control, { key: 'Enter' });
    expect(onPick).toHaveBeenLastCalledWith('high', true, 70);
  });
});
