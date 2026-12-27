import type { Style } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Brote } from '../ui/Brote.tsx';

const t = es.style;

/**
 * Elegir entre Brote y solo texto, en un toque.
 * No sabe dónde está ni guarda nada: hoy la usa Ajustes y mañana la bienvenida, con el mismo `onChange`.
 */
export function StylePicker({ value, onChange }: { value: Style; onChange: (style: Style) => void }) {
  return (
    <div className="styles" role="group" aria-label={t.label}>
      <button type="button" className="style-option" aria-pressed={value === 'companion'} onClick={() => onChange('companion')}>
        <span className="style-figure"><Brote stage={1} mood="happy" bloom={false} size={64} /></span>
        <strong>{t.companion}</strong>
        <span className="note">{t.companionNote}</span>
      </button>
      <button type="button" className="style-option" aria-pressed={value === 'text'} onClick={() => onChange('text')}>
        <span className="style-figure" aria-hidden="true"><i /><i /><i /></span>
        <strong>{t.text}</strong>
        <span className="note">{t.textNote}</span>
      </button>
    </div>
  );
}
