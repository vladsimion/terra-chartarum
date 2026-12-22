/**
 * The field editor (KAN-578 task 3.2): changes named top-level fields of a
 * record and nothing else.
 *
 * A record is a map or a programme (all YAML), an essay (`.md`/`.mdx`, YAML
 * front matter over a body) or a manifest (JSON). The edit works on lines, not
 * on a parsed document written back out, so untouched fields, comments and the
 * essay body keep their exact bytes. Every edit is then checked: the body must
 * be identical, every other field must parse to the same value, the edited
 * fields must parse to what was asked, and no comment may be lost. A failed
 * check throws; nothing is ever written on a guess.
 */
import { Lexer, parse } from 'yaml';
import type { Due, Withdrawal } from './model';

export type RecordKind = 'essay' | 'map' | 'manifest' | 'programme';

/** New values by field. `null` removes the field. */
export interface FieldEdits {
  releaseAt?: string;
  targetRelease?: null;
  withdrawn?: Withdrawal | null;
  /** Null only on a manifest: a written essay always has a room. */
  room?: string | null;
  roomAnchor?: boolean;
  essaySlug?: string;
  /**
   * Lists are edited as sets: entries that stay keep their place and their
   * lines, new ones go at the end. Inline (object) entries always stay.
   */
  secondaryRooms?: string[] | null;
  relatedEssaySlugs?: string[];
  bibliography?: string[];
  /** Essays: the place among all essays; a room page sorts by it (D39). */
  order?: number;
  /** Essays, or the manifest of a planned one (D24). */
  programme?: string | null;
  /** Manifests (JSON). */
  stage?: string;
  due?: Due | null;
  /** Programmes. */
  state?: string;
  restart_condition?: string | null;
  dossier?: string;
  jira_epic?: string;
}

type Key = keyof FieldEdits;

const LISTS = new Set<Key>(['secondaryRooms', 'relatedEssaySlugs', 'bibliography']);

