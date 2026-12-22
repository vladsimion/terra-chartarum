/** What a proposal can point at: an essay's headings or a map's fields (D34). */

const entities: Record<string, string> = {
  '&amp;': '&',
  '&#39;': "'",
  '&quot;': '"',
  '&nbsp;': ' ',
};
const clean = (text: string) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|#39|quot|nbsp);/g, (entity) => entities[entity])
    .replace(/\s+/g, ' ')
    .trim();

/** Headings in order: `<Section title>` and Markdown `##`/`###`, outside code. */
export function essayHeadings(body: string): string[] {
  const text = body.replace(/^```[\s\S]*?^```/gm, '');
  const found = [
    ...text.matchAll(/<Section\b[^>]*?\btitle=(?:"([^"]*)"|'([^']*)')|^#{2,3}\s+(.+?)\s*#*$/gm),
  ].map((match) => clean(match[1] ?? match[2] ?? match[3]));
  return [...new Set(found)].filter(Boolean);
}

/** A legacy essay's headings, from its embedded document; script templates left out. */
export function embedHeadings(html: string): string[] {
  const markup = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const found = [...markup.matchAll(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) =>
    clean(m[2]),
  );
  return [...new Set(found)].filter(Boolean);
}

/** An MDX essay's prose: no imports, comments or tags, so its words can be counted. */
export const essayProse = (body: string) =>
  body
    .replace(/^(?:import|export)\b.*$/gm, '')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/<[^>]*>/g, ' ');

export const embedProse = (html: string) =>
  html.replace(/<(script|style|head)\b[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, ' ');

/** Switches and links are changed from the console itself, not proposed. */
const NOT_TEXT = new Set([
  'id',
  'releaseAt',
  'withdrawn',
  'room',
  'secondaryRooms',
  'roomAnchor',
  'essaySlug',
  'relatedEssaySlugs',
]);

export const mapPassages = (record: Record<string, unknown>) =>
  Object.keys(record).filter((key) => !NOT_TEXT.has(key));
