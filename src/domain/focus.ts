import type { DoneLevel, FocusSession, LocalDate, UUID } from './model.ts';

/** Duraciones del temporizador y de Respira, en minutos. */
export const MINUTES = [2, 10, 15, 25, 50, 90] as const;
export const BREATHS = [1, 3, 5] as const;
export const SOUNDS = ['silence', 'rain', 'waves', 'river'] as const;
export type Sound = (typeof SOUNDS)[number];

const SECOND = 1000;
/** Modo estricto: salir hasta este tiempo no seca la planta. Cubre un vistazo o un bloqueo sin querer. */
export const GRACE = 15 * SECOND;
/** Una sesión más corta no se guarda. */
export const SHORTEST = 60 * SECOND;
/** Una pausa o un paso olvidado por más tiempo se da por terminado. */
export const FORGOTTEN = 3 * 60 * 60 * SECOND;
/** «Boca abajo»: minutos que hay que esperar para terminar antes sin que nada se marchite. */
export const WAITS = [5, 10] as const;
/** Desbloqueo consciente: cuánto se respira antes de escribir la frase. */
export const CALM = 60 * SECOND;

export interface RunStep {
  title: string;
  seconds: number;
  /** Lo que se marca al decir «Hecho». */
  item_id: UUID | null;
}
/**
 * Lo que está corriendo en este teléfono. Guarda horas, no segundos que faltan:
 * cerrar la app o bloquear el teléfono no desajusta nada. Las horas son milisegundos.
 */
export interface Run {
  /** Será el de la sesión guardada: terminarla dos veces no la duplica. */
  id: UUID;
  kind: FocusSession['kind'];
  title: string | null;
  level: DoneLevel;
  local_date: LocalDate;
  steps: RunStep[];
  index: number;
  started_at: number;
  /** Cuándo se cumple el tiempo del paso. */
  ends_at: number;
  /** Cuánto dura el paso, con lo que se le haya agregado. */
  length: number;
  /** Lo contado en pasos anteriores. */
  before: number;
  paused_at: number | null;
  strict: boolean;
  /** Salió de la app en modo estricto y no ha vuelto. */
  left_at: number | null;
  dried: boolean;
  /** Terminó: ya se guardó y falta que la persona la cierre. */
  over_at: number | null;
  /**
   * Modo «Boca abajo». null: apagado. armed: espera a que lo volteen, sin contar todavía.
   * down: boca abajo. up: lo levantó o salió antes de terminar, y el tiempo se detiene. held: eligió seguir y aún no lo voltea.
   */
  box: 'armed' | 'down' | 'up' | 'held' | null;
  /** La espera para terminar antes, decidida al empezar: cambiarla después no la acorta. */
  wait: number;
  /** Lo que ya esperó. Solo suma con la app a la vista. */
  waited: number;
  /** Desde cuándo está esperando; null si no pidió terminar. */
  quit_at: number | null;
  /** Se rindió: salió sin esperar ni desbloquear. */
  gave_up: boolean;
  /** Código de la sala, en «Enfoque en grupo». Espera a que empiece la sala, no solo a que lo volteen. */
  room: string | null;
  /** En la espera de la sala: ya está boca abajo. */
  flat: boolean;
}
export type RunInput = Pick<Run, 'id' | 'kind' | 'title' | 'local_date' | 'steps'> & Partial<Pick<Run, 'level' | 'strict'>> & {
  /** `armed` espera al sensor; `held` empieza ya, como el modo estricto. */
  box?: 'armed' | 'held' | null;
  /** Minutos de espera para terminar antes. */
  wait?: number;
  room?: string | null;
};

export function startRun({ level = 'full', strict = false, box = null, wait = WAITS[0], room = null, ...input }: RunInput, now: number): Run {
  const length = (input.steps[0]?.seconds ?? 0) * SECOND;
  const timer = input.kind === 'timer';
  return {
    ...input, level, strict: (strict || box !== null) && timer, index: 0, started_at: now, ends_at: now + length, length,
    before: 0, paused_at: timer && box === 'armed' ? now : null, left_at: null, dried: false, over_at: null, box: timer ? box : null,
    wait: wait * 60 * SECOND, waited: 0, quit_at: null, gave_up: false, room, flat: false,
  };
}

