import { activeDates } from './companion.ts';
import { addDays } from './dates.ts';
import type { DayState, Item, ItemLog } from './model.ts';

/** Una prenda por lugar. */
export const SLOTS = ['head', 'face', 'neck', 'side'] as const;
export type Slot = (typeof SLOTS)[number];
export const TINTS = ['green', 'sky', 'lilac', 'rose', 'peach', 'honey'] as const;
export type Tint = (typeof TINTS)[number];

/** Lo que cuenta para ganar algo. Todo se acumula; nada exige días seguidos. */
export type Measure = 'actions' | 'days' | 'tasks' | 'habit' | 'rests' | 'returns';
export interface Accessory {
  id: string;
  slot: Slot;
  of: Measure;
  n: number;
  /** No se anuncia: mostrarla como meta invitaría a dejar la app unos días. */
  secret?: true;
}
/** El `id` se guarda: no renombrarlo. */
export const ACCESSORIES = [
  { id: 'scarf', slot: 'neck', of: 'actions', n: 1 },
  { id: 'cup', slot: 'side', of: 'rests', n: 1 },
  { id: 'beanie', slot: 'head', of: 'days', n: 3 },
  { id: 'glasses', slot: 'face', of: 'tasks', n: 3 },
  { id: 'cape', slot: 'neck', of: 'returns', n: 1, secret: true },
  { id: 'can', slot: 'side', of: 'days', n: 7 },
  { id: 'books', slot: 'side', of: 'actions', n: 15 },
  { id: 'bowtie', slot: 'neck', of: 'tasks', n: 10 },
  { id: 'straw', slot: 'head', of: 'days', n: 14 },
  { id: 'medal', slot: 'neck', of: 'habit', n: 21 },
  { id: 'shades', slot: 'face', of: 'actions', n: 40 },
  { id: 'crown', slot: 'head', of: 'days', n: 30 },
] as const satisfies readonly Accessory[];
export type AccessoryId = (typeof ACCESSORIES)[number]['id'];

/** Cómo viste la mascota. Va completa en `profiles.companion`. */
export interface CompanionLook {
  /** Vacío = el nombre de siempre. */
  name: string;
  tint: Tint;
  wearing: Partial<Record<Slot, AccessoryId>>;
  /** Lo ya recibido. Se conserva aunque después se quite una tarea o una marca. */
  earned: AccessoryId[];
}
export const DEFAULT_LOOK: CompanionLook = { name: '', tint: 'green', wearing: {}, earned: [] };
export const NAME_MAX = 20;

const known = (id: unknown): id is AccessoryId => ACCESSORIES.some((a) => a.id === id);

/** Tolera un perfil viejo o uno guardado por una versión más nueva. */
export function readLook(raw: unknown): CompanionLook {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof CompanionLook, unknown>>;
  const earned = Array.isArray(r.earned) ? r.earned.filter(known) : [];
  const worn = Object.values((typeof r.wearing === 'object' && r.wearing) || {}).filter(known);
  return {
    name: typeof r.name === 'string' ? r.name : '',
    tint: TINTS.find((t) => t === r.tint) ?? 'green',
    wearing: Object.fromEntries(ACCESSORIES.filter((a) => worn.includes(a.id)).map((a) => [a.slot, a.id])),
    earned: [...new Set(earned)],
  };
}

/** `items` incluye los quitados: borrar una tarea hecha no resta. */
export function measure(
  items: Pick<Item, 'id' | 'kind'>[],
  logs: Pick<ItemLog, 'item_id' | 'local_date' | 'deleted_at'>[],
  days: Pick<DayState, 'rested' | 'deleted_at'>[],
): Record<Measure, number> {
  const live = logs.filter((l) => l.deleted_at === null);
  const kind = new Map(items.map((i) => [i.id, i.kind]));
  const tasks = new Set<string>();
  const habits = new Map<string, number>();
  for (const { item_id } of live) {
    if (kind.get(item_id) === 'task') tasks.add(item_id);
    else habits.set(item_id, (habits.get(item_id) ?? 0) + 1);
  }
  const dates = [...activeDates(live)].sort();
  return {
    actions: live.length,
    days: dates.length,
    tasks: tasks.size,
    habit: Math.max(0, ...habits.values()),
    rests: days.filter((d) => d.rested && d.deleted_at === null).length,
    // Mismo criterio que `isBack`: dos días completos sin marcar nada.
    returns: dates.filter((d, i) => i > 0 && dates[i - 1]! < addDays(d, -2)).length,
  };
}

export type Piece = Accessory & {
  id: AccessoryId;
  /** Avance hacia la meta, sin pasar de ella. */
  have: number;
  owned: boolean;
  /** Ganado, pero la persona aún no abre el guardarropa. */
  fresh: boolean;
};

/** Primero lo ganado, en el orden de la lista; después lo que falta, desde lo más cercano. */
export function wardrobe(look: CompanionLook, totals: Record<Measure, number>): Piece[] {
  const pieces = ACCESSORIES.map((a): Piece => {
    const have = Math.min(totals[a.of], a.n);
    const received = look.earned.includes(a.id);
    return { ...a, have, owned: received || have === a.n, fresh: !received && have === a.n };
  });
  const left = (p: Piece) => p.n - p.have;
  return [
    ...pieces.filter((p) => p.owned),
    ...pieces.filter((p) => !p.owned).sort((a, b) => left(a) - left(b) || b.have / b.n - a.have / a.n),
  ];
}

/** Ponerse algo cambia lo que había en ese lugar; tocar lo puesto lo quita. */
export function toggleWear(look: CompanionLook, id: AccessoryId): CompanionLook['wearing'] {
  const { slot } = ACCESSORIES.find((a) => a.id === id)!;
  const { [slot]: now, ...rest } = look.wearing;
  return now === id ? rest : { ...rest, [slot]: id };
}
