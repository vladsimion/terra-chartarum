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
 * - rooms: src/data/rooms.ts; bibliography: src/lib/bibliography.ts;
 * - cartographers and Atlas layers, read-only: src/lib/cartographers.ts, src/lib/geo.ts.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { ROOMS } from '../../../src/data/rooms';
import { BIBLIOGRAPHY } from '../../../src/lib/bibliography';
import { CARTOGRAPHERS } from '../../../src/lib/cartographers';
import { ALL_MAPS } from '../../../src/lib/corpus';
import { getTrenches } from '../../../src/lib/dacia-programme';
import { GEO_LAYERS } from '../../../src/lib/geo';
import { isPublishable, type HandbookDoc } from '../../../src/lib/handbook';
import { buildGraph, type Graph } from './graph';
import { LOG_FORMAT, parseGitLog, type Commit } from './history';
import {
  buildEssays,
  mapBibliographyKeys,
  releaseState,
  type ConsoleIndex,
  type ConsoleProgramme,
} from './model';
import { embedHeadings, essayHeadings, essayProse, embedProse, mapPassages } from './passages';
import {
  manifestPath,
  readManifest,
  readProgramme,
  readRecord,
  recordKind,
  type ManifestRecord,
} from './records';
import type { BuiltIndex } from './snapshot';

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
  const [essays, manifests, programmes, packages] = await Promise.all([
    load<typeof import('../../../scripts/lib/essay-release.mjs')>('scripts/lib/essay-release.mjs'),
    load<typeof import('../../../scripts/lib/manifests.mjs')>('scripts/lib/manifests.mjs'),
    load<typeof import('../../../scripts/lib/programmes.mjs')>('scripts/lib/programmes.mjs'),
    load<typeof import('../../../scripts/lib/package-rules.mjs')>('scripts/lib/package-rules.mjs'),
  ]);
  return { ...essays, ...manifests, ...programmes, ...packages };
}

const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

/** Null for the authoring template, which is no record. */
const readRecordOrNull = (path: string, source: string) =>
  recordKind(path) ? readRecord(path, source) : null;

/** The embedded document of a legacy essay, which holds its text; null for a native one. */
function embedOf(source: string): string | null {
  const embed = source.match(/^embedPath: '?(\S+?)'?\s*$/m)?.[1];
  return embed ? readFileSync(resolve(ROOT, `public${embed}`), 'utf8') : null;
}

const bodyOf = (source: string) => source.slice(source.indexOf('\n---\n', 3) + 5);

function essayText(source: string): string {
  const embed = embedOf(source);
  return embed === null ? essayProse(bodyOf(source)) : embedProse(embed);
}

/** When git last saw the manifest's `stage` line change; null if it cannot say. */
function stageMovedOn(manifest: string): string | null {
  const git = (...args: string[]) =>
    execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  try {
    // In a shallow clone every line looks new in the oldest commit.
    if (git('rev-parse', '--is-shallow-repository') === 'true') return null;
    return git('log', '-1', '--format=%cs', '-G^  "stage":', '--', manifest) || null;
  } catch {
    return null;
  }
}