/** Esperando a que lo pongan boca abajo: no cuenta, y no es una pausa. */
export const isArmed = (run: Run): boolean => run.box === 'armed' && run.over_at === null;
const inBox = (run: Run): boolean => run.box !== null && run.over_at === null;
/** Volver nunca cuesta: ni seca la planta ni guarda lo que se alcanzó a esperar. */
const goOn = (run: Run, now: number, box: 'down' | 'held'): Run => ({ ...resume(run, now), ...(isArmed(run) ? { started_at: now } : {}), box, waited: 0, quit_at: null });
/** Espera a su sala: ahí voltear el teléfono solo avisa que está listo. */
export const inLobby = (run: Run): boolean => isArmed(run) && run.room !== null;
const lay = (run: Run, flat: boolean): Run => (run.flat === flat ? run : { ...run, flat });
/** Empezó la sala: todos cuentan desde la misma hora. */
export const startTogether = (run: Run, at: number): Run => (inLobby(run) ? goOn(run, at, run.flat ? 'down' : 'held') : run);
/** Quedó boca abajo: empieza a contar, o sigue. */
export const putDown = (run: Run, now: number): Run => (inLobby(run) ? lay(run, true) : !inBox(run) || run.box === 'down' ? run : goOn(run, now, 'down'));
/** Lo levantó antes de terminar: el tiempo se detiene hasta que vuelva. */
export const lift = (run: Run, now: number): Run =>
  inLobby(run) ? lay(run, false) : inBox(run) && run.box === 'down' && remaining(run, now) > 0 ? { ...run, paused_at: now, box: 'up' } : run;
/** «Volver al enfoque», o empezar sin voltearlo. */
export const carryOn = (run: Run, now: number): Run => (inBox(run) && !inLobby(run) ? goOn(run, now, 'held') : run);

/* Terminar antes, con «Boca abajo»: esperar, desbloquear con calma, o salir ya y que se marchite. */
/** «Terminar»: abre la salida y empieza la espera. En los demás modos termina de una vez. */
export function finish(run: Run, now: number): Run {
  if (!inBox(run) || isArmed(run) || remaining(run, now) === 0) return stop(run, now);
  return run.quit_at !== null ? run : { ...run, paused_at: run.paused_at ?? now, box: 'up', quit_at: now };
}
/** Lo que falta para poder terminar sin consecuencias. */
export const waitLeft = (run: Run, now: number): number =>
  Math.max(0, run.wait - run.waited - (run.quit_at === null ? 0 : Math.max(0, now - run.quit_at)));
/** Terminó con calma. `unlocked`: respiró y escribió la frase. */
export const partWell = (run: Run, now: number, unlocked = false): Run =>
  run.box === 'up' && (unlocked || (run.quit_at !== null && waitLeft(run, now) === 0)) ? stop(run, now) : run;
/** Salió ya: se seca la planta de esta sesión y la mascota se marchita por hoy. */
export const giveUp = (run: Run, now: number): Run => (run.box === 'up' && run.over_at === null ? { ...stop(run, now), dried: true, gave_up: true } : run);
const words = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** La frase del desbloqueo: valen mayúsculas, tildes y puntos de más o de menos. */
export const sameWords = (a: string, b: string): boolean => words(a) === words(b);
/** Deja de contar la espera, y guarda lo que ya esperó. */
const holdWait = (run: Run, now: number): Run =>
  run.quit_at === null ? run : { ...run, waited: Math.min(run.wait, run.waited + Math.max(0, now - run.quit_at)), quit_at: null };

/** Lo que falta del paso. Nunca más de lo que dura, aunque alguien cambie la hora del teléfono. */
export const remaining = (run: Run, now: number): number =>
  Math.min(run.length, Math.max(0, run.ends_at - (run.over_at ?? run.paused_at ?? now)));
