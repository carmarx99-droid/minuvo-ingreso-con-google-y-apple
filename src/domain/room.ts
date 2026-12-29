import type { Run } from './focus.ts';

/** Enfoque en grupo: hasta seis teléfonos cuidan una misma planta. */
export const ROOM_MINUTES = [15, 25, 45] as const;
export const ROOM_MAX = 6;
/** Los nombres de la sala: cada quien es una planta. No se escriben, para que nadie dé su nombre ni ponga algo que moleste. La base usa la misma lista. */
export const PLANTS = ['Menta', 'Helecho', 'Lavanda', 'Bambú', 'Girasol', 'Musgo', 'Orquídea', 'Cactus', 'Trébol', 'Romero', 'Jazmín', 'Canela',
  'Tulipán', 'Salvia', 'Hiedra', 'Loto', 'Albahaca', 'Magnolia', 'Tomillo', 'Amapola', 'Cerezo', 'Nogal', 'Azahar', 'Ceiba'] as const;
export const isPlant = (v: unknown): v is (typeof PLANTS)[number] => PLANTS.some((p) => p === v);
export const CODE_LENGTH = 5;
/** Los gestos de la mascota: saltito, guiño, sacudida, estiramiento y saludo. */
export const MOVES = 5;

/**
 * here: en la sala, sin prepararse. ready: listo, sin voltearlo. down: boca abajo. held: enfocado sin voltearlo.
 * up: lo levantó. part: terminó antes, con calma. out: salió ya. done: completó el tiempo.
 */
const STATES = ['here', 'ready', 'down', 'held', 'up', 'part', 'out', 'done'] as const;
export type SeatState = (typeof STATES)[number];
export interface Member {
  seat: number;
  name: string;
  state: SeatState;
  me: boolean;
  /** Segundos sin saber de su teléfono. */
  quiet: number;
}
export interface Room {
  code: string;
  minutes: number;
  /** La creó este teléfono: puede empezar con un toque. */
  host: boolean;
  touches: number;
  move: number;
  /** Milisegundos, con el reloj del servidor. */
  started_at: number | null;
  now: number;
  members: Member[];
}

/** Lo que se escribe o se pega: vale en minúsculas y con espacios. */
export const roomCode = (text: string): string => text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);

/** null si no es una sala: ya no existe, o contestó otra cosa. */
export function readRoom(raw: unknown): Room | null {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof Room, unknown>>;
  if (typeof r.code !== 'string' || !Array.isArray(r.members) || !ROOM_MINUTES.some((m) => m === r.minutes) || typeof r.now !== 'number') return null;
  const members = (r.members as Partial<Record<keyof Member, unknown>>[]).flatMap((m): Member[] => {
    const state = STATES.find((s) => s === m.state);
    return state && typeof m.seat === 'number' && typeof m.name === 'string'
      ? [{ seat: m.seat, name: m.name, state, me: m.me === true, quiet: typeof m.quiet === 'number' ? m.quiet : 0 }] : [];
  });
  const count = (v: unknown) => (typeof v === 'number' ? v : 0);
  return { code: r.code, minutes: r.minutes as number, host: r.host === true, touches: count(r.touches), move: count(r.move) % MOVES,
    started_at: typeof r.started_at === 'number' ? r.started_at : null, now: r.now, members };
}

/** Cómo está este teléfono, según lo que corre en él. */
export function seatOf(run: Run | null, code: string): SeatState {
  if (run?.room !== code) return 'here';
  if (run.over_at !== null) return run.gave_up ? 'out' : run.ends_at > run.over_at ? 'part' : 'done';
  if (run.box === 'armed') return run.flat ? 'down' : 'ready';
  return run.box ?? 'held';
}

/** Pasado este tiempo sin señal, la sala deja de esperar a ese teléfono. */
const LOST = 90;
export const isLost = (m: Member): boolean => !m.me && m.quiet > LOST;
const FINAL: ReadonlySet<SeatState> = new Set(['part', 'out', 'done']);
/** Sigue en el enfoque o lo completó: su planta está unida a las demás. */
export const isIn = (room: Room, m: Member): boolean =>
  !isLost(m) && (m.state === 'down' || m.state === 'done' || (room.started_at !== null && (m.state === 'held' || m.state === 'part')));
/** Alguien salió ya: la planta de la sala se marchita. La mascota de los demás, no. */
export const isWithered = (room: Room): boolean => room.members.some((m) => m.state === 'out');
/** Nadie sigue contando el tiempo. */
export const isOver = (room: Room): boolean => room.started_at !== null && room.members.every((m) => FINAL.has(m.state) || isLost(m) || m.state === 'here');
/** Terminaron juntos: se celebra a la vez. */
export const isParty = (room: Room): boolean => isOver(room) && !isWithered(room) && room.members.filter((m) => m.state === 'done').length >= 2;

export type News = { kind: 'up' | 'out' | 'back'; name: string };
/** Lo que cambió en los demás desde la última vez, y merece decirse. */
export function newsOf(old: Room | null, room: Room): News | null {
  if (old?.code !== room.code || room.started_at === null) return null;
  for (const kind of ['out', 'up'] as const) {
    const m = room.members.find((x) => !x.me && x.state === kind && old.members.find((o) => o.seat === x.seat)?.state !== kind);
    if (m) return { kind, name: m.name };
  }
  const back = room.members.find((x) => !x.me && (x.state === 'down' || x.state === 'held') && ['up', 'out'].includes(old.members.find((o) => o.seat === x.seat)?.state ?? ''));
  return back ? { kind: 'back', name: back.name } : null;
}
/** Quién tiene el teléfono levantado ahora. */
export const liftedOf = (room: Room): Member[] => (room.started_at === null ? [] : room.members.filter((m) => m.state === 'up' && !isLost(m)));
