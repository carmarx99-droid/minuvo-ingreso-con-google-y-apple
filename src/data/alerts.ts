import { STORE } from '../config/store.ts';
import { ANCHORS, readAlerts, type Alerts, type AnchorId } from '../domain/index.ts';
import { tienda } from '../i18n/tienda.ts';
import { hint, inApp } from '../native/index.ts';
import { phoneStore } from './phone.ts';

/** Los avisos de la app de las tiendas. Los pone el propio teléfono: no pasan por ningún servidor, y empiezan apagados. */
const store = phoneStore<Alerts>('alerts', readAlerts);
const t = tienda.alerts;

/** Pide permiso si hace falta. Falso si la persona no lo da o el teléfono no puede. */
const allowed = async () => (await inApp((phone) => phone.mayNotify()).catch(() => false)) === true;

export const alerts = {
  on: STORE,
  use: store.use,
  daily: async (anchor: AnchorId | null): Promise<boolean> => {
    if (anchor && !(await allowed())) return false;
    await inApp((phone) => phone.daily(anchor && ANCHORS[anchor], { title: t.dailyTitle, body: t.dailyBody }));
    store.set({ ...store.get(), daily: anchor });
    return true;
  },
  timer: async (on: boolean): Promise<boolean> => {
    if (on && !(await allowed())) return false;
    if (!on) hint((phone) => phone.timer(null, { title: '', body: '' }));
    store.set({ ...store.get(), timer: on });
    return true;
  },
  /** A qué hora termina lo que corre. null: nada corre, o ya se vio terminar. */
  ends: (at: number | null) => { if (STORE && store.get().timer) hint((phone) => phone.timer(at, { title: t.endTitle, body: t.endBody })); },
};
