/** Una parte del documento. Lleva una sola forma de contenido. */
export interface MarkdownPart {
  heading: string;
  facts?: readonly (readonly [name: string, value: string])[];
  list?: readonly string[];
  text?: string;
}

/** Solo lo que cambiaría el sentido: lo demás queda como lo escribió la persona. Las listas y los [[enlaces]] siguen sirviendo. */
const inline = (text: string) => text.replace(/[\\`*<]/g, '\\$&').replace(/(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '\\_');
const oneLine = (text: string) => inline(text.replace(/\s+/g, ' ').trim());
const start = (line: string) => {
  const bullet = /^(\s*)\\\*(\s)/.exec(line); // «* algo» es una lista, no un asterisco suelto
  if (bullet) return `${bullet[1]}-${bullet[2]}${line.slice(bullet[0].length)}`;
  return /^\s*(#{1,6}(\s|$)|([-=])\s*(\3\s*)*$|\|)/.test(line) ? line.replace(/\S/, '\\$&') : line;
};
/** Un salto de línea simple se conserva con dos espacios al final. */
const paragraphs = (text: string) =>
  text.replace(/\r\n?/g, '\n').trim().split(/\n{2,}/).map((p) => p.split('\n').map((line) => start(inline(line.trimEnd()))).join('  \n')).join('\n\n');

/** Un documento limpio para Notion u Obsidian. Las partes vacías no salen. */
export function toMarkdown(title: string, parts: readonly MarkdownPart[]): string {
  const blocks = parts.flatMap(({ heading, facts = [], list = [], text = '' }) => {
    const lines = [...facts.map(([name, value]) => `- **${oneLine(name)}:** ${oneLine(value)}`), ...list.filter((x) => x.trim()).map((x) => `- ${oneLine(x)}`)];
    const body = [lines.join('\n'), text.trim() && paragraphs(text)].filter(Boolean).join('\n\n');
    return body ? [`## ${oneLine(heading)}`, body] : [];
  });
  return [`# ${oneLine(title)}`, ...blocks].join('\n\n') + '\n';
}