export async function loadIndex(now: Date = new Date()): Promise<ConsoleIndex> {
  const {
    today,
    readEssayReleases,
    readManifests,
    STAGES,
    readProgrammes,
    PROGRAMME_STATES,
    words,
  } = await siteLoaders();
  const date = today(now);
  const files = readEssayReleases().map((essay) => {
    const path = `src/content/essays/${essay.file}`;
    const source = readFileSync(resolve(ROOT, path), 'utf8');
    const record = readRecordOrNull(path, source);
    return {
      ...essay,
      words: words(essayText(source)),
      mapLinks: record?.kind === 'essay' ? record.links : [],
    };
  });
  const essays = buildEssays(files, readManifests(), date).map((essay) => ({
    ...essay,
    stageMovedOn:
      essay.due && essay.due.on < date && essay.manifest ? stageMovedOn(essay.manifest) : null,
  }));
  return {
    today: date,
    essays,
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
      cartographerId: map.cartographerId ?? null,
      relatedMapIds: map.relatedMapIds,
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
    cartographers: CARTOGRAPHERS.map((person) => ({
      id: person.id,
      name: person.name,
      sortName: person.sortName,
      born: person.born ?? null,
      died: person.died ?? null,
      room: person.room ?? null,
      secondaryRooms: person.secondaryRooms,
      essaySlugs: person.essaySlugs,
    })),
    layers: GEO_LAYERS.map((layer) => ({
      id: layer.id,
      title: layer.title,
      lifecycle: layer.lifecycle,
      yearFrom: layer.yearFrom ?? null,
      yearTo: layer.yearTo ?? null,
      room: layer.room ?? null,
      secondaryRooms: layer.secondaryRooms,
      essaySlugs: layer.essaySlugs ?? [],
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

/** Every essay and map file, as text, by repository path. */
function recordFiles(): { path: string; source: string }[] {
  return ['src/content/essays', 'data/maps'].flatMap((dir) =>
    readdirSync(resolve(ROOT, dir))
      .sort()
      .map((file) => `${dir}/${file}`)
      .filter((path) => recordKind(path) !== null)
      .map((path) => ({ path, source: readFileSync(resolve(ROOT, path), 'utf8') })),
  );
}

/**
 * Site pages that link to an essay whatever its state, so the build fails if
 * the essay is held: public handbook documents and the Dacia programme page.
 * Essays that link to each other are read from their own text.
 */
function siteLinks(): Record<string, string[]> {
  const links: Record<string, string[]> = {};
  const add = (slug: string, page: string) => (links[slug] ??= []).push(page);
  const programme = 'the Corpus Chartarum Daciae page';
  // The page's own prose links to Dacia; the rest are its published trenches.
  add('dacia', programme);
  for (const { essaySlug } of getTrenches()) {
    if (essaySlug && essaySlug !== 'dacia') add(essaySlug, programme);
  }
  const dir = resolve(ROOT, 'src/content/handbook');
  for (const file of readdirSync(dir).filter((name) => /\.mdx?$/.test(name))) {
    const front = readFileSync(resolve(dir, file), 'utf8').split(/^---$/m)[1] ?? '';
    const doc = parse(front) as Pick<HandbookDoc, 'id' | 'lifecycle' | 'relatedEssaySlugs'>;
    if (!isPublishable(doc)) continue;
    for (const slug of doc.relatedEssaySlugs ?? []) add(slug, `handbook page '${doc.id}'`);
  }
  return links;
}

/**
 * What the browser starts from when the editor changes a record (KAN-578): the
 * editable fields of every record and the commit they were read at.
 */
export async function loadBuiltIndex(): Promise<BuiltIndex> {
  const { readManifests, readProgrammes, packageProblems, STAGES, PROGRAMME_STATES } =
    await siteLoaders();
  let commit = '';
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    // Outside a git checkout: the browser then refuses changes, naming the cause.
  }
  return {
    commit,
    records: recordFiles().map(({ path, source }) => readRecord(path, source)),
    manifests: readManifests().map(({ dir, manifest }): ManifestRecord => {
      const path = manifestPath(dir);
      return {
        ...readManifest(path, readFileSync(resolve(ROOT, path), 'utf8')),
        problems: Object.fromEntries(
          STAGES.map((stage) => [stage, packageProblems({ ...manifest, stage })]),
        ),
      };
    }),
    programmes: readProgrammes().map(({ file }) => {
      const path = `data/programmes/${file}`;
      return readProgramme(path, readFileSync(resolve(ROOT, path), 'utf8'));
    }),
    stages: STAGES,
    programmeStates: PROGRAMME_STATES,
    rooms: ROOMS.map((room) => ({ slug: room.slug, title: room.title })),
    bibliography: BIBLIOGRAPHY.map((entry) => ({ id: entry.id, citation: entry.citation })),
    linkedFrom: siteLinks(),
  };
}

/** The passages a proposal can name, by repository path (D34). */
export function loadPassages(): Map<string, string[]> {
  return new Map(
    recordFiles().map(({ path, source }) => {
      if (recordKind(path) === 'map') return [path, mapPassages(parse(source))];
      const embed = embedOf(source);
      return [path, embed === null ? essayHeadings(bodyOf(source)) : embedHeadings(embed)];
    }),
  );
}

/** Site pages whose text a proposal can target (D40), with their headings. */
export function loadSitePages(): { id: string; title: string; file: string; passages: string[] }[] {
  return [
    { id: 'about', title: 'About' },
    { id: 'colophon', title: 'Colophon' },
  ].map(({ id, title }) => {
    const file = `src/pages/${id}.astro`;
    const template = readFileSync(resolve(ROOT, file), 'utf8').split(/^---$/m).slice(2).join('');
    return { id, title, file, passages: embedHeadings(template) };
  });
}

let cached: Promise<{
  index: ConsoleIndex;
  graph: Graph;
  history: RepositoryHistory;
  passages: Map<string, string[]>;
}> | null = null;

/** The index and history, read once per build and shared by every page. */
export function consoleData() {
  cached ??= loadIndex().then((index) => ({
    index,
    graph: buildGraph(index),
    history: loadHistory(),
    passages: loadPassages(),
  }));
  return cached;
}
