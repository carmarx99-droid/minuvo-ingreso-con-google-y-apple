import { readChannel, type Channel } from '../domain/index.ts';
import { phoneStore } from './phone.ts';

/** La red desde la que abrió la app la primera vez. Queda en el teléfono y solo sale si la persona va a pagar. */
export const channel = phoneStore<Channel | null>('channel', readChannel);
