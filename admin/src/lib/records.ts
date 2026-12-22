/**
 * The fields the console can change, read from a record's own text
 * (KAN-578). The same functions run at build time, for the index the browser
 * starts from, and in the browser, for records that changed on `main` since.
 */
import { parse } from 'yaml';
import { collectionLinks } from '../../../scripts/lib/release-rules.mjs';
import { splitRecord, type RecordKind } from './fields';
import { mapBibliographyKeys, type BibliographyRef, type Withdrawal } from './model';

interface Common {
  /** An essay's slug or a map's id. */
  id: string;
  title: string;
  path: string;
  releaseAt: string;
  withdrawn: Withdrawal | null;
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
}

export interface EssayRecord extends Common {
  kind: 'essay';
  targetRelease: string | null;
  /** Maps linked as `/collection/<id>/` in the text. */
  links: string[];
  /** Essays linked as `/essays/<slug>/` in the text; `<EssayLink>` is safe and not listed. */
  essayLinks: string[];
}

export interface MapRecord extends Common {
  kind: 'map';
  essaySlug: string;
  relatedEssaySlugs: string[];
  bibliography: BibliographyRef[];
}

export type EditableRecord = EssayRecord | MapRecord;

export const ESSAY_PATH = /^src\/content\/essays\/([^/]+)\.mdx?$/;
export const MAP_PATH = /^data\/maps\/([^/]+)\.yaml$/;
/** The authoring template never releases. */
const TEMPLATE = 'starter-example';

export function recordKind(path: string): RecordKind | null {
  const slug = path.match(ESSAY_PATH)?.[1];
  if (slug) return slug === TEMPLATE ? null : 'essay';
  return MAP_PATH.test(path) ? 'map' : null;
}

export function readRecord(path: string, source: string): EditableRecord {
  const kind = recordKind(path);
  if (!kind) throw new Error(`${path} is not an essay or a map`);
  const { yaml, tail } = splitRecord(kind, source);
  const fields = (parse(yaml) ?? {}) as Record<string, unknown>;
  const common: Common = {
    id: (path.match(kind === 'essay' ? ESSAY_PATH : MAP_PATH) as RegExpMatchArray)[1],
    title: String(fields.title),
    path,
    releaseAt: String(fields.releaseAt),
    withdrawn: (fields.withdrawn as Withdrawal | undefined) ?? null,
    room: (fields.room as string | undefined) ?? null,
    secondaryRooms: (fields.secondaryRooms as string[] | undefined) ?? [],
    roomAnchor: fields.roomAnchor === true,
  };
  if (kind === 'essay') {
    return {
      ...common,
      kind,
      targetRelease: (fields.targetRelease as string | undefined) ?? null,
      links: collectionLinks(tail),
      essayLinks: [
        ...new Set([...tail.matchAll(/["(]\/essays\/([a-z0-9-]+)\//g)].map((match) => match[1])),
      ],
    };
  }
  return {
    ...common,
    kind,
    essaySlug: String(fields.essaySlug),
    relatedEssaySlugs: (fields.relatedEssaySlugs as string[] | undefined) ?? [],
    bibliography: mapBibliographyKeys((fields.bibliography as unknown[] | undefined) ?? []),
  };
}
