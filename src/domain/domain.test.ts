import { describe, expect, it } from 'vitest';
import {
  activeDates, addDays, changeSchedule, companion, consistency, dayView, isBack, localDateOf, pendingOn, planToday, roleOn, sizeFor, weekdayOf,
  ACCESSORIES, grownOf, prizesOf, DEFAULT_LOOK, measure, readLook, SLOTS, toggleWear, wardrobe,
  activeModules, BUILT, CLOSING_FROM, closingDay, coachCue, DEFAULT_MODULES, levelOf, localTimeOf, MODULES, pickOfDay, readModules, splitMission, toggleModule, visibleTabs,
  type CompanionLook, type Term, type Habit, type ItemLog, type Level, type ModulePrefs, type Task,
} from './index.ts';

const T = '2026-12-25T18:00:00Z';
const base = { user_id: 'u', created_at: T, updated_at: T, deleted_at: null, rev: 0 };
const item = {
  ...base, system_id: null, title: 'Leer', micro_action: 'Leer una página', micro_seconds: 60,
  energy_level: 'medium' as const, target_value: null, unit: null, position: 0, paused_at: null, identity: null,
};
const ALL = [0, 1, 2, 3, 4, 5, 6];
const habit = (id: string, over: Partial<Habit> = {}): Habit => ({
  ...item, id, kind: 'habit', weekdays: ALL, due_on: null,
  history: [{ from: '2026-01-01', weekdays: ALL, paused: false }], ...over,
});
const task = (id: string, over: Partial<Task> = {}): Task => ({ ...item, id, kind: 'task', weekdays: null, due_on: null, ...over });
const log = (item_id: string, local_date: string, over: Partial<ItemLog> = {}): ItemLog =>
  ({ ...base, id: item_id + local_date, item_id, local_date, level: 'micro', value: null, ...over });
const HOY = '2026-12-25'; // viernes

describe('fechas', () => {
  it('cruza mes, año y bisiesto', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
    expect(weekdayOf(HOY)).toBe(5);
  });
  it('usa el día de la persona, no el de UTC', () => {
    expect(localDateOf('2026-12-26T03:30:00Z', 'America/Bogota')).toBe('2026-12-25');
    expect(localDateOf('2026-12-26T03:30:00Z', 'Europe/Madrid')).toBe('2026-12-26');
  });
});

describe('tamaño del día', () => {
  it('en un día bajo todo es micro', () => {
    for (const energy_level of ['low', 'medium', 'high'] as const) expect(sizeFor({ energy_level }, 'low')).toBe('micro');
  });
  it('ofrece la versión completa cuando la energía alcanza', () => {
    expect(sizeFor({ energy_level: 'medium' }, 'medium')).toBe('full');
    expect(sizeFor({ energy_level: 'high' }, 'medium')).toBe('micro');
    expect(sizeFor({ energy_level: 'high' }, 'high')).toBe('full');
  });
});

describe('plan de hoy', () => {
  const list = (['high', 'low', 'medium', 'medium', 'low', 'high'] as const).map((energy_level, position) => ({ energy_level, position }));
  it('en un día bajo muestra una sola acción, la más liviana', () => {
    const p = planToday(list, 'low');
    expect(p.now?.position).toBe(1);
    expect(p.next).toHaveLength(0);
    expect(p.folded).toHaveLength(5);
  });
  it('muestra hasta 3 en un día medio y hasta 5 en uno alto', () => {
    expect(planToday(list, 'medium').next).toHaveLength(2);
    expect(planToday(list, 'high').next).toHaveLength(4);
  });
  it('en un día alto respeta el orden de la persona', () => {
    expect(planToday(list, 'high').now?.position).toBe(0);
  });
  it('no pierde ítems ni cambia la lista original', () => {
    const before = structuredClone(list);
    const p = planToday(list, 'medium');
    expect([p.now, ...p.next, ...p.folded]).toHaveLength(list.length);
    expect(list).toEqual(before);
    expect(planToday([], 'low').now).toBeNull();
  });
});

