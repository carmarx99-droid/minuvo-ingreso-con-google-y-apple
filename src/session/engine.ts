import { v4 } from 'uuid';
import { alerts } from '../data/alerts.ts';
import { phoneStore } from '../data/phone.ts';
import { clock, repo } from '../data/store.ts';
import {
  carryOn, comeBack, extend, finish, giveUp, isArmed, isPaused, leave, lift, nextStep, partWell, pause, putDown, readRun, remaining, reopen, resume, sessionOf, settle, startRun, startTogether,
  type Run, type RunInput, type Sound,
} from '../domain/index.ts';
import { renewAlarm, restAlarm, setAlarm, unlockAlarm } from './alarm.ts';
import { renewAwake, stayAwake } from './awake.ts';
import { askFacing, nudge, startFacing, stopFacing } from './facedown.ts';
import { focusPrefs, setPrefs } from './prefs.ts';
import { onBeat, play, ring, silence, wake } from './sound.ts';
import { closeWilt, undoWilt } from './wilt.ts';

/** La sesión que corre en este teléfono. Vive en el almacenamiento inmediato: sobrevive a cerrar la app en cualquier momento. */
const store = phoneStore<Run | null>('run', readRun);
export const useRun = store.use;
export const isActive = (run: Run | null): run is Run => run !== null && run.over_at === null;

export const currentRun = store.get;
/** Quien necesita enterarse de cada cambio: la sala, en «Enfoque en grupo». */
let told: (run: Run | null, old: Run | null) => void = () => undefined;
export const onRun = (f: typeof told) => { told = f; };

const now = () => Date.parse(clock.now());
let timer: ReturnType<typeof setTimeout> | undefined;
let rung = ''; // el paso que ya avisó que se cumplió
let failed: () => void = () => undefined;

const save = (run: Run) => {
  const session = sessionOf(run);
  if (session) repo.saveSession(session).catch(() => failed());
};

/** Un solo lugar por donde cambia: guarda, y acomoda sonido, pantalla y aviso a lo que quedó. */
function put(next: Run | null) {
  const old = store.get();
  if (next === old) return;
  store.set(next);
  // Mientras espera a que lo volteen ya suena y no se apaga: después no habrá un toque que lo permita.
  const running = isActive(next) && (!isPaused(next) || isArmed(next));
  const was = isActive(old) && (!isPaused(old) || isArmed(old));
  const lifted = isActive(next) && next.box === 'up';
  stayAwake(running || lifted); // si la pantalla se apagara sola, la espera para terminar no correría
  if (running && !was) play(focusPrefs.get().sound);
  if (!running && was) silence();
  if (lifted && old?.box !== 'up') nudge();
  if (lifted) setAlarm(next.quit_at === null ? 'loud' : 'soft'); // ya respondió: baja, pero sigue ahí
  else setAlarm('off');
  if (old?.box && !(isActive(next) && next.box)) {
    stopFacing();
    restAlarm();
  }
  if (next?.over_at != null && old?.over_at == null) {
    save(next);
    closeWilt(next);
  }
  schedule();
  told(next, old);
}

function schedule() {
  clearTimeout(timer);
  const run = store.get();
  const left = isActive(run) && !isPaused(run) ? Math.max(0, remaining(run, now())) : null;
  if (left !== null) timer = setTimeout(tick, left + 20);
  // Un segundo después de la campana. Si termina con la app cerrada, el aviso ya puesto es lo único que suena.
  if (left || !document.hidden) alerts.ends(left ? Date.now() + left + 1000 : null);
}
/** Se cumplió el tiempo, o puede que se haya cumplido. */
function tick() {
  const run = store.get();
  if (!isActive(run) || isPaused(run)) return;
  const at = now();
  if (remaining(run, at) > 0) return schedule();
  clearTimeout(timer);
  const step = `${run.id}:${run.index}:${run.length}`;
  const loud = rung !== step && focusPrefs.get().sound !== 'silence';
  rung = step;
  put(settle(run, at));
  if (loud) ring();
}

