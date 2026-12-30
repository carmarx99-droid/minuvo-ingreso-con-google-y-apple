import type { Ambient, Scene } from './light.ts';
import type { PostcardId } from './missions.ts';
import type { ModulePrefs } from './modules.ts';
import type { CompanionLook, Tint } from './wardrobe.ts';

export type UUID = string;
/** "2026-12-25", en la zona horaria de la persona. */
export type LocalDate = string;
/** "19:05", en 24 horas y en la zona de la persona. */
export type LocalTime = string;
/** ISO 8601 en UTC. */
export type Instant = string;
export type Energy = 'low' | 'medium' | 'high';
export type DoneLevel = 'micro' | 'full';

/** Los nombres coinciden con las columnas SQL: no hay capa de traducción. */
export interface Synced {
  id: UUID;
  user_id: UUID;
  created_at: Instant;
  updated_at: Instant;
  deleted_at: Instant | null;
  /** 0 = aún no llega al servidor. */
  rev: number;
}

/** Cómo se ve la app: con la mascota en versión serena, o solo texto. */
export type Style = 'companion' | 'text';

export interface Profile extends Synced {
  timezone: string;
  locale: string;
  readable_mode: boolean;
  style: Style;
  ambient: Ambient;
  scene: Scene;
  companion: CompanionLook;
  modules: ModulePrefs;
  /** Desde qué hora se ofrece el cierre del día. */
  closing_from: LocalTime;
  /** Día de la revisión semanal; 0 = domingo. */
  review_day: number;
  /** null: las de siempre. */
  review_questions: ReviewQuestion[] | null;
}

export interface Area extends Synced {
  name: string;
  color: string | null;
  position: number;
}

export interface System extends Synced {
  area_id: UUID | null;
  name: string;
  cue: string | null;
  position: number;
  paused_at: Instant | null;
}

interface ItemBase extends Synced {
  system_id: UUID | null;
  title: string;
  micro_action: string;
  micro_seconds: number;
  /** La energía que pide la versión completa. */
  energy_level: Energy;
  target_value: number | null;
  unit: string | null;
  position: number;
  paused_at: Instant | null;
}

/** Desde qué día rige una programación. Un cambio no reescribe el pasado. */
export interface ScheduleStep {
  from: LocalDate;
  /** 0 = domingo. null = cuando quieras: se ofrece, pero nunca cuenta como fallo. */
  weekdays: number[] | null;
  paused: boolean;
}

export interface Habit extends ItemBase {
  kind: 'habit';
  weekdays: number[] | null;
  due_on: null;
  /** Ordenado por fecha. Se cambia solo con `changeSchedule`. */
  history: ScheduleStep[];
  /** En quién se convierte al hacerlo: «alguien que lee». Lo escribe la persona. */
  identity: string | null;
}

export interface Task extends ItemBase {
  kind: 'task';
  weekdays: null;
  due_on: LocalDate | null;
  identity: null;
}

export type Item = Habit | Task;

export interface ItemLog extends Synced {
  item_id: UUID;
  local_date: LocalDate;
  level: DoneLevel;
  value: number | null;
}

export interface DayState extends Synced {
  local_date: LocalDate;
  /** La de la mañana: decide cuántas acciones se ven. */
  energy: Energy | null;
  /** 1 a 5, al cerrar el día. */
  mood: number | null;
  /** Descanso elegido: ese día no cuenta como fallo. */
  rested: boolean;
  /** La tarea más importante de ese día. */
  mission_id: UUID | null;
  /** 1 a 5: cómo terminó. No reemplaza a `energy`. */
  closing_energy: number | null;
  good_things: string[];
  closed_at: Instant | null;
}

/** Pendientes e ideas: algo anotado que todavía no es tarea ni hábito. */
export interface Note extends Synced {
  text: string;
}

export interface RoutineStep {
  title: string;
  minutes: number;
  /** El hábito que se marca al terminar el paso. */
  item_id: UUID | null;
}
export interface Routine extends Synced {
  name: string;
  steps: RoutineStep[];
  position: number;
  /** De qué ejemplo salió; null si la creó la persona. */
  template: string | null;
}