/** Tiempo de enfoque real: sin pausas y sin pasar de lo que duraba cada paso. */
export const elapsed = (run: Run, now: number): number => run.before + run.length - remaining(run, now);
const planned = (run: Run): number => run.before + run.length + run.steps.slice(run.index + 1).reduce((n, s) => n + s.seconds * SECOND, 0);
/** De 0 a 1, para dibujar cómo crece. */
export const growth = (run: Run, now: number): number => (planned(run) > 0 ? elapsed(run, now) / planned(run) : 0);

export const isPaused = (run: Run): boolean => run.paused_at !== null;
/** En modo estricto no hay pausa: sería una forma de salir sin que cuente. */
export const canPause = (run: Run): boolean => !run.strict && run.over_at === null;
export const pause = (run: Run, now: number): Run => (canPause(run) && !isPaused(run) && remaining(run, now) > 0 ? { ...run, paused_at: now } : run);
export const resume = (run: Run, now: number): Run =>
  run.paused_at === null ? run : { ...run, ends_at: run.ends_at + (now - run.paused_at), paused_at: null };

/** Un minuto más para el paso actual, aunque ya se le haya acabado el tiempo. */
export function extend(run: Run, now: number): Run {
  const more = 60 * SECOND;
  return { ...run, length: run.length + more, ends_at: (run.paused_at ?? now) + remaining(run, now) + more };
}

/** Pasa al paso siguiente; después del último, termina. */
export function nextStep(run: Run, now: number): Run {
  const step = run.steps[run.index + 1];
  if (!step) return { ...run, paused_at: null, ends_at: now + remaining(run, now), over_at: now };
  const length = step.seconds * SECOND;
  return { ...run, index: run.index + 1, before: elapsed(run, now), length, ends_at: now + length, paused_at: null };
}

/** La persona la termina antes. Se puede deshacer con `reopen`. */
export const stop = (run: Run, now: number): Run =>
  run.over_at === null ? { ...run, ends_at: now + remaining(run, now), paused_at: null, left_at: null, over_at: now } : run;
/** Falso si se cumplió el tiempo: no queda nada por seguir. */
export const canReopen = (run: Run): boolean => run.over_at !== null && remaining(run, run.over_at) > 0;
export const reopen = (run: Run, now: number): Run =>
  run.over_at === null || !canReopen(run) ? run : { ...run, ends_at: run.ends_at + (now - run.over_at), over_at: null, box: run.box && 'held',
    ...(run.gave_up ? { dried: false, gave_up: false } : {}), waited: 0, quit_at: null };

/**
 * Salió de la app. Con «Boca abajo» el tiempo se detiene y se le pregunta al volver; la espera para terminar tampoco corre afuera.
 * Boca abajo no se puede ir a otra app: si la pantalla se apaga, la apagó el teléfono y no cuenta como salir.
 */
export function leave(run: Run, now: number): Run {
  if (run.box === 'up') return holdWait(run, now);
  if (run.box === 'held' && run.over_at === null) return remaining(run, now) > 0 ? { ...run, paused_at: now, box: 'up' } : run;
  return run.strict && run.box === null && run.over_at === null && run.left_at === null && run.paused_at === null ? { ...run, left_at: now } : run;
}
/** Solo cuenta el tiempo fuera antes de que terminara la sesión. */
export function comeBack(run: Run, now: number): Run {
  if (run.left_at === null) return run;
  const away = Math.min(now, run.ends_at) - run.left_at;
  return { ...run, left_at: null, dried: run.dried || away > GRACE };
}
/**
 * Se llama a cada rato y al volver a la app. Cierra lo que ya terminó con la hora real en que terminó.
 * Una rutina espera a la persona: su paso no avanza solo ni marca nada por ella.
 */
export function settle(run: Run, now: number): Run {
  if (run.over_at !== null) return run;
  // Quien lo levantó y no volvió también se rindió.
  if (run.paused_at !== null) return now - run.paused_at <= FORGOTTEN || run.quit_at !== null ? run : run.box === 'up' ? giveUp(run, run.paused_at) : stop(run, run.paused_at);
  if (now < run.ends_at) return run;
  if (run.kind === 'routine') return now - run.ends_at > FORGOTTEN ? { ...run, over_at: run.ends_at } : run;
  return { ...comeBack(run, now), over_at: run.ends_at }; // puede cumplirse mientras está afuera
}

