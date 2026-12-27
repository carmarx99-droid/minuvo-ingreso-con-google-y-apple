import { readRoom, roomCode, type Room, type SeatState } from '../domain/index.ts';
import { account } from './account.ts';
import { phoneStore } from './phone.ts';
import { CLOUD } from './session.ts';

/** El lugar de este teléfono en una sala. La llave es lo único que permite cambiarlo. */
export interface Seat { code: string; key: string }
export const seat = phoneStore<Seat | null>('room', (raw) => {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Seat>;
  return typeof r.code === 'string' && typeof r.key === 'string' ? { code: r.code, key: r.key } : null;
});
/** El último apodo, para no escribirlo cada vez. */
export const nick = phoneStore<string>('nick', (raw) => (typeof raw === 'string' ? raw : ''));

export type RoomProblem = 'offline' | 'busy' | 'missing' | 'full' | 'started' | 'plus' | 'account';
export class RoomError extends Error {
  constructor(readonly problem: RoomProblem) { super(problem); }
}

/** Sin sesión: solo viajan el código, el apodo y cómo va el enfoque. `keepalive`: llega aunque se cierre la app. */
async function call(name: string, body: object, keepalive = false): Promise<unknown> {
  if (!CLOUD) throw new RoomError('offline');
  try {
    const reply = await fetch(`${CLOUD.url}/rest/v1/rpc/${name}`, {
      method: 'POST', keepalive, body: JSON.stringify(body), headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
    });
    if (!reply.ok) throw new RoomError('offline');
    return reply.status === 204 ? null : await reply.json();
  } catch {
    throw new RoomError('offline');
  }
}
async function enter(answer: Promise<unknown>): Promise<Room> {
  const r = (await answer) as { key?: unknown; room?: unknown; error?: unknown } | null;
  const problem = (['busy', 'missing', 'full', 'started', 'plus'] as const).find((p) => p === r?.error);
  if (problem) throw new RoomError(problem);
  const room = readRoom(r?.room);
  if (!room || typeof r?.key !== 'string') throw new RoomError('offline');
  seat.set({ code: room.code, key: r.key });
  return room;
}

export const rooms = {
  /** Solo con Plus y con la sesión abierta. */
  open: (minutes: number, name: string) => enter(account.openRoom(minutes, name).catch((e: unknown) => {
    throw new RoomError((e as { problem?: unknown }).problem === 'session' ? 'account' : 'offline');
  })),
  /** Con el código basta: sin cuenta ni Plus. */
  join: (code: string, name: string) => enter(call('room_join', { code_: roomCode(code), name_: name })),
  /** null: la sala ya no existe. */
  sync: async (at: Seat, state: SeatState, more: { move?: number | null; start?: boolean; keepalive?: boolean } = {}): Promise<Room | null> =>
    readRoom(await call('room_sync', { code_: at.code, key_: at.key, state_: state, move_: more.move ?? null, start_: more.start ?? false }, more.keepalive)),
  leave: (at: Seat) => call('room_leave', { code_: at.code, key_: at.key }, true),
};