describe('programación', () => {
  it('distingue días esperados, libres y sin aparecer', () => {
    const mwf = habit('a', { history: [{ from: '2026-12-01', weekdays: [1, 3, 5], paused: false }] });
    expect(roleOn(mwf, HOY)).toBe('planned');
    expect(roleOn(mwf, '2026-12-24')).toBe('off');
    expect(roleOn(mwf, '2026-11-27')).toBe('off'); // antes de crearlo
    expect(roleOn(habit('b', { history: [{ from: '2026-12-01', weekdays: null, paused: false }] }), HOY)).toBe('free');
  });
  it('un cambio rige desde hoy y no reescribe el pasado', () => {
    const h = changeSchedule(habit('a'), { weekdays: [5, 1, 1] }, HOY, T);
    expect(h.weekdays).toEqual([1, 5]);
    expect(roleOn(h, '2026-12-24')).toBe('planned');
    expect(roleOn(h, '2026-12-31')).toBe('off');
  });
  it('pausar y volver el mismo día no deja rastro', () => {
    const p = changeSchedule(habit('a'), { paused: true }, HOY, T);
    expect(p.paused_at).toBe(T);
    expect(roleOn(p, HOY)).toBe('off');
    const back = changeSchedule(p, { paused: false }, HOY, T);
    expect(back).toEqual(habit('a'));
  });
  it('sin días elegidos queda en cuando quieras', () => {
    expect(changeSchedule(habit('a'), { weekdays: [] }, HOY, T).weekdays).toBeNull();
  });
});

describe('pendientes', () => {
  it('incluye hábitos de hoy y tareas sin fecha, de hoy o atrasadas', () => {
    const items = [habit('h'), task('sin'), task('vieja', { due_on: '2026-12-20' }), task('futura', { due_on: '2026-12-26' }), task('borrada', { deleted_at: T }), habit('pausa', { history: [{ from: '2026-01-01', weekdays: ALL, paused: true }] })];
    expect(pendingOn(items, [], HOY).map((i) => i.id)).toEqual(['h', 'sin', 'vieja']);
  });
  it('un hábito vuelve mañana; una tarea hecha no', () => {
    const logs = [log('h', '2026-12-24'), log('t', '2026-12-24')];
    expect(pendingOn([habit('h'), task('t')], logs, HOY).map((i) => i.id)).toEqual(['h']);
    expect(pendingOn([habit('h')], [log('h', HOY)], HOY)).toEqual([]);
  });
  it('deshacer una marca la devuelve', () => {
    expect(pendingOn([habit('h')], [log('h', HOY, { deleted_at: T })], HOY)).toHaveLength(1);
  });
});

describe('constancia de 30 días', () => {
  const none = new Set<string>();
  const logs = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => log('h', addDays(HOY, -(from - i))));
  it('empieza sin medida, no en cero', () => {
    const nuevo = habit('h', { history: [{ from: HOY, weekdays: ALL, paused: false }] });
    expect(consistency([nuevo], [], none, HOY)).toEqual({ done: 0, planned: 0, ratio: null });
  });
  it('fallar un día la mueve poco y nunca vuelve a cero', () => {
    const c = consistency([habit('h')], logs(29, 2), none, HOY); // falta ayer; hoy sigue abierto
    expect(c).toMatchObject({ done: 28, planned: 29 });
    expect(c.ratio).toBeGreaterThan(0.95);
  });
  it('hoy no resta mientras no termine', () => {
    expect(consistency([habit('h')], logs(29, 1), none, HOY).ratio).toBe(1);
  });
  it('descansos y pausas quedan fuera de la cuenta', () => {
    const rested = new Set([addDays(HOY, -1), addDays(HOY, -2)]);
    expect(consistency([habit('h')], logs(29, 3), rested, HOY).ratio).toBe(1);
    const paused = habit('h', { history: [{ from: '2026-01-01', weekdays: ALL, paused: false }, { from: addDays(HOY, -10), weekdays: ALL, paused: true }] });
    expect(consistency([paused], logs(29, 11), none, HOY).ratio).toBe(1);
  });
  it('micro vale igual que completo', () => {
    const full = logs(29, 0).map((l) => ({ ...l, level: 'full' as const }));
    expect(consistency([habit('h')], full, none, HOY)).toEqual(consistency([habit('h')], logs(29, 0), none, HOY));
  });
  it('con varios hábitos basta uno para cumplir el día', () => {
    expect(consistency([habit('h'), habit('otro')], logs(29, 0), none, HOY).ratio).toBe(1);
  });
  it('un hábito cuando quieras nunca resta', () => {
    const free = habit('h', { history: [{ from: '2026-01-01', weekdays: null, paused: false }] });
    expect(consistency([free], [log('h', '2026-12-20')], none, HOY)).toEqual({ done: 1, planned: 1, ratio: 1 });
  });
  it('olvida lo que pasó hace más de 30 días', () => {
    expect(consistency([habit('h')], [log('h', addDays(HOY, -30))], none, HOY).done).toBe(0);
  });
});