/** Lo que queda guardado; null si fue muy corta. Requiere que haya terminado. */
export function sessionOf(run: Run): Pick<FocusSession,
  'id' | 'kind' | 'title' | 'item_id' | 'local_date' | 'started_at' | 'ended_at' | 'planned_seconds' | 'done_seconds' | 'strict' | 'dried'> | null {
  if (run.over_at === null) return null;
  const done = elapsed(run, run.over_at);
  if (done < SHORTEST) return null;
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    id: run.id, kind: run.kind, title: run.title, item_id: run.kind === 'timer' ? (run.steps[0]?.item_id ?? null) : null,
    local_date: run.local_date, started_at: iso(run.started_at), ended_at: iso(run.over_at),
    planned_seconds: Math.round(planned(run) / SECOND), done_seconds: Math.floor(done / SECOND), strict: run.strict, dried: run.dried,
  };
}

/** Tolera lo que haya quedado guardado por otra versión: si algo no cuadra, no hay sesión. */
export function readRun(raw: unknown): Run | null {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Run>;
  const times = [r.started_at, r.ends_at, r.length, r.before];
  const steps: unknown = r.steps;
  const ok = typeof r.id === 'string' && (r.kind === 'timer' || r.kind === 'breathe' || r.kind === 'routine') && typeof r.local_date === 'string'
    && times.every((t) => Number.isFinite(t)) && Array.isArray(steps) && Number.isInteger(r.index) && steps[r.index!] !== undefined;
  if (!ok) return null;
  const run = r as Run;
  const box = (['armed', 'down', 'up', 'held'] as const).find((b) => b === r.box) ?? null;
  const wait = WAITS.map((m) => m * 60 * SECOND).find((ms) => ms === r.wait) ?? WAITS[0] * 60 * SECOND;
  // Antes, al levantarlo el tiempo seguía: una sesión de esas continúa como si hubiera vuelto.
  return { ...run, box: box === 'up' && run.paused_at === null ? 'held' : box, wait, waited: Number.isFinite(r.waited) ? r.waited! : 0,
    quit_at: Number.isFinite(r.quit_at) ? r.quit_at! : null, gave_up: r.gave_up === true,
    room: typeof r.room === 'string' ? r.room : null, flat: r.flat === true };
}

/* ---------- Respira ---------- */
/** Seis respiraciones por minuto: soltar el aire dura más que tomarlo. */
export const BREATH = { in: 4, out: 6 } as const;
export function breathAt(ms: number): { phase: 'in' | 'out'; left: number } {
  const at = (ms / SECOND) % (BREATH.in + BREATH.out);
  return at < BREATH.in ? { phase: 'in', left: Math.ceil(BREATH.in - at) } : { phase: 'out', left: Math.ceil(BREATH.in + BREATH.out - at) };
}

/* ---------- Invernadero ---------- */
/** Minutos desde los que la planta es más grande. */
const SIZES = [0, 10, 15, 25, 50, 90] as const;
export type PlantSize = 0 | 1 | 2 | 3 | 4 | 5;
export const BLOOMS = 5;
export const plantSize = (seconds: number): PlantSize => SIZES.findLastIndex((m) => seconds >= m * 60) as PlantSize;
/** El color de la flor sale del identificador: siempre es el mismo en todos los teléfonos. */
export const bloomOf = (id: UUID): number => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % BLOOMS;

export type Month = string; // "2026-12"
export const monthOf = (day: LocalDate): Month => day.slice(0, 7);
export function addMonths(month: Month, n: number): Month {
  const at = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + n;
  return `${String(Math.floor(at / 12)).padStart(4, '0')}-${String((at % 12) + 1).padStart(2, '0')}`;
}
/** Respira no deja planta: es una pausa, no una sesión de trabajo. */
export const plants = <T extends Pick<FocusSession, 'kind' | 'started_at'>>(sessions: T[]): T[] =>
  sessions.filter((s) => s.kind !== 'breathe').sort((a, b) => (a.started_at < b.started_at ? -1 : 1));