/** Una sesión terminada. `title` queda como estaba ese día, aunque después cambie el hábito. */
export interface FocusSession extends Synced {
  kind: 'timer' | 'breathe' | 'routine';
  title: string | null;
  item_id: UUID | null;
  local_date: LocalDate;
  started_at: Instant;
  ended_at: Instant;
  planned_seconds: number;
  done_seconds: number;
  strict: boolean;
  /** Se salió en modo estricto. Los minutos cuentan igual. */
  dried: boolean;
}

export interface PathStep {
  /** No cambia al editar ni al mover: así se conserva lo hecho. */
  id: string;
  title: string;
  /** Qué hacer y por qué. Pueden quedar vacíos. */
  action: string;
  why: string;
}
export interface Path extends Synced {
  name: string;
  note: string;
  color: Tint;
  steps: PathStep[];
  started_on: LocalDate | null;
  position: number;
  /** De qué ejemplo salió; null si lo creó la persona. */
  template: string | null;
  /** La nota de su flor en el jardín. Los caminos anteriores no la traen. */
  memory?: string;
}
export interface PathStepDone extends Synced {
  path_id: UUID;
  step_id: string;
  local_date: LocalDate;
}

export type CardAnswer = 'again' | 'hard' | 'good';
export interface Card extends Synced {
  front: string;
  back: string;
  topic: string | null;
  /** Cuántas veces seguidas la supo, de 0 a 5. */
  box: number;
  due_on: LocalDate;
}
/** Una por tarjeta y día, con la primera respuesta. */
export interface CardReview extends Synced {
  card_id: UUID;
  local_date: LocalDate;
  answer: CardAnswer;
}

export interface Postcard extends Synced {
  postcard: PostcardId;
  /** La primera es cuando llegó; las demás, cuando volvió a pasar por ahí. */
  dates: LocalDate[];
  seen: boolean;
}

/** Algo que pasa un día: un examen, un viaje, un cumpleaños. No es algo por hacer. */
export interface DateMark extends Synced {
  title: string;
  on_date: LocalDate;
  at_time: LocalTime | null;
  /** Vuelve cada año. */
  yearly: boolean;
}

export interface GoalStep {
  id: string;
  title: string;
  done_on: LocalDate | null;
}
export interface Goal extends Synced {
  name: string;
  why: string;
  /** El número al que quiere llegar; null si avanza solo por pasos. */
  target: number | null;
  unit: string;
  /** Lo sumado a mano. Lo del hábito se cuenta aparte, desde sus marcas. */
  amount: number;
  /** Cada vez que se hace este hábito, la meta suma uno. */
  habit_id: UUID | null;
  /** Desde qué día suma el hábito; null: desde siempre. */
  counts_from: LocalDate | null;
  steps: GoalStep[];
  due_on: LocalDate | null;
  /** Lo dice la persona; nunca se marca sola. */
  achieved_on: LocalDate | null;
  position: number;
}

export interface ReviewQuestion {
  /** No cambia al editar el texto: así la respuesta de una semana llega a la siguiente. */
  id: string;
  text: string;
}
/** Una por semana. Guarda la pregunta como estaba ese día. */
export interface WeeklyReview extends Synced {
  /** El lunes de esa semana. */
  week: LocalDate;
  answers: { id: string; question: string; text: string }[];
  closed_at: Instant | null;
}

/** Lo que hay que mostrar para marcarlo: una foto del momento, o el código pegado donde se hace. */
export type Proof = 'photo' | 'code';
/** Un hábito como quedó en la firma. */
export interface SignedHabit {
  id: UUID;
  title: string;
  /** 0 = domingo. Los demás días descansa. */
  weekdays: number[];
  /** Sin esto, se marca con un toque. */
  proof?: Proof;
}
/** Un reto del Modo Estricto. Cómo va no se guarda: sale de las marcas (`strict.ts`). Uno cancelado antes de empezar queda quitado. */
export interface Commitment extends Synced {
  starts_on: LocalDate;
  days: number;
  /** La zona donde se firmó. */
  time_zone: string;
  habits: SignedHabit[];
  /** Escribió la frase para salir. null: sigue. */
  quit_asked_at: Instant | null;
  /** Ya vio el resultado y volvió a la app de siempre. */
  closed_at: Instant | null;
}
