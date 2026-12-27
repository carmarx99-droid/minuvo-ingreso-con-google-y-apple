import { useMemo } from 'react';
import { suggestMicro } from '../content/library.ts';
import { repo } from '../data/store.ts';
import { readCapture, type Capture, type LocalDate, type LocalTime } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { Button } from '../ui/Button.tsx';
import { useShell } from './shared.ts';

const t = es.capture;
export type Planned = Exclude<Capture, { kind: 'low' }>;

/** A dónde lleva lo que se entendió. null: ese módulo está apagado. */
export interface CaptureRoutes {
  today: LocalDate;
  time: LocalTime;
  calendar: boolean;
  /** Hoy en su versión mínima. */
  onMinimum: () => void;
  onBreathe: (() => void) | null;
  onFocus: ((title: string, minutes: number) => void) | null;
}

/** Sin Calendario, una fecha se guarda como tarea de ese día, con la hora en el nombre. */
export function useCapture(text: string, { today, time, calendar }: CaptureRoutes): Capture | null {
  return useMemo(() => {
    const found = readCapture(text, { today, time });
    return found?.kind === 'date' && !calendar ? { kind: 'task', title: found.at ? `${found.title}, ${found.at}` : found.title, on: found.on } : found;
  }, [text, today, time, calendar]);
}
/** El hábito lleva los minutos en el nombre: es lo que la persona escribió. */
export const captureTitle = (c: Planned): string => (c.kind === 'habit' ? c.full : c.title);

/** Guarda lo entendido tal cual, y ofrece deshacerlo. */
export function useSaveCapture(onSaved: () => void): (capture: Planned) => void {
  const { notify, run } = useShell();
  return (capture) => run(async () => {
    const title = captureTitle(capture);
    const input = { title, micro_action: suggestMicro(capture.title), energy_level: 'medium' as const };
    let undo: () => Promise<unknown>;
    if (capture.kind === 'date') {
      const { id } = await repo.saveDate({ title, on_date: capture.on, at_time: capture.at, yearly: capture.yearly });
      undo = () => repo.removeDate(id);
    } else {
      const { id } = await (capture.kind === 'habit' ? repo.addHabit({ ...input, weekdays: capture.weekdays }) : repo.addTask({ ...input, due_on: capture.on }));
      undo = () => repo.removeItem(id);
    }
    onSaved();
    notify(t.saved[capture.kind], () => run(undo));
  });
}

/** Una línea con lo que se entendió, y un toque para guardarlo. El botón envía el formulario que la contiene. */
export function CapturePreview({ capture, routes, onEdit }: { capture: Capture; routes: CaptureRoutes; onEdit: (capture: Planned) => void }) {
  const { today, onMinimum, onBreathe, onFocus } = routes;
  if (capture.kind === 'low') {
    const breathe = onBreathe && <Button key="b" kind={capture.calm ? 'primary' : 'plain'} wide onPress={onBreathe}>{t.breathe}</Button>;
    const least = <Button key="m" kind={capture.calm && onBreathe ? 'plain' : 'primary'} wide onPress={onMinimum}>{t.minimum}</Button>;
    return (
      <div className="capture">
        <p role="status">{capture.calm ? t.tense : t.low}</p>
        {capture.calm ? [breathe, least] : [least, breathe]}
      </div>
    );
  }
  const minutes = capture.kind === 'habit' ? capture.minutes : null;
  return (
    <div className="capture">
      <p role="status" className="capture-line">{t.found} <strong>{t.kinds[capture.kind]}</strong> · {t.when(capture, today)}</p>
      <Button kind="primary" wide submit>{es.save}</Button>
      <div className="actions">
        {minutes !== null && onFocus && <Button kind="text" onPress={() => onFocus(capture.title, minutes)}>{t.now(minutes)}</Button>}
        <Button kind="text" onPress={() => onEdit(capture)}>{t.change}</Button>
      </div>
    </div>
  );
}