describe('módulos', () => {
  const on = (prefs: ModulePrefs) => [...activeModules(prefs)];
  const at = (level: Level, changes: ModulePrefs['changes'] = {}): ModulePrefs => ({ level, changes });
  it('son 23: ninguno en mínima, 11 en esencial y todos en completa', () => {
    expect(MODULES).toHaveLength(23);
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(23);
    expect(MODULES.filter((m) => 'essential' in m)).toHaveLength(11);
    expect(on(at('minimal'))).toEqual([]);
    expect(on(at('full'))).toEqual(BUILT.map((m) => m.id));
  });
  it('todos ya existen, y con todo encendido están las cinco pestañas', () => {
    expect(BUILT).toHaveLength(MODULES.length);
    expect(visibleTabs(activeModules(at('full')))).toEqual(['today', 'focus', 'grow', 'progress', 'more']);
  });
  it('una pestaña aparece si tiene algo encendido, y sin módulos no hay barra', () => {
    expect(visibleTabs(new Set())).toEqual([]);
    expect(visibleTabs(new Set(['timer', 'week']))).toEqual(['today', 'focus', 'progress', 'more']);
  });
  it('encender y apagar deja solo lo que se aparta del nivel', () => {
    const off = toggleModule(at('essential'), 'coach');
    expect(off).toEqual(at('essential', { coach: false }));
    expect(levelOf(off)).toBeNull();
    expect(toggleModule(off, 'coach')).toEqual(at('essential'));
    const extra = BUILT.filter((m) => !('essential' in m)).reduce((p, m) => toggleModule(p, m.id), at('essential'));
    expect(levelOf(extra)).toBe('full');
  });
  it('lee un perfil viejo, dañado o de una versión más nueva', () => {
    expect(readModules(undefined)).toEqual(DEFAULT_MODULES);
    expect(readModules({ level: 'enorme', changes: { coach: false, jetpack: true, inbox: 'sí' } })).toEqual(at('essential', { coach: false }));
  });
});

describe('cierre del día', () => {
  it('se ofrece desde la hora elegida y, pasada la medianoche, para el día anterior', () => {
    const at = (time: string, from = CLOSING_FROM) => closingDay(time, HOY, from);
    expect(at('18:59')).toBeNull();
    expect(at('19:00')).toBe(HOY);
    expect(at('23:59')).toBe(HOY);
    expect(at('00:10')).toBe('2026-12-24');
    expect(at('02:59')).toBe('2026-12-24');
    expect(at('03:00')).toBeNull();
    expect(at('20:30', '21:00')).toBeNull();
  });
  it('lee la hora en la zona de la persona', () => {
    expect(localTimeOf('2026-12-26T00:05:00Z', 'America/Bogota')).toBe('19:05');
    expect(localTimeOf('2026-12-26T05:00:00Z', 'America/Bogota')).toBe('00:00');
  });
});

