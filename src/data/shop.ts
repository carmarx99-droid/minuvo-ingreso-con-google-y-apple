import { STORE } from '../config/store.ts';
import type { Plan } from '../domain/index.ts';
import { inShop } from '../native/index.ts';
import type { Offer, Period } from '../native/shop.ts';
import { phoneStore } from './phone.ts';
import { savedUser } from './session.ts';
import { db } from './store.ts';

export type { Offer, Period };
/** Ya abrió Plus o compró algo aquí. Antes de eso no se le habla a la tienda de nadie. */
const used = phoneStore<boolean>('shop', (raw) => raw === true);

/** Lo que dice la tienda se guarda aparte de lo que dice la cuenta: una cosa no borra la otra, y sirve sin internet. */
const save = async (plan: Plan | null) => { await (plan ? db.meta.put({ key: 'store_plan', value: plan }) : db.meta.delete('store_plan')); };
const keep = (plan: Plan | null) => { save(plan).catch(() => undefined); };
const open = async () => {
  const yes = (await inShop((shop) => shop.open(savedUser()?.id ?? null, keep))) === true;
  if (yes) used.set(true);
  return yes;
};

/** Las compras de App Store y Google Play. En la web no hace nada. */
export const shop = {
  /** Al arrancar: si ya compró aquí, mira si se renovó. */
  start: () => { if (STORE && used.get()) void open().catch(() => undefined); },
  /** Vacío: la tienda no está disponible. Lanza si no hay internet. */
  offers: async (): Promise<Offer[]> => ((await open()) ? (await inShop((s) => s.offers())) ?? [] : []),
  buy: async (period: Period) => (await inShop((s) => s.buy(period))) ?? 'canceled',
  restore: async (): Promise<boolean> => (await open()) && (await inShop((s) => s.restore())) === true,
  manageUrl: () => inShop((s) => s.manageUrl()),
  /** Falso si aquí nunca se compró: no hay nada que llevar a la cuenta. */
  belong: async (user: string): Promise<boolean> => {
    if (!used.get() || !(await open())) return false;
    await inShop((s) => s.belong(user));
    return true;
  },
  part: async () => {
    if (!used.get()) return;
    await inShop((s) => s.part()).catch(() => undefined);
    keep(null);
  },
};
