// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Task } from '../../domain/index.ts';
import { Frontier } from './Frontier.tsx';

afterEach(cleanup);

const T = '2026-12-01T00:00:00.000Z', HOY = '2026-12-29';
const task = (id: string, due_on: string): Task => ({
  id, title: id, due_on, kind: 'task', user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0, system_id: null,
  micro_action: 'm', micro_seconds: 120, energy_level: 'medium', target_value: null, unit: null, paused_at: null, identity: null, weekdays: null, position: 0,
});

it('cuenta lo que queda en hoy y lo que iría a mañana, y no guarda hasta confirmar', () => {
  const onConfirm = vi.fn();
  render(<Frontier today={HOY} items={[task('Pagar', HOY), task('Leer', HOY), task('Llamar', '2026-12-30')]} logs={[]} anchors={new Set(['Pagar'])}
    stood={[]} moves={[{ id: 'Leer', from: HOY, to: '2026-12-30' }]} onConfirm={onConfirm} onCancel={() => undefined} />);
  const side = (name: string) => within(screen.getByRole('heading', { name }).parentElement!).getAllByRole('listitem').map((li) => li.textContent);
  expect(side('Hoy (1)')).toEqual(['PagarInnegociable']);
  expect(side('Mañana (2)')).toEqual(['LeerHoy → Mañana, puede esperar', 'Llamar']);
  expect(screen.getByText('Hoy más liviano: 1 cosa pasa a mañana.')).toBeTruthy();
  expect(onConfirm).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(onConfirm).toHaveBeenCalledOnce();
});