describe('coach', () => {
  const base = { time: '10:00', energy: null, doneToday: 0, back: false, restedYesterday: false, missionPending: false };
  it('elige la situación más importante', () => {
    expect(coachCue(base)).toBe('morning');
    expect(coachCue({ ...base, time: '13:00' })).toBe('start');
    expect(coachCue({ ...base, time: '18:00' })).toBe('late');
    expect(coachCue({ ...base, restedYesterday: true })).toBe('afterRest');
    expect(coachCue({ ...base, doneToday: 1 })).toBe('going');
    expect(coachCue({ ...base, doneToday: 1, time: '15:00', missionPending: true })).toBe('mission');
    expect(coachCue({ ...base, energy: 'low', time: '15:00', missionPending: true })).toBe('low');
    expect(coachCue({ ...base, energy: 'low', back: true })).toBe('back');
    expect(coachCue({ ...base, back: true, wilted: true })).toBe('wilted');
  });
  it('la frase es fija durante el día y va rotando', () => {
    const days = Array.from({ length: 6 }, (_, i) => pickOfDay(['a', 'b', 'c'], addDays(HOY, i)));
    expect(new Set(days.slice(0, 3)).size).toBe(3);
    expect(days.slice(3)).toEqual(days.slice(0, 3));
  });
});

describe('misión', () => {
  const list = [{ id: 'a' }, { id: 'm' }];
  it('va en su fila y no se repite entre lo que se ofrece', () => {
    expect(splitMission(list, 'm')).toEqual({ offered: [{ id: 'a' }], row: { id: 'm' } });
    expect(splitMission(list, null)).toEqual({ offered: list, row: null });
  });
  it('si es lo único que queda, ocupa el lugar grande', () => {
    expect(splitMission([{ id: 'm' }], 'm')).toEqual({ offered: [{ id: 'm' }], row: null });
  });
});

describe('el día', () => {
  const p = (['low', 'medium', 'high'] as const).map((energy_level, position) => ({ id: energy_level, energy_level, position }));
  const day = { pending: p, energy: 'low' as const, doneToday: 0, rested: false, goal: 1, today: HOY };
  it('en un día bajo basta una y la app no insiste', () => {
    expect(dayView(day)).toMatchObject({ phase: 'open', now: { id: 'low' }, next: [] });
    expect(dayView({ ...day, doneToday: 1 })).toMatchObject({ phase: 'won', now: null });
    expect(dayView({ ...day, doneToday: 1, goal: 2 }).phase).toBe('open');
  });
  it('en un día medio sigue ofreciendo hasta terminar', () => {
    expect(dayView({ ...day, energy: 'medium', doneToday: 2 }).phase).toBe('open');
    expect(dayView({ ...day, pending: [], doneToday: 2 }).phase).toBe('clear');
    expect(dayView({ ...day, pending: [] }).phase).toBe('empty');
  });
  it('descansar manda sobre lo demás y no borra pendientes', () => {
    expect(dayView({ ...day, rested: true })).toMatchObject({ phase: 'rest', now: null, folded: p });
  });
  it('lo que la persona puso para hoy va primero, y no se esconde aunque el día ya cuente', () => {
    const conFecha = (due_on: string) => [...p, { id: 'pagar', energy_level: 'high' as const, position: 9, due_on }];
    expect(dayView({ ...day, pending: conFecha(HOY) }).now?.id).toBe('pagar');
    expect(dayView({ ...day, pending: conFecha(HOY), energy: 'high' }).now?.id).toBe('pagar');
    expect(dayView({ ...day, pending: conFecha(HOY), doneToday: 1 })).toMatchObject({ phase: 'open', now: { id: 'pagar' }, next: [], folded: p });
    expect(dayView({ ...day, pending: conFecha(HOY), skipped: ['pagar'] }).now?.id).toBe('low'); // «Otra» la deja para después
    expect(dayView({ ...day, pending: conFecha(HOY), doneToday: 1, skipped: ['pagar'] }).phase).toBe('won');
    // La de ayer sigue primero, pero ya no reabre un día que cuenta.
    expect(dayView({ ...day, pending: conFecha(addDays(HOY, -1)) }).now?.id).toBe('pagar');
    expect(dayView({ ...day, pending: conFecha(addDays(HOY, -1)), doneToday: 1 }).phase).toBe('won');
  });
  it('«Otra» recorre todas y vuelve a empezar', () => {
    const now = (skipped: string[]) => planToday(p, 'low', skipped).now?.id;
    expect([now([]), now(['low']), now(['low', 'medium']), now(['low', 'medium', 'high']), now(['medium', 'high', 'low'])])
      .toEqual(['low', 'medium', 'high', 'low', 'medium']);
  });
});

