import { liveQuery } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSyncExternalStore } from 'react';
import { STORAGE_PREFIX } from '../config/brand.ts';
import { STORE } from '../config/store.ts';
import { bestPlan, isOpen, readPlan, type Instant } from '../domain/index.ts';
import { LEGAL_VERSION } from '../legal/version.ts';
import { hint } from '../native/index.ts';
import type { Cloud, LinkKind, Problem, Relayed, Tokens } from './cloud.ts';
import { connectors, type Note } from './connectors.ts';
import { consent } from './consent.ts';
import { home } from './home.ts';
import { phoneStore } from './phone.ts';
import { CLOUD, savedUser } from './session.ts';
import { clock, db, repo } from './store.ts';
import { shop } from './shop.ts';
import { createSync, type Account, type Sync } from './sync.ts';

export interface AccountState {
  /** Quien tiene la sesión abierta. */
  user: Account | null;
  /** De quién son los datos de este teléfono. Sigue después de cerrar sesión. */
  owner: Account | null;
  busy: boolean;
  problem: Problem | null;
  /** Acaba de entrar en este teléfono: `new` si no trajo hábitos ni tareas; `choose` si falta decidir qué hacer con lo de otra cuenta. */
  arrived: 'new' | 'known' | 'choose' | null;
  /** Su cuenta no tiene la autorización vigente: no se sincroniza nada hasta que la dé. */
  needs: boolean;
  /** Administra la app. Solo decide si se ve el panel; lo que puede hacer lo decide el servidor. */
  admin: boolean;
}
const OUT = { needs: false, admin: false };
/** Falso si esta compilación no tiene nube: la cuenta no se muestra. */
export const hasCloud = CLOUD !== null;

let state: AccountState = { user: null, owner: null, busy: false, problem: null, arrived: null, ...OUT };
const listeners = new Set<() => void>();
const set = (change: Partial<AccountState>) => {
  state = { ...state, ...change };
  for (const f of listeners) f();
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};

const CODE_LIFE = 3_600_000;
/** El correo al que se pidió un código. Al ir a leerlo, el iPhone puede cerrar la app. */
const asked = phoneStore<{ email: string; at: number } | null>('code', (raw) => {
  const r = raw as { email?: unknown; at?: unknown } | null;
  return typeof r?.email === 'string' && typeof r.at === 'number' && Date.now() - r.at < CODE_LIFE ? { email: r.email, at: r.at } : null;
});
const synced = phoneStore<Instant | null>('synced', (raw) => (typeof raw === 'string' ? raw : null));

const problemOf = (error: unknown): Problem => (error as { problem?: Problem }).problem ?? 'server';

/** Se cargan la primera vez que hacen falta: quien no usa cuenta no descarga ni ejecuta nada de esto. */
let opened: Promise<{ cloud: Cloud; sync: Sync }> | null = null;
const open = () => (opened ??= (async () => {
  if (!CLOUD) throw new Error('Sin nube');
  const cloud = (await import('./cloud.ts')).openCloud(CLOUD);
  cloud.onLost(() => { if (state.user) set({ user: null, problem: 'session', ...OUT }); });
  const sync = createSync(db, clock, cloud, { open: () => consent.sensitive()?.on === true, denied: () => { settled = null; } });
  listen();
  return { cloud, sync };
})().catch((error: unknown) => { opened = null; throw error; }));

/** Dos pestañas no sincronizan ni avisan a la vez. */
const alone = async (work: () => Promise<void>, name = 'sync') => {
  if (!navigator.locks) return work();
  await navigator.locks.request(`${STORAGE_PREFIX}.${name}`, work);
};

/** De quién ya se sabe, en esta visita, qué autorizó. */
let settled: string | null = null;
/** Pone de acuerdo lo que se autorizó aquí con lo que sabe su cuenta. Falso si falta la autorización. */
async function settle(cloud: Cloud, user: Account): Promise<boolean> {
  if (settled === user.id) return true;
  const at = await cloud.standing();
  const valid = at.data && at.version === LEGAL_VERSION;
  set({ admin: at.admin, needs: !valid && !consent.given() });
  if (state.needs) return false;
  if (valid) consent.give();
  else await cloud.giveConsent(LEGAL_VERSION);
  const mine = consent.sensitive();
  if (mine && !mine.sent) { // la decisión más nueva es la de aquí
    if (at.sensitive !== mine.on) await cloud.setSensitive(mine.on, LEGAL_VERSION);
    consent.settled(mine.on);
  } else if (at.sensitive !== null) consent.settled(at.sensitive);
  settled = user.id;
  return true;
}

