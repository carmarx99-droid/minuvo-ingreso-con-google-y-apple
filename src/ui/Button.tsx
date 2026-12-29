import type { ReactNode } from 'react';
import type { Provider } from '../config/providers.ts';

interface Common {
  kind?: 'plain' | 'primary' | 'text' | 'danger';
  disabled?: boolean;
  wide?: boolean;
  /** Solo para botones que quedan activados, como un filtro. */
  pressed?: boolean;
  /** Los colores que pide la marca, en vez de los nuestros. */
  brand?: Provider;
  /** Abre o cierra algo debajo. */
  expanded?: boolean;
}
type Action = { submit: true; onPress?: never } | { submit?: false; onPress: () => void };
/** Un botón lleva texto. Si solo muestra un icono, `label` es obligatorio. */
export type ButtonProps = Common & Action &
  ({ children: ReactNode; icon?: ReactNode; label?: never } | { icon: ReactNode; label: string; children?: never });

export function Button({ onPress, kind = 'plain', disabled, wide, submit, pressed, expanded, brand, icon, label, children }: ButtonProps) {
  return (
    <button
      type={submit ? 'submit' : 'button'}
      className="btn"
      data-kind={kind}
      data-wide={wide || undefined}
      data-brand={brand}
      data-icon={label ? true : undefined}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      disabled={disabled}
      onClick={onPress}
    >
      {icon}
      {children}
    </button>
  );
}
