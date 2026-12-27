// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { StylePicker } from '../screens/StylePicker.tsx';
import { Brote } from './Brote.tsx';

afterEach(cleanup);
const alto = (stage: 0 | 1 | 2 | 3 | 4) => {
  const { container } = render(<Brote stage={stage} mood="calm" bloom={false} />);
  return Number(container.querySelector('svg')?.getAttribute('height'));
};

it('cada etapa es más alta que la anterior', () => {
  const altos = ([0, 1, 2, 3, 4] as const).map(alto);
  expect(altos).toEqual([...altos].sort((a, b) => a - b));
  expect(new Set(altos).size).toBe(5);
});
it('es decorativo y solo florece cuando corresponde', () => {
  const { container, rerender } = render(<Brote stage={0} mood="calm" bloom={false} />);
  expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  expect(container.querySelector('.brote-bloom')).toBeNull();
  rerender(<Brote stage={0} mood="happy" bloom />);
  expect(container.querySelector('.brote-bloom')).not.toBeNull();
});
it('el estilo se elige en un toque, sin depender de Ajustes', async () => {
  const change = vi.fn();
  const { getByRole } = render(<StylePicker value="companion" onChange={change} />);
  expect(getByRole('button', { name: /^Con Brote/, pressed: true })).toBeTruthy();
  await userEvent.click(getByRole('button', { name: /^Solo texto/ }));
  expect(change).toHaveBeenCalledExactlyOnceWith('text');
});
