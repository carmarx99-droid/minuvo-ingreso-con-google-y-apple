import { APP_NAME } from '../config/brand.ts';
import type { StrictRule, Verdict } from '../domain/index.ts';

/**
 * Los textos del Modo Estricto. Viven aparte porque es el único lugar de la app que dice «fallaste»:
 * la persona lo pidió y lo firmó. Se juzga el día, nunca a la persona. Sin burla, sin exclamaciones.
 */
const days = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
/** «3 h 40 min», «12 min», «menos de 1 min». El número no se separa de su unidad. */
export const leftText = (ms: number): string => {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return 'menos de 1\u00a0min';
  const h = Math.floor(min / 60);
  return [h > 0 && `${h}\u00a0h`, min % 60 > 0 && `${min % 60}\u00a0min`].filter(Boolean).join(' ');
};
const list = (titles: readonly string[], most = 2) =>
  titles.length > most ? `${titles.slice(0, most).join(', ')} y ${titles.length - most} más` : titles.join(' y ');

export const estricto = {
  name: 'Modo Estricto',
  /** En Más. */
  row: { trial: '7 días gratis', plus: 'Plus', soon: 'Empieza mañana' },
  soon: (n: number) => `Mañana empieza tu reto de ${days(n)}`,
  tabs: { record: 'Registro' },

  sign: {
    intro: 'Un compromiso con fecha de cierre. Cada día se cumple o se falla. No hay descansos.',
    steps: ['Duración', 'Qué entra', 'Más exigente', 'Firma'],
    at: (n: number) => `Paso ${n} de 4`,
    harder: 'Opcional. Elige qué pide cada hábito para poder marcarlo.',
    term: days,
    trial: 'Prueba gratis. Una sola vez.',
    trialUsed: 'Ya usaste tu prueba gratis. Con Plus firmas retos de 7, 30, 60 o 90 días cuando quieras.',
    plus: 'Con Plus',
    seePlus: 'Ver Plus',
    next: 'Continuar',
    back: 'Atrás',
    which: 'Marca los hábitos que entran y sus días. En los días sin marcar descansas.',
    out: 'Los que no entren quedan en pausa hasta el final y después vuelven solos.',
    none: 'Todavía no tienes hábitos. Agrega uno en Hoy y vuelve.',
    noDays: 'Elige al menos un día.',
    needOne: 'Marca al menos un hábito para seguir.',
    tasks: 'Las tareas con fecha también cuentan, el día que les toca.',
    summary: (n: number, from: string, to: string) => `${days(n)}. Del ${from} al ${to}.`,
    rules: [
      'Empieza mañana a las 12:00 a. m.',
      'Un día se cumple si haces todo lo programado antes de las 12:00 a. m. Si falta algo, el día queda fallado.',
      'Lo programado para hoy no se mueve, no se borra y no cuenta si lo haces después.',
      'No puedes quitar, pausar ni reducir hábitos. Agregar, sí.',
      'Una vez cada 14 días puedes usar un día de emergencia: ese día cuenta la versión corta.',
      'Cada noche dejas listo el día siguiente antes de seguir.',
      'Para salir antes escribes una frase y esperas 24 horas. Queda como abandonado.',
    ],
    warn: 'No lo uses para comida, peso, medicinas ni si tienes una enfermedad. Para eso, habla con un profesional de salud.',
    /** Solo si se eligieron. */
    proofRule: 'Lo que pide prueba se marca solo con su foto o su código, el mismo día.',
    witnessRule: 'Cada día fallado se lo cuentas a tu testigo.',
    witness: 'Con testigo',
    witnessNote: 'Si fallas un día, la app te pide enviarle este mensaje a alguien. Lo envías tú, a quien quieras.',
    message: 'Tu mensaje',
    messageUsual: 'Ayer no cumplí mi reto. Hoy sí.',
    noAccount: 'No tienes cuenta. Si borras la app o cambias de teléfono, el reto se pierde.',
    hold: 'Mantén presionado 3 segundos para firmar',
    holding: 'Sigue presionando',
    signed: 'Firmado. Empieza mañana.',
  },
  /** La prueba para marcar. */
  proof: {
    label: 'Cómo se marca',
    kinds: { none: 'Un toque', photo: 'Con foto', code: 'Con código' },
    notes: {
      photo: 'Tomas una foto en el momento. Se queda en este teléfono y nadie la revisa: la ves tú, en Registro.',
      code: 'Imprimes un código y lo pegas donde lo haces. Para marcar, le tomas una foto.',
    },
    asks: { photo: 'Pide foto', code: 'Pide su código' },
    camera: 'Foto de la prueba',
    save: 'Guardar código',
    saveOf: (title: string) => `de ${title}`,
    saved: 'Código guardado. Imprímelo y pégalo donde lo haces.',
    paste: 'Pégalo donde lo haces',
    old: 'Esa foto no es de ahora. Toma una nueva.',
    unread: 'No se ve un código en la foto. Acércate y toma otra.',
    other: (title: string) => `Ese código no es el de ${title}.`,
    failed: 'No se pudo usar la foto. Toma otra.',
    of: (title: string) => `Prueba de ${title}`,
  },
  emergency: {
    title: 'Día de emergencia',
    note: 'Hoy contaría la versión corta de cada cosa, sin prueba. Tienes uno cada 14 días.',
    ask: 'Usar mi día de emergencia',
    sure: (next: string) => `Se gasta al marcar la primera cosa. El siguiente sería el ${next}.`,
    use: 'Usarlo hoy',
    no: 'No usarlo',
    on: 'Hoy cuenta la versión corta.',
    next: (day: string) => `El próximo día de emergencia es el ${day}.`,
  },
  tidy: {
    title: 'Deja listo mañana',
    note: 'Marca lo que ya dejaste a la mano. Después sigue tu lista de hoy.',
    done: 'Mañana quedó listo.',
  },
  witness: {
    title: 'Cuéntaselo a tu testigo',
    send: 'Enviar mensaje',
    sent: 'Mensaje enviado',
    copied: 'Mensaje copiado. Pégalo en el chat de tu testigo.',
  },
  waiting: {
    title: (n: number) => `${days(n)}, desde mañana`,
    note: 'Hasta las 12:00 a. m. puedes cancelarlo sin que quede registro.',
    cancel: 'Cancelar el reto',
    cancelled: 'Reto cancelado. No queda registro.',
  },
  past: {
    title: 'Retos anteriores',
    done: (n: number) => `Terminado. ${days(n)}`,
    quit: (at: number, n: number) => `Abandonado. Día ${at} de ${n}`,
    note: (kept: number, failed: number) => `${kept === 1 ? '1 cumplido' : `${kept} cumplidos`}, ${failed === 1 ? '1 fallado' : `${failed} fallados`}`,
  },

  day: (n: number, all: number) => `Día ${n} de ${all}`,
  today: {
    closes: (left: string) => `Cierra en ${left}`,
    count: (done: number, all: number) => `${done} de ${all}`,
    kept: (all: number) => `Día cumplido. ${all} de ${all}.`,
    missing: (n: number) => (n === 1 ? 'Falta 1.' : `Faltan ${n}.`),
    pending: (titles: readonly string[], left: string) => `Pendiente: ${list(titles)}. Cierra en ${left}.`,
    free: 'Hoy no hay nada programado. No suma ni resta.',
    list: 'Programado para hoy',
    other: 'No cuentan para el día',
    from: (day: string) => `Era del ${day}. Ese día quedó fallado.`,
    before: (day: string) => `Era del ${day}, antes del reto.`,
    noDate: 'Sin fecha',
    any: 'Sin días fijos',
    yesterday: (verdict: Verdict, done: number, all: number) =>
      verdict === 'kept' ? `Ayer: cumplido. ${all} de ${all}.` : verdict === 'failed' ? `Ayer fallaste. ${done} de ${all}.` : 'Ayer: sin compromiso.',
    away: (day: string, failed: number) => `Último registro: ${day}. ${failed === 1 ? '1 día fallado' : `${failed} días fallados`}.`,
  },

  record: {
    verdicts: { kept: 'Cumplido', failed: 'Fallado', free: 'Sin compromiso' } satisfies Record<Verdict, string>,
    kept: 'Cumplidos', failed: 'Fallados', free: 'Sin compromiso',
    share: 'Ejecución',
    shareNote: 'Lo hecho de lo programado, solo en días cerrados.',
    percent: (n: number | null) => (n === null ? 'Sin datos' : `${n}\u00a0%`),
    grid: 'Días del reto',
    now: 'En curso',
    ahead: 'Por venir',
    result: (verdict: Verdict, done: number, all: number) =>
      verdict === 'kept' ? `Cumplido. ${all} de ${all}.` : verdict === 'failed' ? `Fallaste. ${done} de ${all}.` : 'Sin compromiso. No había nada programado.',
    done: 'Hecho', missed: 'No hecho', short: 'Versión corta',
    emergency: 'Fue tu día de emergencia.',
    late: (day: string) => `Hecha tarde, el ${day}`,
    open: 'El día sigue abierto.',
    start: 'El registro empieza cuando cierre el primer día.',
  },

  pact: {
    row: 'Compromiso',
    signed: (day: string) => `Firmado el ${day}`,
    range: (from: string, to: string) => `Del ${from} al ${to}`,
    habits: 'Lo que firmaste',
    every: 'Todos los días',
    rules: 'Reglas',
    quit: 'Salir del reto',
    quitNote: 'Escribe la frase y espera 24 horas. Mientras tanto los días siguen contando y puedes desistir.',
    phrase: 'Rompo mi compromiso',
    field: 'Escribe la frase',
    wrong: 'Escríbela completa, tal como está arriba.',
    ask: 'Pedir la salida',
    asked: (left: string) => `El reto termina en ${left}`,
    askedNote: 'Los días siguen contando hasta entonces. Queda como abandonado.',
    keep: 'Sigo',
    kept: 'El reto sigue',
  },

  over: {
    done: (n: number) => `Terminado. ${days(n)}`,
    quit: (at: number, n: number) => `Abandonado. Día ${at} de ${n}`,
    share: 'Compartir el resultado',
    saved: 'Imagen guardada',
    again: 'Firmar otro reto',
    back: `Volver a ${APP_NAME}`,
    backNote: 'Tus hábitos vuelven a su horario de siempre.',
    trial: 'Fue tu prueba gratis. Con Plus firmas retos de 7, 30, 60 o 90 días cuando quieras.',
    won: 'Al volver te espera',
    again7: 'Ya tenías lo que da este reto. Los más largos dan otra cosa.',
    short: (share: number, min: number) => `Sin premio esta vez: se cumplió el ${share} % de los días y hacía falta el ${min} %. Lo hecho queda en tu registro.`,
  },

  /** Lo que deja terminar un reto. Se muestra antes de firmar, en Plus, al terminar y en el guardarropa. */
  prizes: {
    title: 'Lo que te espera al terminarlo',
    wear: 'Accesorio único',
    thing: 'Objeto único',
    have: 'Ya lo tienes',
    grows: {
      1: [(name: string) => `${name} crece`, 'Hojas más grandes y pies'],
      2: [(name: string) => `${name} crece a tamaño mediano`, 'Con brazos y ramas nuevas'],
      3: [(name: string) => `${name} crece a su tamaño máximo`, 'Con su propio árbol'],
    } as const,
    rule: (min: number) => `Se ganan al llegar al último día con al menos el ${min} % de los días cumplidos. No se consiguen de otra forma y se quedan contigo.`,
    /** En pleno reto, cuando ya no alcanza ni cumpliendo todo lo que falta. */
    out: (min: number) => `Este reto ya no llega al ${min} % de los días cumplidos que piden los premios. Sigue hasta el final y queda en tu registro.`,
    plan: 'Retos que hacen crecer a tu Brote',
    planText: 'Retos con premios únicos',
    planNote: 'Con el Modo Estricto firmas un reto. Al terminarlo ganas lo que no se consigue de otra forma.',
    sign: 'Ver los retos',
    wardrobe: 'Solo en el Modo Estricto',
    goal: days,
    /** La hoja que se abre al volver. */
    grown: (name: string) => `${name} creció`,
    won: 'Premio nuevo',
    grew: (name: string, now: number) =>
      now === 3 ? `Terminaste tu reto y ${name} llegó a su tamaño máximo.` : now === 2 ? `Terminaste tu reto y ${name} ahora tiene brazos y ramas nuevas.` : `Terminaste tu reto y ${name} ahora tiene pies y hojas más grandes.`,
    kept: 'Terminaste tu reto. Esto no se consigue de otra forma.',
    put: 'Ponérselo',
    share: 'Compartir',
    ready: 'Listo',
    saved: 'Imagen guardada',
    shareKicker: 'Modo Estricto',
    shareBig: (n: number) => `Terminé ${days(n)}`,
    shareLine: 'Y así creció conmigo.',
    shareLineSmall: 'Y me gané esto.',
    shareKept: 'cumplidos', shareDays: 'días',
  },

  item: {
    add: 'Agregar', edit: 'Tarea', habit: 'Hábito',
    task: 'Tarea',
    kind: 'Qué es',
    name: 'Qué vas a hacer', nameMissing: 'Escribe qué vas a hacer.',
    due: 'Para cuándo',
    days: 'Qué días',
    daysMissing: 'Elige al menos un día.',
    dueToday: 'Cuenta hoy. Después de guardarla ya no se mueve.',
    dueLater: 'Cuenta ese día. Puedes moverla hasta el día anterior.',
    dueNone: 'Sin fecha no cuenta para ningún día.',
    fromTomorrow: 'Cuenta desde mañana. Después no se puede quitar hasta el final.',
    locked: 'Su día ya llegó. No se mueve ni se cambia.',
    remove: 'Quitar',
    removeCounts: 'Si la quitas, sigue contando como no hecha.',
    habitLocked: 'Está en tu compromiso. No se puede quitar, pausar ni cambiar hasta el final.',
  },

  more: {
    pact: 'Tu compromiso', mine: 'Lo tuyo', app: 'La app',
  },

  focus: {
    /** Al volver después de salirse. */
    gone: 'Saliste de la sesión',
    mine: 'Tu regla',
    who: 'Lo haces para ser',
    still: 'El tiempo sigue y tus minutos cuentan igual.',
    again: 'Volver al enfoque',
    held: 'Si lo levantas antes de tiempo, suena una alarma.',
    counted: 'Ese rato ya cuenta.',
    warn: 'Si sales ahora, la sesión termina aquí',
    note: 'Tus minutos cuentan igual.',
    now: 'Salir ya',
    out: 'Si sales más de 15 segundos, queda anotado.',
    left: 'Saliste de la app. El tiempo sigue y tus minutos cuentan igual.',
    outNote: 'Si sales o bloqueas el teléfono, queda anotado en la sesión',
    sleepy: 'Este teléfono no deja mantener la pantalla encendida.',
  },

  rules: {
    habit: 'Está en tu compromiso. No se cambia hasta el final.',
    arrived: 'Su día ya llegó. No se mueve ni se cambia.',
    past: 'Ese día no se puede cambiar.',
    rest: 'En el Modo Estricto no hay descansos ni se mueven tareas de hoy.',
    proof: 'Pide su prueba. Márcalo desde Hoy.',
    emergency: 'Ya usaste tu día de emergencia. Cuenta solo la versión completa.',
    signed: 'Ya firmaste el reto. Para cambiar esto, cancélalo en Más, Modo Estricto.',
  } satisfies Record<StrictRule | 'signed', string>,
};
