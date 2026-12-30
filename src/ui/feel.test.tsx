// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { feel, keepFeel } from './feel.ts';
import { Row } from './Row.tsx';

const root = document.documentElement;
const vibrate = vi.fn();
beforeEach(() => { vibrate.mockClear(); Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true }); });
afterEach(() => { cleanup(); root.removeAttribute('data-strict'); Reflect.deleteProperty(navigator, 'standalone'); Reflect.deleteProperty(HTMLInputElement.prototype, 'switch'); });

describe('lo que siente el dedo', () => {
  it('fuera del Modo Estricto la página no vibra al marcar; firmar sí, que se hace antes de empezar', () => {
    feel('on');
    feel('pick');
    expect(vibrate).not.toHaveBeenCalled();
    feel('seal');
    expect(vibrate).toHaveBeenCalledOnce();
  });
  it('durante el reto, desmarcar, marcar y completar el día se sienten distinto', async () => {
    root.setAttribute('data-strict', '');
    const check = { onChange: () => undefined, firm: true };
    render(<ul><Row title="A" check={{ ...check, checked: true }} /><Row title="B" check={{ ...check, checked: false }} /><Row title="C" check={{ ...check, checked: false, last: true }} /></ul>);
    for (const name of ['A', 'B', 'C']) await userEvent.click(screen.getByRole('checkbox', { name }));
    expect(new Set(vibrate.mock.calls.map((c) => JSON.stringify(c))).size).toBe(3);
  });
  it('elegir se siente una vez: lo que ya estaba elegido, no', async () => {
    root.setAttribute('data-strict', '');
    keepFeel();
    render(<><button className="segment" aria-pressed="true">Uno</button><button className="segment" aria-pressed="false">Dos</button></>);
    await userEvent.click(screen.getByText('Uno'));
    expect(vibrate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByText('Dos'));
    expect(vibrate).toHaveBeenCalledOnce();
  });
  it('en iPhone el dedo toca un interruptor del sistema, y marca una sola vez', async () => {
    Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
    Object.defineProperty(HTMLInputElement.prototype, 'switch', { value: false, configurable: true });
    const mark = vi.fn();
    const { container } = render(<ul><Row title="Leer" check={{ checked: false, onChange: mark, firm: true }} /></ul>);
    const tick = container.querySelector('.tick')!;
    expect(tick.querySelector('input')!.hasAttribute('switch')).toBe(true);
    await userEvent.click(tick);
    expect(mark.mock.calls).toEqual([[true]]);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Leer' })); // con teclado o lector de pantalla
    expect(mark).toHaveBeenCalledTimes(2);
  });
});