/** Une si hace falta y sincroniza. Si guarda datos de otra cuenta, espera a que la persona elija. */
async function work(how?: 'add' | 'replace'): Promise<void> {
  const { cloud, sync } = await open();
  await alone(async () => {
    const { user } = state;
    const owner = await sync.owner();
    set({ owner });
    if (!user || !(await settle(cloud, user))) return;
    if (owner?.id !== user.id) {
      if (owner && !how) return;
      await sync.join(user, how ?? 'add');
      await repo.start(); // la cuenta podía estar vacía
      set({ owner: user });
    }
    await sync.share();
    await sync.run();
    synced.set(clock.now());
    // Lo comprado en este teléfono pasa a su cuenta: así también abre lo que necesita el servidor.
    if (STORE && owned !== user.id && (await shop.belong(user.id))) await cloud.store({ do: 'check' }).then(() => { owned = user.id; }, () => undefined);
    await refreshPlan();
    if (known !== user.id) await refreshConnectors().then(() => { known = user.id; }, () => undefined);
  });
  carry(); // aparte: lo que tarden Google u Outlook no detiene la sincronización
}
/** Una vez por visita y al abrir Conectores: lo que se enciende en otro teléfono vale también aquí. */
let known: string | null = null;
/** De quién ya se sabe, en esta visita, lo que compró en la tienda. */
let owned: string | null = null;
async function refreshConnectors(): Promise<void> {
  await connectors.refresh((await open()).cloud);
}
/** Lleva los cambios a los calendarios conectados. */
function carry(): void {
  void open().then(({ cloud }) => alone(async () => { if (state.user && state.owner?.id === state.user.id) await connectors.carry(cloud); }, 'links')).catch(() => undefined);
}
/** Lo que tiene abierto, venga de su cuenta o de la tienda de este teléfono. */
async function planHere() {
  const [mine, bought] = await db.meta.bulkGet(['plan', 'store_plan']);
  return bestPlan(readPlan(mine?.value), STORE ? readPlan(bought?.value) : null, clock.now());
}
/** Pregunta por el plan. Si no se puede, vale el último que se supo: Plus sigue abierto sin internet. */
async function refreshPlan(): Promise<void> {
  const { cloud } = await open();
  const plan = await cloud.plan().catch(() => undefined);
  if (plan === undefined) return;
  const old = (await db.meta.get('plan'))?.value ?? null;
  if (JSON.stringify(plan) !== JSON.stringify(old)) await db.meta.put({ key: 'plan', value: plan });
}
let running: Promise<void> | null = null;
let again = false;
function syncNow(how?: 'add' | 'replace'): Promise<void> {
  if (running) {
    if (how) return running.then(() => syncNow(how));
    again = true;
    return running;
  }
  set({ busy: true });
  running = work(how).then(() => set({ problem: null }), (error: unknown) => {
    const problem = problemOf(error);
    set(problem === 'session' ? { user: null, problem, ...OUT } : { problem });
  }).finally(() => {
    running = null;
    set({ busy: false });
    if (again) {
      again = false;
      if (state.user && !state.problem) void syncNow();
    }
  });
  return running;
}

