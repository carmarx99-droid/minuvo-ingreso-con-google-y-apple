import { useSyncExternalStore } from 'react';
import { rooms, seat, type Seat } from '../data/room.ts';
import { clock } from '../data/store.ts';
import { inLobby, isOver, newsOf, seatOf, type News, type Room, type SeatState } from '../domain/index.ts';
import { setAlarm } from './alarm.ts';
import { currentRun, isActive, onRun, session } from './engine.ts';
import { nudge } from './facedown.ts';

/** Lo que este teléfono sabe de su sala. Se pregunta cada dos segundos; no se guarda. */
export interface Live {
  room: Room | null;
  /** Lo que hay que sumarle al reloj de este teléfono para tener el de la sala. */
  offset: number;
  /** No contesta: el enfoque sigue igual, solo no se ve a los demás. */
  lost: boolean;
  /** Lo último que pasó con alguien más. */
  news: News | null;
  /** La sala ya no existe. */
  gone: boolean;
  /** El gesto que hacen todas las plantas a la vez; null: ninguno. */
  move: number | null;
}
const NONE: Live = { room: null, offset: 0, lost: false, news: null, gone: false, move: null };
let live = NONE;
const listeners = new Set<() => void>();
function set(change: Partial<Live>) {
  live = { ...live, ...change };
  for (const f of listeners) f();
}
export const useLive = (): Live => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => live);
export const useSeat = seat.use;

const EVERY = 2000, SLOWEST = 15_000;
/** Lo más que se le descuenta a quien se enteró tarde de que empezó. */
const LATE = 5000;
/** Cuánto suena, bajito, cuando alguien más levanta el teléfono. */
const MURMUR = 4000;
/** Lo que dura un gesto. */
export const GESTURE = 1300;
const now = () => Date.parse(clock.now());

let timer: ReturnType<typeof setTimeout> | undefined;
let quiet: ReturnType<typeof setTimeout> | undefined;
let busy = false, again = false, fails = 0;
let sent: SeatState | null = null;
let move: number | null = null, start = false;
let resting: ReturnType<typeof setTimeout> | undefined;
function gesture(kind: number) {
  set({ move: kind });
  clearTimeout(resting);
  resting = setTimeout(() => set({ move: null }), GESTURE);
}

function murmur() {
  const mine = currentRun();
  if (!isActive(mine) || !mine.box || mine.box === 'up' || mine.box === 'armed') return; // ya suena la suya
  setAlarm('soft');
  nudge(); // boca abajo nadie mira la pantalla: donde se puede, también vibra
  clearTimeout(quiet);
  quiet = setTimeout(() => { if (currentRun()?.box !== 'up') setAlarm('off'); }, MURMUR);
}
function drop(gone: boolean) {
  clearTimeout(timer);
  seat.set(null);
  sent = move = null;
  start = again = false;
  set({ ...NONE, gone });
}
/** La sala empezó: este teléfono también, si ya estaba listo. */
function begin(room: Room, offset: number) {
  const run = currentRun();
  if (room.started_at === null || !run || !inLobby(run) || run.room !== room.code) return;
  session.together(Math.max(room.started_at - offset, run.started_at, now() - LATE));
}

async function beat() {
  const at = seat.get();
  if (!at) return;
  if (busy) { again = true; return; }
  busy = true;
  again = false;
  clearTimeout(timer);
  const state = seatOf(currentRun(), at.code);
  const more = { move, start };
  move = null;
  const from = now();
  try {
    const room = await rooms.sync(at, state, more);
    if (seat.get()?.key !== at.key) return; // salió mientras tanto
    fails = 0;
    sent = state;
    if (more.start) start = false;
    if (!room) {
      const run = currentRun();
      if (run && inLobby(run)) session.close();
      return drop(true);
    }
    const news = newsOf(live.room, room);
    // El gesto propio ya se vio al tocar.
    const others = live.room ? room.touches - live.room.touches - (more.move === null ? 0 : 1) : 0;
    const offset = room.now - (from + now()) / 2;
    // El reloj de las animaciones no se corrige por milésimas: daría saltos.
    set({ room, lost: false, ...(live.room && Math.abs(offset - live.offset) < 400 ? {} : { offset }), ...(news ? { news } : {}) });
    if (others > 0) gesture(room.move);
    begin(room, live.offset);
    if (news && news.kind !== 'back') murmur();
  } catch {
    if (more.move !== null) move ??= more.move;
    if (++fails > 1) set({ lost: true });
  } finally {
    busy = false;
    if (seat.get()) {
      const wait = Math.min(SLOWEST, EVERY * 2 ** fails) * (live.room && isOver(live.room) ? 4 : 1);
      timer = setTimeout(() => void beat(), again ? 0 : wait);
    }
  }
}

export const group = {
  open: async (minutes: number, name: string) => { enter(await rooms.open(minutes, name)); },
  join: async (code: string, name: string) => { enter(await rooms.join(code, name)); },
  /** Tocó su planta: el gesto les llega a todos. */
  touch: (kind: number) => { gesture(kind); move = kind; void beat(); },
  /** «Empezar ya», de quien la creó. */
  start: () => { start = true; void beat(); },
  /** Salir de la sala antes de empezar. */
  leave: () => {
    const at = seat.get();
    const run = currentRun();
    if (run && inLobby(run)) session.close();
    drop(false);
    if (at) rooms.leave(at).catch(() => undefined); // si no llega, su lugar caduca solo
  },
  seen: () => { if (live.gone) set({ gone: false }); },
};
function enter(room: Room) {
  sent = 'here';
  fails = 0;
  set({ ...NONE, room, offset: room.now - now() });
  timer = setTimeout(() => void beat(), EVERY);
}

/** Se llama una vez al arrancar. */
export function startRooms() {
  const tell = (at: Seat, state: SeatState) => { rooms.sync(at, state, { keepalive: true }).then(() => { sent = state; }, () => undefined); };
  onRun((run, old) => {
    const at = seat.get();
    if (!at) return;
    // Cerró la sesión terminada: la sala queda atrás, con su último estado.
    if (!run && old?.room === at.code && old.over_at !== null) {
      const last = seatOf(old, at.code);
      drop(false);
      if (last !== sent) tell(at, last);
      return;
    }
    const state = seatOf(run, at.code);
    if (state === sent) return;
    if (document.hidden) tell(at, state); // al salir de la app no hay tiempo para esperar turno
    else void beat();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void beat(); });
  void beat();
}
