import { useEffect, useState } from 'react';
import { clock, repo } from '../../data/store.ts';
import type { DayPatch } from '../../data/repo.ts';
import type { DayState, LocalDate, Style } from '../../domain/index.ts';
import { es } from '../../i18n/es.ts';
import { Button } from '../../ui/Button.tsx';
import { MoodFace } from '../../ui/Mood.tsx';
import { Slider } from '../../ui/Slider.tsx';
import { AskSensitive } from '../legal/Agree.tsx';
import { useShell } from '../shared.ts';

const t = es.closing;
/** Dónde espera el punto antes de elegir. */
const MIDDLE = 3;

/**
 * Módulo «Cierre del día», nivel esencial. Ocupa el lugar de la acción, no se suma debajo.
 * Cada respuesta se guarda al tocarla: salir a la mitad no pierde nada.
 */
export function Closing({ night, day, style, onFeel, onDone, onLater }: {
  night: LocalDate; day: DayState | undefined; style: Style;
  /** Brote refleja lo que se va eligiendo. */
  onFeel: (feel: { face?: number; droop?: number }) => void;
  onDone: () => void; onLater: () => void;
}) {
  const { run } = useShell();
  const [good, setGood] = useState(() => t.goodExamples.map((_, i) => day?.good_things[i] ?? ''));
  const [tried, setTried] = useState(false);
  const save = (change: DayPatch) => run(() => repo.setDay(change, night));
  const [mood, setMood] = useState(day?.mood ?? null);
  const [energy, setEnergy] = useState(day?.closing_energy ?? null);
  useEffect(() => {
    onFeel({ ...(mood === null ? {} : { face: mood }), ...(energy === null ? {} : { droop: Math.max(0, (MIDDLE - energy) / 2.4) }) });
    return () => onFeel({});
  }, [mood, energy, onFeel]);

  return (
    <AskSensitive>
      <div className="card">
        <div className="feel-mood">
          {style === 'text' && <MoodFace value={mood ?? MIDDLE} />}
          <Slider label={t.mood} text={mood === null ? t.slide : t.moods[mood - 1]!} value={mood ?? MIDDLE} min={1} max={5} idle={mood === null}
            onChange={(value) => { setMood(value); save({ mood: value }); }} />
        </div>
        {mood === null && tried && <p className="field-error" role="alert">{t.missing}</p>}
        <Slider label={t.energyNow} text={energy === null ? t.slide : t.energies[energy - 1]!} value={energy ?? MIDDLE} min={1} max={5} idle={energy === null}
          onChange={(value) => { setEnergy(value); save({ closing_energy: value }); }} />
        <div className="head-line">
          <h3>{t.good}</h3>
          <span className="note">{t.goodHint}</span>
        </div>
        {good.map((text, i) => (
          <input key={i} type="text" className="field-input" aria-label={t.goodN(i + 1)} placeholder={t.goodExamples[i]} maxLength={140} enterKeyHint="done"
            value={text}
            onChange={(e) => {
              const next = good.map((old, n) => (n === i ? e.target.value : old));
              setGood(next);
              save({ good_things: next.map((x) => x.trim()).filter(Boolean) });
            }} />
        ))}
      </div>
      <Button kind="primary" wide onPress={() => {
        setTried(true);
        if (mood === null) return;
        run(async () => { await repo.setDay({ closed_at: clock.now() }, night); onDone(); });
      }}>
        {t.save}
      </Button>
      <div className="actions"><Button kind="text" onPress={onLater}>{t.later}</Button></div>
    </AskSensitive>
  );
}
