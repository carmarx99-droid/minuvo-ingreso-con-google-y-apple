import { localDateOf, localTimeOf } from '../domain/index.ts';
import { openDb } from './db.ts';
import { createRepo, type Clock } from './repo.ts';
import { held } from './strict.ts';

/** El único reloj de la app. La zona se lee cada vez: la persona puede viajar. */
export const clock: Clock = {
  now: () => new Date().toISOString(),
  // En el Modo Estricto un día cerrado no se reabre, ni al viajar ni atrasando el reloj.
  today: () => held.today(clock.now(), clock.timeZone) ?? localDateOf(clock.now(), clock.timeZone),
  time: () => localTimeOf(clock.now(), clock.timeZone),
  get timeZone() {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  },
};
export const db = openDb();
export const repo = createRepo(db, clock);
