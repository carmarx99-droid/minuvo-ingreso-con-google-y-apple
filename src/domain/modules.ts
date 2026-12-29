/** Pestañas en el orden de la barra. */
export const TABS = ['today', 'focus', 'grow', 'progress', 'more'] as const;
export type TabId = (typeof TABS)[number];
export const LEVELS = ['minimal', 'essential', 'full'] as const;
export type Level = (typeof LEVELS)[number];

interface Module {
  id: string;
  tab: TabId;
  /** Viene encendido en «Esencial». */
  essential?: true;
  /** Ya existe. Los demás llegan con su hito y no se muestran antes. */
  built?: true;
}
/** El `id` se guarda en el perfil: no renombrarlo. */
export const MODULES = [
  { id: 'coach', tab: 'today', essential: true, built: true },
  { id: 'mission', tab: 'today', essential: true, built: true },
  { id: 'closing', tab: 'today', essential: true, built: true },
  { id: 'inbox', tab: 'today', essential: true, built: true },
  { id: 'timer', tab: 'focus', essential: true, built: true },
  { id: 'breathe', tab: 'focus', essential: true, built: true },
  { id: 'routines', tab: 'focus', built: true },
  { id: 'greenhouse', tab: 'focus', built: true },
  { id: 'paths', tab: 'grow', essential: true, built: true },
  { id: 'recap', tab: 'grow', essential: true, built: true },
  { id: 'review', tab: 'grow', built: true },
  { id: 'postcards', tab: 'grow', built: true },
  { id: 'week', tab: 'progress', essential: true, built: true },
  { id: 'pixels', tab: 'progress', essential: true, built: true },
  { id: 'simulator', tab: 'progress', essential: true, built: true },
  { id: 'patterns', tab: 'progress', built: true },
  { id: 'rhythm', tab: 'progress', built: true },
  { id: 'identity', tab: 'progress', built: true },
  { id: 'calendar', tab: 'more', built: true },
  { id: 'goals', tab: 'more', built: true },
  { id: 'weekly', tab: 'more', built: true },
  { id: 'systems', tab: 'more', built: true },
  { id: 'connectors', tab: 'more', built: true },
] as const satisfies readonly Module[];
export type ModuleId = (typeof MODULES)[number]['id'];
/** Los que ya existen: cada uno necesita nombre y descripción en `es.ts`. */
export type BuiltId = Extract<(typeof MODULES)[number], { built: true }>['id'];

/**
 * Se guarda el nivel y lo que la persona cambió a mano, no la lista final:
 * así un módulo nuevo entra solo a quien eligió un nivel que lo incluye.
 */
export interface ModulePrefs {
  level: Level;
  changes: Partial<Record<ModuleId, boolean>>;
}
export const DEFAULT_MODULES: ModulePrefs = { level: 'essential', changes: {} };

const all: readonly Module[] = MODULES;
export const BUILT = MODULES.filter((m) => 'built' in m);
const inLevel = (m: Module, level: Level) => level === 'full' || (level === 'essential' && m.essential === true);

export function activeModules({ level, changes }: ModulePrefs): ReadonlySet<ModuleId> {
  return new Set(BUILT.filter((m) => changes[m.id] ?? inLevel(m, level)).map((m) => m.id));
}

/** null: a la medida, no coincide con ningún nivel. */
export function levelOf(prefs: ModulePrefs): Level | null {
  const now = activeModules(prefs);
  const same = (level: Level) => BUILT.every((m) => now.has(m.id) === inLevel(m, level));
  return same(prefs.level) ? prefs.level : (LEVELS.find(same) ?? null);
}

/** Apagar no borra nada: solo deja de mostrarse. */
export function toggleModule(prefs: ModulePrefs, id: ModuleId): ModulePrefs {
  const on = !activeModules(prefs).has(id);
  const { [id]: _, ...rest } = prefs.changes;
  const byLevel = inLevel(all.find((m) => m.id === id)!, prefs.level);
  return { ...prefs, changes: on === byLevel ? rest : { ...rest, [id]: on } };
}

/** Hoy y Más siempre están; las otras, si tienen algo. Sin ningún módulo no hay barra. `preview`: Progreso se asoma aunque sea de Plus. */
export function visibleTabs(active: ReadonlySet<ModuleId>, preview = false): TabId[] {
  if (active.size === 0) return [];
  return TABS.filter((tab) => tab === 'today' || tab === 'more' || (preview && tab === 'progress') || MODULES.some((m) => m.tab === tab && active.has(m.id)));
}

/** Al activarse Plus se abre todo, respetando lo que la persona había apagado. */
export const openAll = (prefs: ModulePrefs): ModulePrefs =>
  ({ level: 'full', changes: Object.fromEntries(Object.entries(prefs.changes).filter(([, on]) => on === false)) });

/** Tolera un perfil viejo o uno guardado por una versión más nueva. */
export function readModules(raw: unknown): ModulePrefs {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as { level?: unknown; changes?: unknown };
  const changes = Object.entries((typeof r.changes === 'object' && r.changes) || {})
    .filter(([id, on]) => typeof on === 'boolean' && all.some((m) => m.id === id));
  return { level: LEVELS.find((l) => l === r.level) ?? 'essential', changes: Object.fromEntries(changes) };
}
