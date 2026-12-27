import { use, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { es } from '../i18n/es.ts';
import { Button } from './Button.tsx';
import { CloseIcon } from './icons.tsx';
import { SheetNotice } from './sheetNotice.ts';

export interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Usa el `<dialog>` del navegador: atrapa el foco, cierra con Escape y lo devuelve al salir. */
export function Sheet({ open, title, onClose, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const notice = use(SheetNotice);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // tocó fuera del contenido
      }}
    >
      {open && (
        <>
          <div className="sheet-head">
            <h2 id={id}>{title}</h2>
            <Button kind="text" icon={<CloseIcon />} label={es.close} onPress={onClose} />
          </div>
          <div className="sheet-body">{children}</div>
          {notice}
        </>
      )}
    </dialog>
  );
}