let listening = false;
/** Cada cambio sale al momento; lo de otros dispositivos llega al volver a la app y cada minuto. */
function listen() {
  if (listening) return;
  listening = true;
  const visible = () => document.visibilityState === 'visible';
  // Si la unión quedó a medias por falta de red, se retoma; si hay que elegir, espera.
  const go = () => { if (state.user && !state.needs && (!state.owner || state.owner.id === state.user.id)) void syncNow(); };
  let wait: ReturnType<typeof setTimeout> | undefined;
  let count = 0;
  liveQuery(() => db.outbox.filter((e) => e.attempts === 0).count()).subscribe((next) => {
    count = next;
    clearTimeout(wait);
    if (count) wait = setTimeout(go, 1200);
  });
  document.addEventListener('visibilitychange', () => { if (visible() || count) go(); }); // al salir, solo si falta enviar algo
  addEventListener('online', go);
  setInterval(() => { if (visible()) go(); }, 60_000);

  // Los avisos del webhook van aparte: si fallan, la sincronización ni se entera.
  let next: ReturnType<typeof setTimeout> | undefined;
  let hooks = 0;
  const tell = (all = false) => {
    if (!hooks || !state.user || !navigator.onLine) return;
    void open().then(({ cloud }) => alone(() => connectors.send(cloud, all), 'hooks')).catch(() => undefined);
  };
  liveQuery(() => db.hooks.toArray()).subscribe((rows) => {
    hooks = rows.length;
    clearTimeout(next);
    const first = Math.min(...rows.map((w) => Date.parse(w.ready_at)));
    if (hooks) next = setTimeout(tell, Math.min(Math.max(0, first - Date.parse(clock.now())) + 50, 2 ** 31 - 1));
  });
  document.addEventListener('visibilitychange', () => tell(!visible()));
  addEventListener('online', () => tell());
  setInterval(() => { if (visible()) tell(); }, 60_000);
}

async function start(): Promise<void> {
  const owner = ((await db.meta.get('account'))?.value as Account | undefined) ?? null;
  const user = CLOUD ? savedUser() : null;
  set({ owner, user });
  if (user) await syncNow();
}

/** Ya se sabe quién es. Devuelve si lo del teléfono quedó en la cuenta; si no, la pantalla dice qué falta. */
async function admit(user: Account): Promise<boolean> {
  asked.set(null);
  set({ user, problem: null, busy: true, arrived: null });
  await syncNow();
  const joined = state.owner?.id === user.id;
  set({ arrived: state.owner && !joined ? 'choose' : (await db.items.count()) > 0 ? 'known' : 'new' });
  return joined && !state.problem;
}

/** Deja el teléfono como recién instalado. */
async function clean(sync: Sync): Promise<void> {
  if (STORE) await shop.part();
  hint((phone) => phone.quiet());
  await alone(sync.erase);
  for (const key of Object.keys(localStorage)) if (key.startsWith(`${STORAGE_PREFIX}.`)) localStorage.removeItem(key);
  location.reload();
}
const never = () => Promise.reject(new Error('Sin nube'));
const NOWHERE = { push: never, pull: never };

