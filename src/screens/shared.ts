import { createContext, use } from 'react';

export interface Shell {
  /** Muestra un aviso breve, con Deshacer si se puede. `label` cambia ese botón cuando propone otra cosa. */
  notify: (text: string, undo?: () => void, label?: string) => void;
  /** Quita el aviso que haya, cuando taparía lo que acaba de aparecer. */
  hush: () => void;
  /** Ejecuta un cambio y avisa si no se pudo guardar. */
  run: (work: () => Promise<unknown>) => void;
}
export const ShellContext = createContext<Shell | null>(null);
export function useShell(): Shell {
  const shell = use(ShellContext);
  if (!shell) throw new Error('Falta ShellContext');
  return shell;
}
