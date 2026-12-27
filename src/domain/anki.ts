import type { Card } from './model.ts';

/** Los mismos topes que al escribir una tarjeta a mano. */
export const FRONT_MAX = 300;
export const BACK_MAX = 500;
export const TOPIC_MAX = 40;
/** Por archivo. Más no caben en una vida de tandas de 20. */
export const IMPORT_MAX = 5000;

export interface NewCard {
  front: string;
  back: string;
  topic: string | null;
}
const NAMED: Record<string, string> = { tab: '\t', comma: ',', semicolon: ';', pipe: '|', colon: ':', space: ' ' };
/** Un `=` parte la línea solo la primera vez: «a = b = c» es «a» y «b = c». */
const EQUALS = '=';

/** Filas con campos entre comillas, que pueden llevar saltos de línea y comillas dobles repetidas. */
function table(text: string, separator: string): string[][] {
  if (separator === EQUALS)
    return text.split('\n').map((line) => {
      const cut = line.indexOf(EQUALS);
      return cut < 0 ? [line] : [line.slice(0, cut), line.slice(cut + 1)];
    });
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const letter = text[i]!;
    if (quoted) {
      if (letter !== '"') field += letter;
      else if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
    } else if (letter === '"' && field.trim() === '') { quoted = true; field = ''; }
    else if (letter === separator) { row.push(field); field = ''; }
    else if (letter === '\n') { rows.push([...row, field]); row = []; field = ''; }
    else field += letter;
  }
  return [...rows, [...row, field]];
}
const blank = (row: string[]) => row.every((f) => !f.trim());

/** El separador que parte más filas en dos o más, con el mismo número de campos. En empate, el primero. */
function guess(text: string): string {
  const sample = text.split('\n').slice(0, 200).join('\n');
  let best = { separator: '\t', share: 0 };
  for (const separator of ['\t', EQUALS, ';', ',', '|']) {
    const rows = table(sample, separator).filter((r) => !blank(r));
    const sizes = new Map<number, number>();
    for (const r of rows) if (r.length > 1 && r[0]!.trim() && r.slice(1).some((f) => f.trim())) sizes.set(r.length, (sizes.get(r.length) ?? 0) + 1);
    const share = Math.max(0, ...sizes.values()) / Math.max(1, rows.length);
    if (share > best.share + 0.01) best = { separator, share };
  }
  return best.separator;
}

const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", iquest: '¿', iexcl: '¡' };
/** «&eacute;», «&ntilde;»: la letra y su acento. */
const ACCENTS: Record<string, string> = { acute: '\u0301', grave: '\u0300', circ: '\u0302', tilde: '\u0303', uml: '\u0308', cedil: '\u0327' };
const named = (name: string): string | null => {
  const accent = /^([a-z])(acute|grave|circ|tilde|uml|cedil)$/i.exec(name);
  return accent ? `${accent[1]}${ACCENTS[accent[2]!.toLowerCase()]}`.normalize('NFC') : (ENTITIES[name.toLowerCase()] ?? null);
};
const letterOf = (code: number) => (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '');
/** Anki guarda HTML; aquí todo es texto. Los sonidos y las imágenes no se traen. */
const plain = (raw: string, html: boolean): string => {
  const text = raw.replace(/\[sound:[^\]]*\]/g, '');
  if (!html) return text;
  return text
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(div|p|li|tr|h\d)>/gi, '\n').replace(/<\/?[a-z!][^>]*>/gi, '')
    .replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (all, dec?: string, hex?: string, name?: string) =>
      (dec ? letterOf(Number(dec)) : hex ? letterOf(parseInt(hex, 16)) : (named(name!) ?? all)));
};
const tidy = (text: string) => text.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{2,}/g, '\n').trim();
/** «idiomas::inglés_básico otra» → «inglés básico» */
const topicOf = (tag: string | undefined, deck: string | undefined): string | null => {
  const last = (tag?.trim().split(/\s+/)[0] || deck?.trim() || '').split('::').at(-1)!.replaceAll('_', ' ').trim();
  return last ? last.slice(0, TOPIC_MAX).trim() : null;
};

/**
 * Lee lo que Anki exporta como «Notas en texto sin formato», un CSV o una lista «frase = significado».
 * El primer campo con texto es el frente y el siguiente, el reverso; los demás no se usan.
 */
export function readAnki(raw: string): { cards: NewCard[]; skipped: number } {
  let text = raw.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const head = new Map<string, string>();
  for (let line; (line = /^#([a-z ]+):([^\n]*)(?:\n|$)/i.exec(text));) {
    head.set(line[1]!.trim().toLowerCase(), line[2]!);
    text = text.slice(line[0].length);
  }
  const given = head.get('separator');
  const separator = given === undefined ? guess(text) : (NAMED[given.trim().toLowerCase()] ?? (given[0] || '\t'));
  const html = head.has('html') ? head.get('html')!.trim() === 'true' : /<(br|div|b|i|u|span|p|img)\b[^>]*>|&(nbsp|amp|lt|gt|quot);/i.test(text);
  const column = (name: string) => Number(head.get(`${name} column`) ?? 0) - 1;
  const [tags, deck] = [column('tags'), column('deck')];
  const other = new Set([tags, deck, column('notetype'), column('guid')]);

  const cards: NewCard[] = [];
  let skipped = 0;
  for (const row of table(text, separator)) {
    if (blank(row)) continue;
    const [front, back] = row.filter((_, i) => !other.has(i)).map((f) => tidy(plain(f, html))).filter(Boolean);
    if (!front || !back || cards.length >= IMPORT_MAX) skipped++;
    else cards.push({ front: front.slice(0, FRONT_MAX).trim(), back: back.slice(0, BACK_MAX).trim(), topic: topicOf(row[tags], row[deck]) });
  }
  return { cards, skipped };
}

const quote = (text: string) => (/["\t\n]|^#|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
/** Texto con tabuladores y las cabeceras de Anki: se importa sin elegir nada. El tema viaja como etiqueta. */
export const toAnki = (cards: readonly Pick<Card, 'front' | 'back' | 'topic'>[]): string =>
  ['#separator:tab', '#html:false', '#tags column:3', ...cards.map((c) => [c.front, c.back, (c.topic ?? '').trim().replace(/\s+/g, '_')].map(quote).join('\t'))].join('\n') + '\n';
