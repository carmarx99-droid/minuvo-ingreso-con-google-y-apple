import { LEVELS, type Level } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Row } from '../ui/Row.tsx';

const t = es.more;

/**
 * Elegir cuánta app ver, en un toque. No guarda nada ni sabe dónde está:
 * hoy la usa el aviso al actualizar y mañana la bienvenida, con el mismo `onChange`.
 */
export function LevelPicker({ onChange }: { onChange: (level: Level) => void }) {
  return (
    <ul className="group">
      {LEVELS.map((level) => <Row key={level} title={t.levels[level]} note={t.levelNotes[level]} onOpen={() => onChange(level)} />)}
    </ul>
  );
}
