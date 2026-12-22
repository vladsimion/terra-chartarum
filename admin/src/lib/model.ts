/**
 * The editorial console's view of the records (KAN-577, design D19, D27).
 *
 * Plain data and pure functions: the console's pages build a `ConsoleIndex`
 * from the repository at build time (./load.ts) and render it. The console
 * keeps no record of its own; every field here is read from the files the
 * public site is built from.
 */

/** Where a record stands on the public site (D7, D13, D2). */
export type ReleaseState = 'live' | 'scheduled' | 'held' | 'withdrawn';
/** An essay may also exist only as a manifest: planned, not yet written. */
export type EssayState = ReleaseState | 'unwritten';

export const RELEASE_STATES: ReleaseState[] = ['live', 'scheduled', 'held', 'withdrawn'];
export const ESSAY_STATES: EssayState[] = [...RELEASE_STATES, 'unwritten'];

/** The date a record carries when it has no scheduled release. */
export const UNSCHEDULED = '2099-01-01';

/** The authoring template is not an essay and never releases. */
const TEMPLATE_SLUGS = new Set(['starter-example']);

export interface Withdrawal {
  on: string;
  reason: string;
}

export interface ConsoleEssay {
  slug: string;
  title: string;
  state: EssayState;
  stage: string | null;
  releaseAt: string | null;
  /** An intended date on a held essay; never the gate. */
  targetRelease: string | null;
  withdrawn: Withdrawal | null;
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
  programme: string | null;
  order: number | null;
  packageWaived: boolean;
  /** Repository paths, for history and links. Null when the file does not exist. */
  file: string | null;
  manifest: string | null;
}

export interface Uncertainty {
  field: string;
  question: string;
  wouldResolve: string;
}

export interface BibliographyRef {
  key: string;
  inline: boolean;
}

export interface ConsoleMap {
  id: string;
  title: string;
  year: number;
  state: ReleaseState;
  releaseAt: string;
  withdrawn: Withdrawal | null;
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
  essaySlug: string;
  relatedEssaySlugs: string[];
  bibliography: BibliographyRef[];
  uncertainties: Uncertainty[];
  rightsStatement: string | null;
  cartographer: string | null;
  file: string;
}

export interface ConsoleProgramme {
  code: string;
  title: string;
  state: string;
  restartCondition: string | null;
  dossier: string | null;
  jiraEpic: string | null;
  note: string | null;
}

export interface ConsoleRoom {
  slug: string;
  title: string;
  order: number;
}

export interface ConsoleBibEntry {
  id: string;
  citation: string;
  author: string | null;
  year: number | null;
  url: string | null;
}

export interface ConsoleIndex {
  /** The build date, `YYYY-MM-DD`: every state is as of this day. */
  today: string;
  essays: ConsoleEssay[];
  maps: ConsoleMap[];
  programmes: ConsoleProgramme[];
  rooms: ConsoleRoom[];
  bibliography: ConsoleBibEntry[];
  stages: string[];
  programmeStates: string[];
}

/** Live once the date has arrived; withdrawn wins over any date. */
export function releaseState(
  record: { releaseAt: string; withdrawn?: Withdrawal | null },
  today: string,
): ReleaseState {
  if (record.withdrawn) return 'withdrawn';
  if (record.releaseAt <= today) return 'live';
  return record.releaseAt === UNSCHEDULED ? 'held' : 'scheduled';
}

/** `YYYY-MM-DD` plus a number of days, computed in UTC so no timezone shifts it. */
export function addDays(date: string, days: number): string {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** An essay as its front matter gives it (scripts/lib/essay-release.mjs). */
export interface EssayFile {
  slug: string;
  title: string;
  releaseAt: string;
  withdrawn: Withdrawal | null;
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
  programme: string | null;
  order: number | null;
  targetRelease: string | null;
  file: string;
}

export interface ManifestFile {
  dir: string;
  manifest: Record<string, unknown>;
}

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

/**
 * Every essay, written or planned: the essay files joined to their manifests
 * by slug, then the manifests that have no essay file yet. The template is
 * left out.
 */
export function buildEssays(
  files: EssayFile[],
  manifests: ManifestFile[],
  today: string,
): ConsoleEssay[] {
  const bySlug = new Map(manifests.map((entry) => [entry.dir, entry]));
  const written = files
    .filter((essay) => !TEMPLATE_SLUGS.has(essay.slug))
    .map((essay): ConsoleEssay => {
      const entry = bySlug.get(essay.slug);
      return {
        slug: essay.slug,
        title: essay.title,
        state: releaseState(essay, today),
        stage: text(entry?.manifest.stage),
        releaseAt: essay.releaseAt,
        targetRelease: essay.targetRelease,
        withdrawn: essay.withdrawn,
        room: essay.room,
        secondaryRooms: essay.secondaryRooms,
        roomAnchor: essay.roomAnchor,
        programme: essay.programme,
        order: essay.order,
        packageWaived: entry?.manifest.packageWaived === true,
        file: `src/content/essays/${essay.file}`,
        manifest: entry ? `data/editorial/${entry.dir}/manifest.json` : null,
      };
    });
  const writtenSlugs = new Set(files.map((essay) => essay.slug));
  const planned = manifests
    .filter((entry) => !writtenSlugs.has(entry.dir))
    .map(({ dir, manifest }): ConsoleEssay => ({
      slug: dir,
      title: text(manifest.title) ?? dir,
      state: 'unwritten',
      stage: text(manifest.stage),
      releaseAt: null,
      targetRelease: null,
      withdrawn: null,
      room: text(manifest.room),
      secondaryRooms: Array.isArray(manifest.secondaryRooms)
        ? (manifest.secondaryRooms as string[])
        : [],
      roomAnchor: false,
      programme: text(manifest.programme),
      order: null,
      packageWaived: manifest.packageWaived === true,
      file: null,
      manifest: `data/editorial/${dir}/manifest.json`,
    }));
  return [...written, ...planned];
}

/** A map cites a work by registry key or inline; inline entries show their citation. */
export function mapBibliographyKeys(refs: unknown[]): BibliographyRef[] {
  return refs.map((ref) =>
    typeof ref === 'string'
      ? { key: ref, inline: false }
      : { key: String((ref as { citation?: unknown }).citation ?? ''), inline: true },
  );
}
