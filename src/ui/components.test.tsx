// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyAppearance, loadAppearance, saveAppearance } from './appearance.ts';
import { Button } from './Button.tsx';
import { Field } from './Field.tsx';
import { Row } from './Row.tsx';
import { Sheet } from './Sheet.tsx';
import { TabBar } from './TabBar.tsx';

afterEach(cleanup);
const none = () => undefined;

describe('Button', () => {
  it('no envía formularios por accidente y anuncia si está activado', async () => {
    const press = vi.fn();
    render(<Button pressed onPress={press}>Solo hoy</Button>);
    const b = screen.getByRole('button', { name: 'Solo hoy', pressed: true });
    expect(b.getAttribute('type')).toBe('button');
    await userEvent.click(b);
    expect(press).toHaveBeenCalledOnce();
  });
  it('con solo un icono tiene nombre; desactivado no responde', async () => {
    const press = vi.fn();
    render(<Button icon={<svg />} label="Agregar" disabled onPress={press} />);
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(press).not.toHaveBeenCalled();
  });
});

describe('Field', () => {
  it('une etiqueta, ayuda y error con el campo', async () => {
    const change = vi.fn();
    render(<Field label="Nombre" hint="Corto" error="Falta el nombre" value="" onChange={change} />);
    const input = screen.getByRole('textbox', { name: 'Nombre' });
    const ids = input.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toEqual(['Corto', 'Falta el nombre']);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    await userEvent.type(input, 'a');
    expect(change).toHaveBeenCalledWith('a');
  });
});

describe('Row', () => {
  it('separa marcar de abrir', async () => {
    const mark = vi.fn(), open = vi.fn();
    render(<ul><Row title="Leer" check={{ checked: false, onChange: mark }} onOpen={open} /></ul>);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Leer' }));
    expect(mark).toHaveBeenCalledWith(true);
    expect(open).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Leer' }));
    expect(open).toHaveBeenCalledOnce();
  });
  it('sin acción no finge ser un botón', () => {
    render(<ul><Row title="Dato" /></ul>);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('TabBar', () => {
  it('marca la sección actual y avisa del cambio', async () => {
    const change = vi.fn();
    render(<TabBar tabs={[{ id: 'a', label: 'Hoy', icon: null }, { id: 'b', label: 'Todo', icon: null }]} current="a" onChange={change} />);
    expect(screen.getByRole('button', { name: 'Hoy' }).getAttribute('aria-current')).toBe('page');
    await userEvent.click(screen.getByRole('button', { name: 'Todo' }));
    expect(change).toHaveBeenCalledWith('b');
  });
});

describe('Sheet', () => {
  it('se abre con título y se cierra con el botón', async () => {
    const close = vi.fn();
    render(<Sheet open title="Editar" onClose={close}><p>Contenido</p></Sheet>);
    expect(screen.getByRole('dialog', { name: 'Editar' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(close).toHaveBeenCalledOnce();
  });
  it('cerrada no deja contenido en la página', () => {
    render(<Sheet open={false} title="Editar" onClose={none}><p>Contenido</p></Sheet>);
    expect(screen.queryByText('Contenido')).toBeNull();
  });
});

describe('apariencia', () => {
  beforeEach(() => localStorage.clear());
  it('guarda y recupera ambiente, escena y modo legible', () => {
    const look = { ambient: 'plum', scene: 'pond', readable: true, style: 'text' } as const;
    saveAppearance(look);
    expect(loadAppearance()).toEqual(look);
    applyAppearance(look);
    expect(document.documentElement.dataset).toMatchObject({ palette: 'plum', tone: 'dark' });
    expect(document.documentElement.hasAttribute('data-readable')).toBe(true);
    applyAppearance({ ambient: 'daylight', readable: false }, '17:30');
    expect(document.documentElement.dataset).toMatchObject({ palette: 'dusk', tone: 'light' });
    expect(document.documentElement.hasAttribute('data-readable')).toBe(false);
  });
  it('ignora datos dañados', () => {
    localStorage.setItem('app.appearance', '{"ambient":"rosa","readable":"sí"}');
    expect(loadAppearance()).toEqual({ ambient: 'daylight', scene: 'greenhouse', readable: false, style: 'companion' });
    localStorage.setItem('app.appearance', '{');
    expect(loadAppearance().ambient).toBe('daylight');
  });
});
