import { addDays, weekdayOf } from './dates.ts';
import type { LocalDate, LocalTime } from './model.ts';

/**
 * Entiende lo que se escribe de corrido: «dentista viernes 3pm», «leer 15 min», «sin ganas».
 * Son reglas de este archivo: funciona sin internet, no usa IA y nada sale del teléfono.
 */
export type Capture =
  | { kind: 'date'; title: string; on: LocalDate; at: LocalTime | null; yearly: boolean }
  | { kind: 'task'; title: string; on: LocalDate | null }
  /** `full` conserva la duración y la hora, como se escribieron: es el nombre del hábito. */
  | { kind: 'habit'; title: string; full: string; weekdays: number[]; minutes: number | null }
  /** Dice cómo se siente, no algo por hacer. */
  | { kind: 'low'; calm: boolean };

export interface CaptureContext {
  today: LocalDate;
  time: LocalTime;
}

/** Sin tildes ni mayúsculas, letra por letra: las posiciones siguen siendo las del texto original. */
const plain = (text: string) => [...text].map((c) => {
  const base = c.normalize('NFD')[0]!.toLowerCase();
  return base.length === c.length ? base : c;
}).join('');

const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const day = `(?:${DAYS.map((d) => (d === 'sabado' || d === 'domingo' ? `${d}s?` : d)).join('|')})`;
const month = `(?:${MONTHS.map((m) => `${m}|${m.slice(0, 3)}`).join('|')}|setiembre)`;
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const NUMBERS: Record<string, number> = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30 };
const count = (text: string) => NUMBERS[text] ?? Number(text);
const number = `\\d{1,3}|${Object.keys(NUMBERS).join('|')}`;

const LOW = /^(?:hoy |ya )?(?:(?:estoy|me siento|ando|toy) (?:muy |super |tan |un poco |bastante |re )?(?:cansad|agotad|mal|triste|decaid|enferm|desmotivad|fundid|quemad|sin )|(?:cansad|agotad|desmotivad)[oa]?$|(?:no tengo|sin) (?:ganas|energia|fuerzas|animo)|no quiero (?:hacer )?nada|que pereza|tengo (?:pereza|flojera|sueño|sueno)|dia (?:dificil|malo|pesado))/;
const TENSE = /^(?:hoy |ya )?(?:(?:estoy|me siento|ando) (?:muy |super |tan |un poco |bastante |re )?(?:estresad|ansios|nervios|abrumad|agobiad|acelerad|tens)|(?:tengo|siento) (?:mucha |mucho |un poco de )?(?:ansiedad|estres|nervios))/;

/** Con lo que suele empezar algo que se hace una sola vez. */
const ONCE = /^(?:comprar|pagar|llamar|enviar|mandar|entregar|pedir|agendar|reservar|recoger|llevar|arreglar|renovar|sacar|devolver|cambiar|cancelar|confirmar|responder|contestar|imprimir|buscar|revisar|terminar|preparar|hacer|lavar|limpiar|ordenar|firmar|descargar|actualizar|inscribir(?:me)?|averiguar|preguntar|avisar|recordar(?:le)?|traer|vender|corregir|escribirle|visitar|cotizar|radicar)\b/;
/** Un verbo en infinitivo al principio: algo por hacer, no un evento. */
const VERB = /^[a-zñ]{2,}(?:ar|er|ir)(?:me|le|les|lo|la|los|las|se)?\b/;
const NOT_VERB = /^(?:mujer|taller|alquiler|lugar|hogar|celular|bar|mar|par|ayer|primer|tercer|super|poster|lider|placer|poder|cancer|martir|elixir|dolar|azucar|collar|militar|familiar|particular)\b/;
const isVerb = (text: string) => VERB.test(text) && !NOT_VERB.test(text);

const pad = (n: number) => String(n).padStart(2, '0');
const exists = (y: number, m: number, d: number) => {
  const at = new Date(Date.UTC(y, m - 1, d));
  return at.getUTCMonth() === m - 1 && at.getUTCDate() === d;
};