export const account = {
  /** Si ya había una sesión, la retoma. No detiene el arranque ni necesita red. */
  start: () => start().catch(() => undefined),
  /** Lanza `CloudError` si no se pudo. */
  sendCode: async (email: string) => {
    await (await open()).cloud.sendCode(email, home());
    asked.set({ email, at: Date.now() });
  },
  forgetCode: () => asked.set(null),
  enter: async (email: string, code: string): Promise<boolean> => admit(await (await open()).cloud.enter(email, code)),
  /** Entra con el código que devolvió Google o Apple. */
  finish: async (code: string, verifier: string): Promise<boolean> => admit(await (await open()).cloud.exchange(code, verifier)),
  /** Entra con lo que firmó Apple en el iPhone. */
  vouch: async (provider: 'apple', token: string, nonce: string): Promise<boolean> => admit(await (await open()).cloud.vouch(provider, token, nonce)),
  /** Lo mismo desde la ventana aparte: solo deja la sesión guardada; la app, en la suya, la recoge con `adopt`. */
  exchange: async (code: string, verifier: string): Promise<void> => { await (await open()).cloud.exchange(code, verifier); },
  adopt: async (): Promise<boolean> => {
    const user = savedUser();
    return user !== null && admit(user);
  },
  /** Entra con lo que trajo el enlace del correo. */
  resume: async (tokens: Tokens): Promise<boolean> => admit(await (await open()).cloud.resume(tokens)),
  /** El correo al que este teléfono pidió un código hace poco. */
  askedFor: (): string | null => asked.get()?.email ?? null,
  /** Dio la autorización que faltaba. */
  agree: () => {
    consent.give();
    set({ needs: false });
    return syncNow();
  },
  /** Decide si el ánimo, la energía y las notas van a su cuenta. Si no hay red, se arregla en la próxima sincronización. */
  decideSensitive: (on: boolean) => {
    consent.decide(on);
    settled = null;
    if (state.user) void syncNow();
  },
  /** Los retira de la nube ahora mismo. Lanza `CloudError` si no se pudo, y entonces nada cambia. */
  withdrawSensitive: async () => {
    await (await open()).cloud.setSensitive(false, LEGAL_VERSION);
    consent.settled(false);
    await syncNow();
  },
  sync: syncNow,
  /** Termina la sesión de este teléfono. Con `erase`, además lo deja como recién instalado. */
  leave: async (erase: boolean) => {
    const { cloud, sync } = await open();
    await running;
    set({ user: null, problem: null, arrived: null, ...OUT });
    settled = null;
    consent.forget();
    await cloud.leave();
    if (erase) await clean(sync);
    else await alone(sync.leave);
    known = owned = null;
  },
  /** Entró alguna vez con Apple. */
  withApple: async (): Promise<boolean> => (await open()).cloud.withApple().catch(() => false),
  /** Sin cuenta: borra todo lo de este teléfono. */
  wipe: async () => { await clean(createSync(db, clock, NOWHERE, { open: () => false, denied: () => undefined })); },
  /** Sincroniza y pregunta por el plan. Devuelve si Plus está abierto. */
  checkPlan: async (): Promise<boolean> => {
    owned = null; // si acaba de comprar o de restaurar, se vuelve a mirar en la tienda
    await syncNow();
    return isOpen(await planHere(), clock.now());
  },
  /** Una compra hecha con otro correo, después de pedir el código a ese correo. Falso si no hay ninguna. */
  takePurchase: async (email: string, code: string): Promise<boolean> => {
    const found = await (await open()).cloud.takePurchase(email, code);
    if (found) await refreshPlan();
    return found;
  },
  /** Pide un código a un correo que no es el de la cuenta. */
  provePurchase: async (email: string) => { await (await open()).cloud.sendCode(email, home()); },
  connectors: {
    refresh: async () => {
      await refreshConnectors();
      carry();
    },
    /** Lanza `CloudError` si no se pudo. */
    doors: async () => connectors.doors((await open()).cloud),
    unlink: async (kind: LinkKind) => connectors.unlink((await open()).cloud, kind),
    note: async (doc: Note) => connectors.note((await open()).cloud, doc),
    keepNoted: async (doc: Note) => { const { cloud } = await open(); await alone(() => connectors.keepNoted(cloud, doc), 'noted'); },
    /** Lanza `CloudError` si no se pudo. */
    setFeed: async (on: boolean) => connectors.setFeed((await open()).cloud, on),
    setHook: async (hook: string | null, on: boolean) => connectors.setHook((await open()).cloud, hook, on),
    test: async (): Promise<Relayed> => connectors.test((await open()).cloud),
  },
  /** Borra la cuenta y lo guardado en la nube. Con `erase`, también lo de este teléfono. `apple`: el permiso recién dado, para cortar allá el ingreso con Apple. */
  remove: async (erase: boolean, apple?: string) => {
    const { cloud, sync } = await open();
    await running;
    if (STORE) await cloud.store({ do: 'forget', ...(apple ? { apple } : {}) }).catch(() => undefined); // si allá no contesta, la cuenta se borra igual
    await cloud.deleteAccount();
    if (STORE) await shop.part();
    if (erase) return clean(sync);
    await alone(sync.part);
    owned = null;
    synced.set(null);
    settled = null;
    consent.forget();
    set({ user: null, owner: null, problem: null, arrived: null, ...OUT });
  },
  /** Una función de administración. El servidor revisa el permiso en cada llamada. */
  /** Crear una sala pide sesión: el servidor mira si tiene Plus. */
  openRoom: async (minutes: number, name: string): Promise<unknown> => (await open()).cloud.call('room_open', { minutes_: minutes, name_: name }),
  admin: async <T>(name: `admin_${string}`, body: object = {}): Promise<T> => (await open()).cloud.call<T>(name, body),
  token: async () => (await open()).cloud.token(),
};

export interface Pending {
  /** Falta enviarlas. */
  waiting: number;
  /** El servidor no las aceptó. */
  refused: number;
}
export function useAccount() {
  const now = useSyncExternalStore(subscribe, () => state);
  const pending = useLiveQuery(async (): Promise<Pending> => {
    const entries = await db.outbox.toArray();
    const refused = entries.filter((e) => e.attempts > 0).length;
    return { waiting: entries.length - refused, refused };
  }, []) ?? { waiting: 0, refused: 0 };
  return { ...now, pending, syncedAt: synced.use(), asked: asked.use()?.email ?? null };
}
