import { use, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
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

/** Menos que esto no es un teclado: es la barra del navegador que aparece o se esconde. */
const KEYBOARD = 120;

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

  // El teclado del teléfono tapa la parte de abajo sin avisarle a la página: la hoja se sube a lo que queda a la vista.
  useEffect(() => {
    const dialog = ref.current, view = window.visualViewport;
    if (!open || !dialog || !view) return;
    const fit = () => {
      const full = document.documentElement.clientHeight;
      const keys = view.scale === 1 && full - view.height > KEYBOARD;
      dialog.toggleAttribute('data-keys', keys);
      if (!keys) return;
      dialog.style.setProperty('--seen', `${view.height}px`);
      dialog.style.setProperty('--under', `${Math.max(0, full - view.height - view.offsetTop)}px`);
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
      dialog.removeAttribute('data-keys');
    };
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
