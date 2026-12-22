/**
 * Builds the console index from the repository, at the console's build time
 * (KAN-577 task 2.1). It reads the records through the site's own loaders, so
 * the console sees exactly what the public build sees and keeps nothing of its
 * own:
 *
 * - essays: scripts/lib/essay-release.mjs (front matter) and
 *   scripts/lib/manifests.mjs (stages, planned essays);
 * - maps: src/lib/corpus.ts, which validates data/maps/*.yaml with the
 *   site's schema;
 * - programmes: scripts/lib/programmes.mjs;
 * - rooms: src/data/rooms.ts; bibliography: src/lib/bibliography.ts.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOMS } from '../../../src/data/rooms';
import { BIBLIOGRAPHY } from '../../../src/lib/bibliography';
import { ALL_MAPS } from '../../../src/lib/corpus';
import { LOG_FORMAT, parseGitLog, type Commit } from './history';
import {
  buildEssays,
  mapBibliographyKeys,
  releaseState,
  type ConsoleIndex,
  type ConsoleProgramme,
} from './model';

/**
 * The repository root, found from the working directory. Not from this file's
 * own location: in the console build Vite bundles this module into
 * admin/dist, where `import.meta.dirname` no longer points into the source.
 */
function findRoot(): string {
  let dir = process.cwd();
  while (!existsSync(resolve(dir, 'scripts/lib/essay-release.mjs'))) {
    const up = dirname(dir);
    if (up === dir) throw new Error('editorial console: run the build inside the repository');
    dir = up;
  }
  return dir;
}

const ROOT = findRoot();

/**
 * The site's plain-Node loaders, imported from the repository at run time.
 * They find the records relative to their own files, so they must run from
 * scripts/lib/, not from a copy bundled into admin/dist.
 */
async function siteLoaders() {
  const load = <T>(path: string): Promise<T> =>
    import(/* @vite-ignore */ pathToFileURL(resolve(ROOT, path)).href);
  const [essays, manifests, programmes] = await Promise.all([
    load<typeof import('../../../scripts/lib/essay-release.mjs')>('scripts/lib/essay-release.mjs'),
    load<typeof import('../../../scripts/lib/manifests.mjs')>('scripts/lib/manifests.mjs'),
    load<typeof import('../../../scripts/lib/programmes.mjs')>('scripts/lib/programmes.mjs'),
  ]);
  return { ...essays, ...manifests, ...programmes };
}

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export async function loadIndex(now: Date = new Date()): Promise<ConsoleIndex> {
  const { today, readEssayReleases, readManifests, STAGES, readProgrammes, PROGRAMME_STATES } =
    await siteLoaders();
  const date = today(now);
  return {
    today: date,
    essays: buildEssays(readEssayReleases(), readManifests(), date),
    maps: ALL_MAPS.map((map) => ({
      id: map.id,
      title: map.title,
      year: map.year,
      state: releaseState({ releaseAt: map.releaseAt, withdrawn: map.withdrawn ?? null }, date),
      releaseAt: map.releaseAt,
      withdrawn: map.withdrawn ?? null,
      room: map.room ?? null,
      secondaryRooms: map.secondaryRooms,
      roomAnchor: map.roomAnchor,
      essaySlug: map.essaySlug,
      relatedEssaySlugs: map.relatedEssaySlugs,
      bibliography: mapBibliographyKeys(map.bibliography),
      uncertainties: map.uncertainties,
      rightsStatement: map.rightsStatement ?? null,
      cartographer: map.cartographer ?? null,
      file: `data/maps/${map.id}.yaml`,
    })),
    programmes: readProgrammes().map(({ record }): ConsoleProgramme => ({
      code: String(record.code),
      title: String(record.title),
      state: String(record.state),
      restartCondition: text(record.restart_condition),
      dossier: text(record.dossier),
      jiraEpic: text(record.jira_epic),
      note: text(record.note),
    })),
    rooms: ROOMS.map((room) => ({ slug: room.slug, title: room.title, order: room.order })),
    bibliography: BIBLIOGRAPHY.map((entry) => ({
      id: entry.id,
      citation: entry.citation,
      author: entry.author ?? null,
      year: entry.year ?? null,
      url: entry.url ?? null,
    })),
    stages: STAGES,
    programmeStates: PROGRAMME_STATES,
  };
}

/** The folders whose files are records. */
const RECORD_PATHS = ['src/content/essays', 'data/editorial', 'data/maps', 'data/programmes'];

export interface RepositoryHistory {
  byPath: Map<string, Commit[]>;
  /** A shallow clone lists only its last commits; the pages say so. */
  shallow: boolean;
}

/** One `git log` for every record file. Empty, not an error, outside a git checkout. */
export function loadHistory(): RepositoryHistory {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  try {
    const log = git(
      'log',
      '--name-only',
      '--date=short',
      `--format=${LOG_FORMAT}`,
      '--',
      ...RECORD_PATHS,
    );
    const shallow = git('rev-parse', '--is-shallow-repository').trim() === 'true';
    return { byPath: parseGitLog(log), shallow };
  } catch {
    return { byPath: new Map(), shallow: true };
  }
}

let cached: Promise<{ index: ConsoleIndex; history: RepositoryHistory }> | null = null;

/** The index and history, read once per build and shared by every page. */
export function consoleData() {
  cached ??= loadIndex().then((index) => ({ index, history: loadHistory() }));
  return cached;
}