const change = (f: (run: Run, at: number) => Run) => () => {
  const run = store.get();
  if (run) put(f(run, now()));
};
/** Volver con un toque deja lista la alarma para la próxima vez, también si la app se había cerrado. */
const again = () => { if (store.get()?.box) unlockAlarm(); change(carryOn)(); };
/** Escucha cómo está el teléfono. Sin sensor o sin permiso, la sesión sigue como modo estricto. */
const watch = () => startFacing((way) => (way === 'down' ? change(putDown) : change(lift))(), () => {
  const run = store.get();
  if (run && isArmed(run)) put(carryOn(run, now())); // en una sala sigue esperando: empieza con los demás
});

/** Todas responden a un toque: por eso pueden iniciar el sonido. */
export const session = {
  /** No reemplaza una sesión que está corriendo. */
  begin: (input: Omit<RunInput, 'id' | 'local_date' | 'box' | 'wait' | 'room'>, box = false, room: string | null = null) => {
    if (isActive(store.get())) return;
    if (box) unlockAlarm(); // antes que nada: tiene que ser parte del toque
    put(startRun({ ...input, id: v4(), local_date: clock.today(), box: box ? 'armed' : null, wait: focusPrefs.get().wait, room }, now()));
    if (!box) return;
    // El permiso de iPhone vale hasta cerrar la app: se vuelve a pedir en cada toque de «Empezar».
    void askFacing().then((yes) => { if (yes) watch(); else change(carryOn)(); });
  },
  /** Empezó la sala. `at`: a qué hora de este teléfono. */
  together: (at: number) => change((run) => startTogether(run, at))(),
  /** «Volver al enfoque». */
  carryOn: again,
  /** Tocó la pantalla oscurecida: ya no está boca abajo, aunque el sensor no lo haya dicho. */
  lift: change(lift),
  pause: change(pause),
  resume: change(resume),
  extend: change(extend),
  next: change(nextStep),
  /** Con «Boca abajo» abre la salida; en los demás modos termina. */
  stop: change(finish),
  /** Ya esperó, o se desbloqueó con calma. */
  part: change((run, at) => partWell(run, at)),
  unlock: change((run, at) => partWell(run, at, true)),
  giveUp: change(giveUp),
  reopen: () => {
    const run = store.get();
    if (run?.over_at == null) return;
    repo.dropSession(run.id).catch(() => failed());
    undoWilt(run);
    if (run.box) unlockAlarm();
    put(reopen(run, now()));
    if (run.box) void askFacing().then((yes) => { if (yes) watch(); });
  },
  close: () => put(null),
  setSound: (sound: Sound) => {
    setPrefs({ sound });
    const run = store.get();
    if (isActive(run) && !isPaused(run)) play(sound);
  },
};

/** Qué hacer si no se pudo guardar una sesión. */
export const onSaveFailed = (f: () => void) => { failed = f; };

/** Se llama una vez al arrancar. */
export function startSessions() {
  onBeat(() => { const run = store.get(); if (isActive(run) && remaining(run, now()) === 0) tick(); });
  const away = () => { const run = store.get(); if (run) put(leave(run, now())); };
  const back = () => {
    const run = store.get();
    if (run) put(settle(comeBack(run, now()), now()));
    schedule();
    if (isActive(store.get())) { wake(); renewAwake(); renewAlarm(); }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else back(); });
  addEventListener('pagehide', away);
  addEventListener('pageshow', (e) => { if (e.persisted) back(); });

  // Lo que quedó corriendo la última vez.
  const run = store.get();
  if (!run) return;
  if (run.over_at !== null) save(run); // por si se cerró justo antes de guardarla
  // Se cumplió con la app cerrada, o la abrió antes de tiempo. Lo que estuvo cerrada no cuenta como espera.
  const later = settle(comeBack(run, now()), now());
  put(isActive(later) && later.box ? leave(lift({ ...later, quit_at: null }, now()), now()) : later);
  const left = store.get();
  if (left?.over_at != null && left.local_date !== clock.today()) return put(null);
  if (isActive(left) && isArmed(left)) return put(null); // no llegó a empezar
  if (isActive(left) && left.box) void askFacing().then((yes) => { if (yes) watch(); }); // sin un toque, iPhone puede negarse: queda estricto
  if (isActive(left) && !isPaused(left)) {
    stayAwake(true);
    play(focusPrefs.get().sound); // sin un toque el teléfono puede negarse; la pantalla lo ofrece
    schedule();
  }
}
