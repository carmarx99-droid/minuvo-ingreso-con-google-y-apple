import type { AppData } from '../../data/hooks.ts';
import { repo } from '../../data/store.ts';
import { toggleModule } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { useShell } from '../shared.ts';

/** El ánimo sale del cierre del día. Si está apagado, se ofrece encenderlo aquí mismo. */
export function TurnOnClosing({ data, note }: { data: AppData; note: string }) {
  const { run } = useShell();
  return (
    <>
      <p className="note">{note}</p>
      <div className="actions"><Button onPress={() => run(() => repo.setProfile({ modules: toggleModule(data.modules, 'closing') }))}>{es.patterns.closing}</Button></div>
    </>
  );
}