/** Lee y va tachando lo que ya entendió; lo que queda es el título. */
function reader(source: string) {
  let text = plain(source);
  const cut: [number, number][] = [];
  return {
    get text() { return text; },
    take(pattern: string): RegExpExecArray | null {
      const found = new RegExp(`(?<![\\p{L}\\d])(?:${pattern})(?![\\p{L}\\d])`, 'u').exec(text);
      if (!found) return null;
      cut.push([found.index, found.index + found[0].length]);
      text = text.slice(0, found.index) + ' '.repeat(found[0].length) + text.slice(found.index + found[0].length);
      return found;
    },
    title(): string {
      let rest = '';
      for (let i = 0; i < source.length; i++) rest += cut.some(([a, b]) => i >= a && i < b) ? '\u0000' : source[i]!;
      // Las palabras que unían la fecha con lo demás se quedan sin nada que unir.
      const joint = '(?:el|la|los|las|a|al|de|del|en|por|para|cada|y|este|esta|proximo|próximo|hasta|desde|que|,|-|:|\\.)';
      return rest.replace(new RegExp(`(?:(?<=^|[\\s\\u0000])${joint}\\s*)*\\u0000+[\\s\\u0000]*`, 'giu'), ' ').replace(/\s+/g, ' ')
        .replace(new RegExp(`^(?:${joint}\\s+)+`, 'iu'), '').replace(new RegExp(`(?:\\s+${joint})+$|[\\s,.:;-]+$`, 'iu'), '').trim();
    },
  };
}

type Clock = { hour: number; minute: number; half: string | undefined };
/** 3 de la tarde son las 15. Sin decirlo, de 1 a 6 se entiende la tarde: a esas horas de la madrugada casi nadie agenda. */
function toTime({ hour, minute, half }: Clock): LocalTime | null {
  if (hour > 23 || minute > 59) return null;
  const late = half !== undefined && /^p|tarde|noche/.test(half);
  const early = half !== undefined && /^a|manana|madrugada/.test(half);
  if ((late || early) && hour > 12) return late ? `${pad(hour)}:${pad(minute)}` : null;
  const h = late ? (hour % 12) + 12 : early ? hour % 12 : hour >= 1 && hour <= 6 ? hour + 12 : hour;
  return `${pad(h === 24 ? 0 : h)}:${pad(minute)}`;
}

function readTime(r: ReturnType<typeof reader>): LocalTime | null {
  const ampm = 'a ?\\.? ?m\\.?|p ?\\.? ?m\\.?';
  const part = 'de la (?:manana|tarde|noche|madrugada)|por la (?:manana|tarde|noche)|en la (?:manana|tarde|noche)';
  const tail = { ' y media': 30, ' y cuarto': 15 } as Record<string, number>;
  if (r.take('a(?:l)? medio ?dia')) return '12:00';
  if (r.take('a (?:la )?media ?noche')) return '00:00';
  // «15:30», «3:30 pm», «a las 3:30 de la tarde»
  let m = r.take(`(?:a (?:las|la) )?(\\d{1,2})[:.](\\d{2})(?: ?h(?:oras|rs?)?)?(?: ?(${ampm}|${part}))?`);
  if (m) return toTime({ hour: Number(m[1]), minute: Number(m[2]), half: m[3] ?? (Number(m[1]) < 7 && m[1]!.startsWith('0') ? 'am' : undefined) });
  // «3pm», «a las 3 y media de la tarde»
  m = r.take(`(?:a (?:las|la) )?(\\d{1,2})( y media| y cuarto)? ?(${ampm}|${part})`);
  if (m) return toTime({ hour: Number(m[1]), minute: tail[m[2] ?? ''] ?? 0, half: m[3] });
  // «a las 3», «a las tres y media», «15h»
  m = r.take(`a (?:las|la) (${number})( y media| y cuarto)?(?: (${part}))?(?: en punto)?`);
  if (m) return toTime({ hour: count(m[1]!), minute: tail[m[2] ?? ''] ?? 0, half: m[3] });
  m = r.take('(\\d{1,2}) ?h(?:rs?)?');
  return m ? toTime({ hour: Number(m[1]), minute: 0, half: 'am' }) ?? `${pad(Number(m[1]) % 24)}:00` : null;
}

