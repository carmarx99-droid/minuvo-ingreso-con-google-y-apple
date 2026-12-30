import { useEffect, useRef } from 'react';
import { es } from '../i18n/es.ts';
import { Button } from './Button.tsx';

export interface Notice {
  id: number;
  text: string;
  undo?: () => void;
  /** Lo que dice el botón. Sin esto, Deshacer. */
  label?: string;
}

/**
 * La región existe siempre para que los lectores de pantalla anuncien lo que entra en ella.
 * Con una hoja abierta el aviso va dentro de ella (`SheetNotice`): el navegador bloquea todo lo que queda afuera.
 */
export function Toast({ notice, onDone }: { notice: Notice | null; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!notice) return;
    ref.current?.showPopover?.(); // sube a la capa superior para no quedar tapado
    const t = setTimeout(onDone, notice.undo ? 7000 : 4000); // sin nada que tocar, estorba menos
    return () => clearTimeout(t);
  }, [notice, onDone]);
  return (
    <div role="status">
      {notice && (
        <div className="toast" key={notice.id} ref={ref} popover="manual">
          <span>{notice.text}</span>
          {notice.undo && (
            <Button kind="text" onPress={() => { onDone(); notice.undo?.(); }}>{notice.label ?? es.undo}</Button>
          )}
        </div>
      )}
    </div>
  );
}