/** Where a field goes when the record lacks it: after the first of these it has. */
const AFTER: Partial<Record<Key, string[]>> = {
  releaseAt: ['id'],
  targetRelease: ['releaseAt'],
  withdrawn: ['releaseAt'],
  room: ['releaseAt'],
  secondaryRooms: ['room'],
  roomAnchor: ['secondaryRooms', 'room'],
  essaySlug: ['year'],
  relatedEssaySlugs: ['essaySlug'],
  order: ['accent', 'yearTo'],
  programme: ['releaseAt'],
  state: ['title'],
  restart_condition: ['state'],
  dossier: ['restart_condition', 'state'],
  jira_epic: ['dossier', 'restart_condition', 'state'],
  bibliography: ['medium', 'state', 'edition', 'cartographerId', 'cartographer', 'blurb', 'coords'],
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** An essay's front matter and the rest; a map or a programme is all front matter. */
export function splitRecord(kind: RecordKind, source: string) {
  if (source.includes('\r')) throw new Error('The file has Windows line endings; edit it by hand.');
  if (kind !== 'essay') return { head: '', yaml: source, tail: '' };
  const end = source.indexOf('\n---\n', 3);
  if (!source.startsWith('---\n') || end < 0) throw new Error('The essay has no front matter.');
  return { head: '---\n', yaml: source.slice(4, end + 1), tail: source.slice(end + 1) };
}

/** Free text for one YAML line, in house punctuation (typography:validate). */
export function cleanText(text: string): string {
  return text
    .replace(/\s*(?:\u2014|&(?:mdash|#8212);)\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Quoted as Prettier quotes: single, unless that needs more escaping. */
export function quoted(text: string): string {
  if (text.includes("'") && !/["\\]/.test(text)) return `"${text}"`;
  return `'${text.replaceAll("'", "''")}'`;
}

const RESERVED = new Set(['true', 'false', 'null', 'yes', 'no', 'on', 'off', 'y', 'n']);
/** A slug, key, ticket or address, plain when it can only be read as a string. */
export const yamlText = (text: string) =>
  (/^[a-z][a-z0-9-]*$/.test(text) && !RESERVED.has(text)) ||
  /^[A-Z][A-Z0-9]*-\d+$/.test(text) ||
  /^https:\/\/[\w./~%?=&:-]*[\w/]$/.test(text)
    ? text
    : quoted(text);

function fieldLines(key: Key, value: Exclude<FieldEdits[Key], null | undefined>, kind: RecordKind) {
  if (Array.isArray(value)) {
    return kind === 'essay'
      ? [`${key}: [${value.map(yamlText).join(', ')}]`]
      : [`${key}:`, ...value.map((entry) => `  - ${yamlText(entry)}`)];
  }
  if (typeof value === 'object') {
    if (!('reason' in value)) throw new Error(`${key} is not a field of this record.`);
    return [`${key}:`, `  on: ${quoted(value.on)}`, `  reason: ${quoted(value.reason)}`];
  }
  if (typeof value !== 'string') return [`${key}: ${value}`];
  return [`${key}: ${DATE.test(value) ? quoted(value) : yamlText(value)}`];
}

const isTopLevelKey = (line: string) => /^[A-Za-z_][\w-]*:(?:\s|$)/.test(line);

/** The lines of one top-level field, `[from, to)`: its key and what is nested under it. */
function locate(lines: string[], key: string): [number, number] | null {
  const from = lines.findIndex((line) => line.startsWith(`${key}:`) && isTopLevelKey(line));
  if (from < 0) return null;
  let to = from + 1;
  for (let i = from + 1; i < lines.length && !isTopLevelKey(lines[i]); i += 1) {
    if (/^(?:\s+\S|-(?:\s|$)|[\]}])/.test(lines[i])) to = i + 1;
  }
  return [from, to];
}

/** A comment at the end of a one-line field, with the space before it. */
const trailingComment = (line: string) =>
  line.match(/^[^'"#]*(?:'[^']*'|"[^"]*")?[^'"#]*?(\s+#.*)$/)?.[1] ?? '';

function editList(lines: string[], key: Key, wanted: string[], kind: RecordKind): string[] {
  const first = lines[0].slice(key.length + 1).trim();
  if (first && !first.startsWith('#')) {
    // Flow style: `key: [a, b]`.
    const current = parse(lines.join('\n'))[key] as unknown[];
    if (!Array.isArray(current) || current.some((entry) => typeof entry !== 'string')) {
      throw new Error(`${key} is not a plain list; edit it by hand.`);
    }
    const kept = (current as string[]).filter((entry) => wanted.includes(entry));
    const next = [...kept, ...wanted.filter((entry) => !kept.includes(entry))];
    if (next.length === 0) return [];
    const comment = lines.length === 1 ? trailingComment(lines[0]) : '';
    return [`${key}: [${next.map(yamlText).join(', ')}]${comment}`];
  }
  // Block style: each entry with the lines that belong to it, comments included.
  const indent = lines
    .slice(1)
    .find((line) => /^\s*-(?:\s|$)/.test(line))
    ?.match(/^\s*/)?.[0];
  if (indent === undefined) return wanted.length ? fieldLines(key, wanted, kind) : [];
  const items: string[][] = [];
  let pending: string[] = [];
  for (const line of lines.slice(1)) {
    if (line.startsWith(`${indent}-`)) {
      items.push([...pending, line]);
      pending = [];
    } else if (/^\s*#/.test(line)) {
      pending.push(line);
    } else {
      items.at(-1)?.push(...pending, line);
      pending = [];
    }
  }
  const valueOf = (item: string[]) => (parse(item.join('\n')) as unknown[])[0];
  const kept = items.filter((item) => {
    const value = valueOf(item);
    return typeof value !== 'string' || wanted.includes(value);
  });
  const present = new Set(kept.map(valueOf));
  const added = wanted
    .filter((entry) => !present.has(entry))
    .map((entry) => `${indent}- ${yamlText(entry)}`);
  const body = [...kept.flat(), ...added, ...pending];
  return kept.length + added.length ? [lines[0], ...body] : [];
}

const comments = (yaml: string) =>
  [...new Lexer().lex(yaml)]
    .filter((token) => token.startsWith('#'))
    .sort()
    .join('\n');

function verify(before: string, after: string, edits: FieldEdits) {
  const old = parse(before) as Record<string, unknown>;
  const now = parse(after) as Record<string, unknown>;
  for (const key of new Set([...Object.keys(old), ...Object.keys(now)])) {
    if (key in edits) continue;
    if (JSON.stringify(old[key]) !== JSON.stringify(now[key])) {
      throw new Error(`The edit would also change '${key}'; nothing was changed.`);
    }
  }
  for (const [key, wanted] of Object.entries(edits)) {
    const got = now[key];
    let ok: boolean;
    if (Array.isArray(wanted)) {
      const list = (got ?? []) as unknown[];
      const inline = (entries: unknown[]) =>
        JSON.stringify(entries.filter((entry) => typeof entry !== 'string'));
      const keys = list.filter((entry): entry is string => typeof entry === 'string');
      ok =
        JSON.stringify([...keys].sort()) === JSON.stringify([...wanted].sort()) &&
        inline(list) === inline((old[key] ?? []) as unknown[]);
    } else if (wanted === null || wanted === false) {
      ok = got === undefined || got === wanted;
    } else {
      ok = JSON.stringify(got) === JSON.stringify(wanted);
    }
    if (!ok)
      throw new Error(`The edit of '${key}' did not come out as asked; nothing was changed.`);
  }
  if (comments(before) !== comments(after)) {
    throw new Error('The edit would lose a comment; edit this field by hand.');
  }
}

/** The lines of one top-level field of a JSON file Prettier has formatted, `[from, to)`. */
function locateJson(lines: string[], key: string): [number, number] | null {
  const from = lines.findIndex((line) => line.startsWith(`  "${key}": `));
  if (from < 0) return null;
  let to = from + 1;
  while (to < lines.length && !/^(?: {2}"|\})/.test(lines[to])) to += 1;
  return [from, to];
}

/** A manifest with some fields changed. They sit among other fields, never last. */
function editManifest(source: string, edits: FieldEdits): string {
  let lines = source.split('\n');
  for (const [key, value] of Object.entries(edits)) {
    if (value === undefined) continue;
    const at = locateJson(lines, key);
    const after = locateJson(lines, 'stage');
    if (!after) throw new Error('The manifest is not laid out as expected; edit it by hand.');
    const [from, to] = at ?? [after[1], after[1]];
    const text = JSON.stringify(value, null, 2).split('\n').join('\n  ');
    const next = value === null ? [] : `  "${key}": ${text},`.split('\n');
    lines = [...lines.slice(0, from), ...next, ...lines.slice(to)];
  }
  const edited = lines.join('\n');
  const wanted = { ...JSON.parse(source), ...edits } as Record<string, unknown>;
  for (const key of Object.keys(wanted)) if (wanted[key] === null) delete wanted[key];
  const sorted = (value: Record<string, unknown>) =>
    JSON.stringify(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)));
  let got: Record<string, unknown>;
  try {
    got = JSON.parse(edited);
  } catch {
    throw new Error('The manifest is not laid out as expected; edit it by hand.');
  }
  if (sorted(got) !== sorted(wanted)) {
    throw new Error('The edit did not come out as asked; nothing was changed.');
  }
  return edited;
}

/** The record with the given fields changed, or an error; never a partial edit. */
export function editRecord(kind: RecordKind, source: string, edits: FieldEdits): string {
  if (kind === 'manifest') return editManifest(source, edits);
  const { head, yaml, tail } = splitRecord(kind, source);
  let lines = yaml.split('\n');
  for (const [name, value] of Object.entries(edits)) {
    const key = name as Key;
    if (value === undefined) continue;
    const at = locate(lines, key);
    if (at) {
      const [from, to] = at;
      const old = lines.slice(from, to);
      let next: string[];
      if (LISTS.has(key)) next = editList(old, key, value as string[], kind);
      else {
        const comment = to - from === 1 ? trailingComment(old[0]) : '';
        // An unset headline leaves no line behind, unless a comment lives on it.
        if (value === null || (value === false && !comment)) next = [];
        else {
          next = fieldLines(key, value as never, kind);
          next[0] += comment;
        }
      }
      lines = [...lines.slice(0, from), ...next, ...lines.slice(to)];
    } else if (value !== null && value !== false && !(Array.isArray(value) && !value.length)) {
      const anchor = (AFTER[key] ?? []).map((name) => locate(lines, name)).find(Boolean);
      if (!anchor) throw new Error(`No place found for '${key}'; edit the file by hand.`);
      lines = [
        ...lines.slice(0, anchor[1]),
        ...fieldLines(key, value, kind),
        ...lines.slice(anchor[1]),
      ];
    }
  }
  const edited = lines.join('\n');
  verify(yaml, edited, edits);
  return head + edited + tail;
}

export interface DiffLine {
  sign: '-' | '+';
  text: string;
}

/** The removed and added lines, in order, for the review before a commit. */
export function changedLines(before: string, after: string): DiffLine[] {
  let a = before.split('\n');
  let b = after.split('\n');
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) {
    end += 1;
  }
  a = a.slice(start, a.length - end);
  b = b.slice(start, b.length - end);
  // Longest common subsequence over what is left, a few dozen lines at most.
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && len[i + 1][j] >= len[i][j + 1])) {
      out.push({ sign: '-', text: a[i++] });
    } else {
      out.push({ sign: '+', text: b[j++] });
    }
  }
  return out;
}