function readDay(r: ReturnType<typeof reader>, { today, time }: CaptureContext, at: LocalTime | null): LocalDate | null {
  if (r.take('pasado manana')) return addDays(today, 2);
  if (r.take('hoy(?: mismo)?|est[ae] (?:noche|tarde)')) return today;
  if (r.take('(?<!(?:la|esta|de|por|en) )manana')) return addDays(today, 1);
  let m = r.take(`(?:en|dentro de) (${number}) (dias?|semanas?)`);
  if (m) return addDays(today, count(m[1]!) * (m[2]!.startsWith('s') ? 7 : 1));
  if (r.take('(?:la )?(?:proxima semana|semana (?:que viene|entrante))')) return addDays(today, ((8 - weekdayOf(today)) % 7) || 7);
  // «5 de enero», «5 ene 2027»
  m = r.take(`(?:el )?(?:${day} )?(\\d{1,2}|primero)(?: de)? (${month})(?:(?: de| del)? (\\d{4}))?`);
  let on = m && [m[1] === 'primero' ? 1 : Number(m[1]), MONTHS.findIndex((x) => x.startsWith(m![2]!.slice(0, 3) === 'set' ? 'sep' : m![2]!.slice(0, 3))) + 1, m[3] ? Number(m[3]) : null] as const;
  // «5/1», «05/01/2027»: primero el día, como se escribe aquí.
  if (!on) {
    m = r.take('(?:el )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?');
    on = m && [Number(m[1]), Number(m[2]), m[3] ? Number(m[3].padStart(4, '20')) : null];
  }
  if (on) {
    const [d, mo, y] = on;
    const year = y ?? Number(today.slice(0, 4));
    if (!exists(y ?? 2028, mo, d)) return null;
    const make = (n: number): LocalDate => `${n}-${pad(mo)}-${pad(exists(n, mo, d) ? d : 28)}`;
    return y !== null || make(year) >= today ? make(year) : make(year + 1);
  }
  m = r.take(`(?:el |este |esta )?(proximo )?(${day})(?: (proximo|que viene))?`);
  if (m) {
    const ahead = (DAYS.findIndex((d) => m![2]!.startsWith(d)) - weekdayOf(today) + 7) % 7;
    // El mismo día de hoy: hoy si la hora no ha pasado; si no, el de la otra semana.
    return addDays(today, ahead === 0 && !(at !== null && at > time && !m[1] && !m[3]) ? 7 : ahead);
  }
  m = r.take('el (?:dia )?(\\d{1,2})');
  if (m) {
    const d = Number(m[1]);
    if (d < 1 || d > 31) return null;
    for (let n = 0; n < 62; n++) if (Number(addDays(today, n).slice(8)) === d) return addDays(today, n);
  }
  return null;
}

/** «todos los días», «los lunes y miércoles», «entre semana». */
function readRepeat(r: ReturnType<typeof reader>): number[] | null {
  if (r.take('tod[oa]s l[oa]s (?:dias|noches|mananas|tardes)|cada (?:dia|noche|manana|tarde)|diariamente|a diario|diario(?= *$)')) return EVERY;
  if (r.take('entre semana|de lunes a viernes')) return [1, 2, 3, 4, 5];
  if (r.take('(?:todos )?los fines de semana|cada fin de semana')) return [0, 6];
  const m = r.take(`(?:todos los|los|cada) (${day}(?:(?:,| y|, y| e) (?:los |cada )?${day})*)`);
  if (!m) return null;
  return DAYS.flatMap((d, i) => (m[1]!.includes(d) ? [i] : []));
}

function readMinutes(r: ReturnType<typeof reader>): number | null {
  const m = r.take(`(?:por |durante )?(?:(media) hora|(${number}) ?(min(?:utos?|s)?|m|horas?|h)(?: y (media))?)`);
  if (!m) return null;
  if (m[1]) return 30;
  const n = count(m[2]!);
  const minutes = m[3]!.startsWith('h') ? n * 60 + (m[4] ? 30 : 0) : n;
  return minutes >= 1 && minutes <= 600 ? minutes : null;
}

/** null: no hay nada seguro que proponer; se escribe como siempre. */
export function readCapture(source: string, context: CaptureContext): Capture | null {
  const text = source.normalize('NFC').trim();
  if (!text) return null;
  const words = plain(text).replace(/[.!…]+$/, '');
  if (TENSE.test(words)) return { kind: 'low', calm: true };
  if (LOW.test(words)) return { kind: 'low', calm: false };

  const r = reader(text);
  const weekdays = readRepeat(r);
  const full = r.title();
  if (weekdays) {
    const minutes = readMinutes(r);
    readTime(r);
    const title = r.title();
    return title ? { kind: 'habit', title: name(title), full: name(full), weekdays, minutes } : null;
  }
  // «15 h» es una hora del día; «2 horas», cuánto dura. La duración escrita entera va primero.
  const minutes = /\b\d{1,3} ?(?:min|m\b|horas?\b)|media hora|hora y media/.test(r.text) ? readMinutes(r) : null;
  const at = readTime(r);
  const on = readDay(r, context, at) ?? (at === null ? null : at > context.time ? context.today : addDays(context.today, 1));
  const title = r.title();
  if (!title) return null;
  const yearly = /\b(?:cumple(?:anos)?|aniversario)\b/.test(words);
  if (on !== null) return at !== null || yearly || !isVerb(plain(title)) ? { kind: 'date', title: name(title), on, at, yearly } : { kind: 'task', title: name(title), on };
  if (minutes !== null) return { kind: 'habit', title: name(title), full: name(full), weekdays: EVERY, minutes };
  return ONCE.test(words) ? { kind: 'task', title: name(title), on: null } : null;
}
const name = (title: string) => title[0]!.toUpperCase() + title.slice(1);
