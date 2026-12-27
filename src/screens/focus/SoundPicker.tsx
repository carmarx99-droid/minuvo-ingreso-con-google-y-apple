import { SOUNDS, type Sound } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Segments } from '../../ui/Segments.tsx';

const t = es.focus;
const OPTIONS = SOUNDS.map((s) => [s, t.sounds[s]] as const);

export const SoundPicker = ({ value, onChange }: { value: Sound; onChange: (sound: Sound) => void }) =>
  <Segments label={t.sound} options={OPTIONS} value={value} onChange={onChange} />;
