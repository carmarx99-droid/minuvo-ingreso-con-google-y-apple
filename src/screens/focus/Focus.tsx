import { useEffect, useState } from 'react';
import type { AppData } from '../../data/hooks.ts';
import { CLOUD } from '../../data/session.ts';
import { activeDates, BREATHS, companion, MINUTES, WAITS, plants, plantSize, bloomOf, type Item, type LocalDate } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { estricto } from '../../i18n/estricto.ts';
import { session } from '../../session/engine.ts';
import { askFacing } from '../../session/facedown.ts';
import { focusPrefs, setPrefs } from '../../session/prefs.ts';
import { useSeat } from '../../session/room.ts';
import { prepare } from '../../session/sound.ts';
import { Button } from '../../ui/Button.tsx';
import { FaceDownIcon, GroupIcon } from '../../ui/icons.tsx';
import { Pet } from '../../ui/Pet.tsx';
import { Plant } from '../../ui/Plant.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { SoundPicker } from './SoundPicker.tsx';

const t = es.focus;
const TIMES = MINUTES.map((m) => [String(m), String(m)] as const);
const QUITS = WAITS.map((m) => [String(m), t.boxWaits(m)] as const);
/** Cuántas plantas recientes asoman en la fila del invernadero. */
const RECENT = 4;

export type FocusPage = 'breathe' | 'routines' | 'greenhouse' | 'group';
export interface FocusProps {
  data: AppData;
  today: LocalDate;
  /** Para qué es la sesión. */
  target: Item | null;
  /** Sin fuerza por hoy. */
  wilted: boolean;
  onTarget: () => void;
  onPage: (page: FocusPage) => void;
}

/** La pestaña Enfoque cuando no corre nada. Muestra solo los módulos encendidos. */
export function Focus({ data, today, target, wilted, onTarget, onPage }: FocusProps) {
  const { active, sessions, routines } = data;
  const seat = useSeat();
  const { minutes, sound, strict, box, wait } = focusPrefs.use();
  /** Dijo que no al permiso, o no hay sensor. No es un error: sigue como modo estricto. */
  const [plain, setPlain] = useState(false);
  useEffect(() => { prepare(sound); }, [sound]);
  const recent = plants(sessions).slice(-RECENT);

  return (
    <main className="page" data-grid>
      {active.has('timer') && (
        <>
          <section className="session" data-block="sky">
            {!data.strict && <div className="focus-pair">
              <Plant size={plantSize(minutes * 60)} width={76} />
              {data.style === 'companion' && <Pet energy={data.days.find((d) => d.local_date === today)?.energy ?? 'low'} {...companion({ activeDays: activeDates(data.logs).size, doneToday: 0, rested: false, wilted })} size={84} />}
            </div>}
            <p className="clock">{minutes}:00</p>
            <Button kind="text" onPress={onTarget}>{target ? t.for(target.title) : t.choose}</Button>
            <div className="actions focus-ways">
            <Button pressed={box} icon={<FaceDownIcon />} onPress={() => {
              setPrefs({ box: !box });
              if (!box) void askFacing().then((yes) => setPlain(!yes)); // iPhone pregunta aquí, en respuesta al toque
            }}>{t.box}</Button>
            {CLOUD && !data.strict && <Button icon={<GroupIcon />} onPress={() => onPage('group')}>{seat ? es.group.back : es.group.open}</Button>}
            </div>
          </section>
          <section className="session-setup">
            <Segments label={t.minutes} options={TIMES} value={String(minutes)} onChange={(m) => setPrefs({ minutes: Number(m) })} />
            <SoundPicker value={sound} onChange={(next) => setPrefs({ sound: next })} />
            <p className="note">{sound === 'silence' ? t.noBell : t.bell}</p>
            <Button kind="primary" wide onPress={() => session.begin({
              kind: 'timer', title: target?.title ?? null, strict,
              steps: [{ title: target?.title ?? '', seconds: minutes * 60, item_id: target?.id ?? null }],
            }, box)}>{t.start}</Button>
            {box ? (
              <>
                <p className="note" role="status">{plain ? t.boxPlain : t.boxNote}</p>
                <div className="quit-choice">
                  <p aria-hidden="true">{t.boxWait}</p>
                  <Segments label={t.boxWait} options={QUITS} value={String(wait)} onChange={(m) => setPrefs({ wait: Number(m) })} />
                </div>
              </>
            ) : (
              <ul className="group" data-settings>
                <Row title={t.strict} note={data.strict ? estricto.focus.outNote : t.strictNote} check={{ checked: strict, onChange: (on) => setPrefs({ strict: on }) }} />
              </ul>
            )}
          </section>
        </>
      )}
      {!data.strict && (active.has('breathe') || active.has('routines') || active.has('greenhouse')) && (
        <section>
          <ul className="group">
            {active.has('breathe') && <Row title={es.breathe.title} value={`${BREATHS.slice(0, -1).join(', ')} o ${BREATHS.at(-1)} min`} onOpen={() => onPage('breathe')} />}
            {active.has('routines') && <Row title={es.routines.title} {...(routines.length ? { value: String(routines.length) } : {})} onOpen={() => onPage('routines')} />}
            {active.has('greenhouse') && (
              <Row title={es.greenhouse.title} onOpen={() => onPage('greenhouse')}
                {...(recent.length ? { value: <span className="recent">{recent.map((s) => <Plant key={s.id} size={plantSize(s.done_seconds)} bloom={bloomOf(s.id)} dry={s.dried} width={26} />)}</span> } : {})} />
            )}
          </ul>
        </section>
      )}
    </main>
  );
}

/** Contenido de la hoja: para qué es la sesión. */
export function TargetPicker({ items, onChoose }: { items: Item[]; onChoose: (item: Item | null) => void }) {
  return (
    <div className="form">
      <p className="note">{items.length ? t.targetNote : t.noTargets}</p>
      <ul className="group">
        {items.map((item) => <Row key={item.id} title={item.title} onOpen={() => onChoose(item)} />)}
        <Row title={t.noTarget} onOpen={() => onChoose(null)} />
      </ul>
    </div>
  );
}
