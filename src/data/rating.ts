import { v4 } from 'uuid';
import { NO_RATING, readRating, type LocalDate, type Rating } from '../domain/index.ts';
import { phoneStore } from './phone.ts';
import { CLOUD } from './session.ts';

const saved = phoneStore<Rating>('rating', readRating);
/** Sin sesión a propósito: aunque haya cuenta, la calificación no dice de quién es. */
async function ask(name: string, body: object): Promise<void> {
  if (!CLOUD) throw new Error('Sin nube');
  const reply = await fetch(`${CLOUD.url}/rest/v1/rpc/${name}`, {
    method: 'POST', body: JSON.stringify(body), headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15_000),
  });
  if (!reply.ok) throw new Error(`${name}: ${reply.status}`);
}
export const rating = {
  /** Sin nube no hay a dónde enviarla: no se ofrece. */
  on: CLOUD !== null,
  use: saved.use,
  /** «Ahora no». */
  later: (today: LocalDate) => { const old = saved.get(); saved.set({ ...old, no: { times: old.no.times + 1, on: today } }); },
  send: async ({ stars, review, show }: { stars: number; review: string; show: boolean }): Promise<void> => {
    const old = saved.get(), id = old.id ?? v4(), text = review.trim();
    const next = { stars, review: text, show: show && text !== '' };
    await ask('send_rating', { id_: id, stars_: next.stars, review_: next.review, show_: next.show, version_: __BUILD__.split(',')[0] });
    saved.set({ ...old, id, ...next });
  },
  drop: async (): Promise<void> => {
    const { id } = saved.get();
    if (id) await ask('drop_rating', { id_: id });
    saved.set(NO_RATING);
  },
};
