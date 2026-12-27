import { APP_NAME } from '../config/brand.ts';
import { clock } from '../data/store.ts';
import { toIcs, type CalendarEvent } from '../domain/index.ts';
import { es } from '../i18n/es.ts';
import { isIos } from '../pwa.ts';
import { Button } from '../ui/Button.tsx';
import { saveFile } from '../ui/saveFile.ts';
import { useShell } from './shared.ts';

const t = es.connectors.single;
/** «Examen final» → «examen-final.ics» */
const nameOf = (title: string) => `${title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'fecha'}.ics`;

/** Un archivo con esa sola fecha. Se arma en el teléfono: no necesita cuenta ni internet. */
export function AddToCalendar({ event }: { event: Omit<CalendarEvent, 'updated'> }) {
  const { notify, run } = useShell();
  return (
    <div className="to-calendar">
      <Button kind="text" onPress={() => run(async () => {
        const text = toIcs([{ ...event, updated: clock.now() }], { app: APP_NAME, timeZone: clock.timeZone });
        if (await saveFile(nameOf(event.title), text, 'text/calendar')) notify(t.made);
      })}>{t.add}</Button>
      {isIos() && <p className="note">{t.ios}</p>}
    </div>
  );
}
