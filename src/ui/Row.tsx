import type { ReactNode } from 'react';
import { feel } from './feel.ts';
import { CheckIcon } from './icons.tsx';
import { Tick } from './Tick.tsx';

export interface RowProps {
  title: string;
  note?: string;
  /** Marcar y abrir son dos controles separados, cada uno con su área táctil. `fresh`: se acaba de marcar, y se celebra. `firm`: del Modo Estricto; `last`: con esta queda todo hecho; `asks`: antes de marcarla pide algo, así que todavía no está hecha. */
  check?: { checked: boolean; onChange: (checked: boolean) => void; fresh?: boolean; firm?: boolean; last?: boolean; asks?: boolean };
  onOpen?: () => void;
  /** Dibujo decorativo al inicio. */
  figure?: ReactNode;
  icon?: ReactNode;
  /** Dato breve al final. */
  value?: ReactNode;
  /** Un botón al final, aparte del texto: su área no se mezcla con abrir. */
  action?: ReactNode;
  /** Con esto, la fila viaja a su lugar nuevo cuando cambia de sitio (`ui/fly.ts`). */
  fly?: string;
  /** Si se define, tocar el texto despliega `children` debajo. */
  expanded?: boolean;
  children?: ReactNode;
}

/** Va dentro de `<ul className="group">`. */
export function Row({ title, note, check, onOpen, figure, icon, value, action, fly, expanded, children }: RowProps) {
  const toggle = () => {
    if (!check) return;
    feel(check.checked ? 'off' : check.asks ? 'pick' : check.last ? 'complete' : 'on');
    check.onChange(!check.checked);
  };
  const text = (
    <>
      {icon}
      <span className="row-text">
        <span className="row-title">{title}</span>
        {note && <span className="note">{note}</span>}
      </span>
      {value && <span className="row-value">{value}</span>}
    </>
  );
  return (
    <li className="row" data-done={check?.checked || undefined} data-fly={fly}>
      {figure && <span className="row-figure">{figure}</span>}
      {check && (
        <button
          type="button"
          role="checkbox"
          className="row-check"
          aria-checked={check.checked}
          aria-label={title}
          onClick={toggle}
        >
          <i data-fresh={check.fresh || undefined}>
            <CheckIcon />
          </i>
        </button>
      )}
      {check?.firm && <Tick onTap={toggle} />}
      {onOpen ? (
        <button type="button" className="row-main" aria-expanded={expanded} onClick={onOpen}>
          {text}
        </button>
      ) : (
        <div className="row-main">{text}</div>
      )}
      {action && <span className="row-action">{action}</span>}
      {expanded && <div className="row-more">{children}</div>}
    </li>
  );
}