describe('Brote', () => {
  it('crece con los días acumulados y florece al hacer algo', () => {
    const at = (activeDays: number, doneToday = 0, rested = false) => companion({ activeDays, doneToday, rested });
    expect([0, 2, 3, 7, 14, 30, 400].map((n) => at(n).stage)).toEqual([0, 0, 1, 2, 3, 4, 4]);
    expect(at(1, 1)).toEqual({ stage: 0, mood: 'happy', bloom: true });
    expect(at(1, 0, true).mood).toBe('rest');
  });
  it('reconoce un regreso sin contar los días perdidos', () => {
    expect(isBack(new Set(), HOY)).toBe(false);
    expect(isBack(activeDates([log('h', addDays(HOY, -2))]), HOY)).toBe(false);
    expect(isBack(activeDates([log('h', addDays(HOY, -3))]), HOY)).toBe(true);
    expect(isBack(activeDates([log('h', addDays(HOY, -9)), log('h', HOY, { deleted_at: T })]), HOY)).toBe(true);
  });
});

describe('guardarropa', () => {
  const log = (item_id: string, local_date: string, deleted_at: string | null = null) => ({ item_id, local_date, deleted_at });
  const items = [{ id: 'h', kind: 'habit' as const }, { id: 't1', kind: 'task' as const }, { id: 't2', kind: 'task' as const }];
  const none = { actions: 0, days: 0, tasks: 0, habit: 0, rests: 0, returns: 0 };
  const owned = (look: CompanionLook, totals: Partial<typeof none>) =>
    wardrobe(look, { ...none, ...totals }).filter((p) => p.owned).map((p) => p.id);

  it('suma lo hecho sin exigir días seguidos', () => {
    const logs = [log('h', '2026-12-01'), log('t1', '2026-12-01'), log('h', '2026-12-10'), log('t2', '2026-12-11', 'x')];
    expect(measure(items, logs, [{ rested: true, deleted_at: null }, { rested: false, deleted_at: null }]))
      .toEqual({ actions: 3, days: 2, tasks: 1, habit: 2, rests: 1, returns: 1 });
  });
  it('volver se celebra desde dos días completos sin marcar, igual que el saludo', () => {
    const returns = (b: string) => measure(items, [log('h', '2026-12-01'), log('h', b)], []).returns;
    expect(returns('2026-12-03')).toBe(0);
    expect(returns('2026-12-04')).toBe(1);
    expect(isBack(new Set(['2026-12-01']), '2026-12-03')).toBe(false);
    expect(isBack(new Set(['2026-12-01']), '2026-12-04')).toBe(true);
  });
  it('la primera acción ya da algo; un día suelto nunca quita', () => {
    expect(owned(DEFAULT_LOOK, {})).toEqual([]);
    expect(owned(DEFAULT_LOOK, { actions: 1, days: 1 })).toEqual(['scarf']);
    expect(owned({ ...DEFAULT_LOOK, earned: ['crown'] }, {})).toEqual(['crown']);
  });
  it('es nuevo hasta que se recibe', () => {
    const fresh = (earned: CompanionLook['earned']) =>
      wardrobe({ ...DEFAULT_LOOK, earned }, { ...none, actions: 1 }).filter((p) => p.fresh).map((p) => p.id);
    expect(fresh([])).toEqual(['scarf']);
    expect(fresh(['scarf'])).toEqual([]);
  });
  it('lo que falta va desde lo más cercano y el avance no pasa de la meta', () => {
    const pieces = wardrobe(DEFAULT_LOOK, { ...none, actions: 14, days: 2 });
    expect(pieces.filter((p) => !p.owned).slice(0, 2).map((p) => p.id)).toEqual(['books', 'beanie']);
    expect(wardrobe(DEFAULT_LOOK, { ...none, actions: 1, days: 1 }).filter((p) => !p.owned && !p.secret).slice(0, 3).map((p) => p.id)).toEqual(['cup', 'beanie', 'glasses']);
    for (const p of wardrobe(DEFAULT_LOOK, { ...none, actions: 999 })) expect(p.have).toBeLessThanOrEqual(p.n);
  });
  it('una prenda por lugar, y tocarla de nuevo la quita', () => {
    const a = { ...DEFAULT_LOOK, wearing: toggleWear(DEFAULT_LOOK, 'scarf') };
    expect(a.wearing).toEqual({ neck: 'scarf' });
    const b = { ...a, wearing: toggleWear(a, 'cape') };
    expect(b.wearing).toEqual({ neck: 'cape' });
    expect(toggleWear({ ...b, wearing: { ...b.wearing, head: 'crown' } }, 'cape')).toEqual({ head: 'crown' });
  });
  it('lee un perfil viejo, dañado o de una versión más nueva', () => {
    expect(readLook(undefined)).toEqual(DEFAULT_LOOK);
    expect(readLook({ name: 3, tint: 'neón', wearing: { head: 'jetpack', neck: 'scarf' }, earned: ['scarf', 'scarf', 'jetpack'] }))
      .toEqual({ name: '', tint: 'green', wearing: { neck: 'scarf' }, earned: ['scarf'] });
  });
  it('los premios de los retos no salen por otra vía, y ganarlos los entrega como nuevos', () => {
    const all = wardrobe(DEFAULT_LOOK, { ...none, actions: 9999, days: 9999, tasks: 9999, habit: 9999, rests: 9999, returns: 9999 });
    expect(all.filter((p) => !p.owned).every((p) => p.of === 'strict')).toBe(true);
    const got = wardrobe(DEFAULT_LOOK, none, [30]).filter((p) => p.owned);
    expect(got.map((p) => [p.id, p.fresh])).toEqual([['moon', true], ['lantern', true]]);
    expect([7, 30, 60, 90].map((d) => prizesOf(d).length)).toEqual([1, 2, 3, 3]);
  });
  it('cada reto largo trae al menos un accesorio y un solo objeto, y se pueden llevar juntos', () => {
    for (const d of [30, 60, 90]) {
      const slots = prizesOf(d).map((id) => ACCESSORIES.find((a) => a.id === id)!.slot);
      expect(slots.filter((s) => s === 'side'), String(d)).toHaveLength(1);
      expect(new Set(slots).size).toBe(slots.length);
    }
  });
  it('Brote crece con el reto más largo y no vuelve atrás', () => {
    expect([[], [7], [30], [60], [90], [90, 30]].map((w) => grownOf([], w as Term[]))).toEqual([0, 0, 1, 2, 3, 3]);
    expect(grownOf(['trophy'], [])).toBe(3); // el reto no está en este teléfono, pero ya se recibió
    expect(grownOf(['headband', 'scarf'], [])).toBe(0);
  });
  it('cada lugar tiene algo alcanzable en las primeras dos semanas', () => {
    for (const slot of SLOTS) expect(ACCESSORIES.some((a) => a.slot === slot && a.n <= 14), slot).toBe(true);
  });
});
