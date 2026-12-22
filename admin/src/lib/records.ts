/**
 * The fields the console can change, read from a record's own text
 * (KAN-578). The same functions run at build time, for the index the browser
 * starts from, and in the browser, for records that changed on `main` since.
 */
import { parse } from 'yaml';
import { collectionLinks } from '../../../scripts/lib/release-rules.mjs';
import { splitRecord, type RecordKind } from './fields';
import { mapBibliographyKeys, type BibliographyRef, type Due, type Withdrawal } from './model';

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
  order: number;
  programme: string | null;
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

/** A record with a place on the public site. */
export type EditableRecord = EssayRecord | MapRecord;

/** An essay's manifest: its stage and deadline (D11, D41). */
export interface ManifestRecord {
  kind: 'manifest';
  /** The essay's slug. */
  id: string;
  title: string | null;
  path: string;
  stage: string;
  due: Due | null;
  subtitle: string | null;
  /** Rooms and programme of a planned essay; a written one keeps them in its front matter. */
  room: string | null;
  secondaryRooms: string[];
  programme: string | null;
  /**
   * What the build would refuse at each stage, computed when the console was
   * built. Null once the essay or its manifest has changed since.
   */
  problems: Record<string, string[]> | null;
}

/** A programme (D21-D23). */
export interface ProgrammeRecord {
  kind: 'programme';
  /** Its code. */
  id: string;
  title: string;
  path: string;
  state: string;
  restartCondition: string | null;
  dossier: string | null;
  jiraEpic: string | null;
}

export type AnyRecord = EditableRecord | ManifestRecord | ProgrammeRecord;

export const ESSAY_PATH = /^src\/content\/essays\/([^/]+)\.mdx?$/;
export const MAP_PATH = /^data\/maps\/([^/]+)\.yaml$/;
const MANIFEST_PATH = /^data\/editorial\/([^/]+)\/manifest\.json$/;
const PROGRAMME_PATH = /^data\/programmes\/([^/]+)\.yaml$/;
export const manifestPath = (slug: string) => `data/editorial/${slug}/manifest.json`;
export const programmePath = (code: string) => `data/programmes/${code}.yaml`;
/** The authoring template never releases. */
const TEMPLATE = 'starter-example';

export function recordKind(path: string): 'essay' | 'map' | null {
  const slug = path.match(ESSAY_PATH)?.[1];
  if (slug) return slug === TEMPLATE ? null : 'essay';
  return MAP_PATH.test(path) ? 'map' : null;
}

/** What kind of file a path is, whichever list it belongs in. */
export function fileKind(path: string): RecordKind | null {
  if (MANIFEST_PATH.test(path)) return 'manifest';
  return PROGRAMME_PATH.test(path) ? 'programme' : recordKind(path);
}

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export function readManifest(path: string, source: string): ManifestRecord {
  const manifest = JSON.parse(source) as Record<string, unknown>;
  return {
    kind: 'manifest',
    id: path.match(MANIFEST_PATH)![1],
    title: text(manifest.title),
    path,
    stage: String(manifest.stage),
    due: (manifest.due as Due | undefined) ?? null,
    subtitle: text(manifest.subtitle),
    room: text(manifest.room),
    secondaryRooms: (manifest.secondaryRooms as string[] | undefined) ?? [],
    programme: text(manifest.programme),
    problems: null,
  };
}

export function readProgramme(path: string, source: string): ProgrammeRecord {
  const record = (parse(source) ?? {}) as Record<string, unknown>;
  return {
    kind: 'programme',
    id: path.match(PROGRAMME_PATH)![1],
    title: String(record.title),
    path,
    state: String(record.state),
    restartCondition: text(record.restart_condition),
    dossier: text(record.dossier),
    jiraEpic: text(record.jira_epic),
  };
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
      order: typeof fields.order === 'number' ? fields.order : 0,
      programme: text(fields.programme),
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
