/**
 * Manifest coverage (editorial console D11, D26 / KAN-576).
 *
 * Every essay has a manifest with a `stage`: the essays in src/content/essays/,
 * the planned essays of the wave backlogs, and the concepts of the Additional
 * Essay Programme. Pure functions over plain data, so the tests can run them,
 * and one reader shared by `editorial:validate` and the editorial console.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

export const EDITORIAL_DIR = resolve(import.meta.dirname, '../../data/editorial');

/** The editorial stages, in order. `publish` is the last. */
export const STAGES = [
  'concept',
  'corpus',
  'research',
  'outline',
  'draft',
  'build',
  'design-qa',
  'publish',
];

/** Every manifest, `data/editorial/<dir>/manifest.json`, sorted by folder. */
export function readManifests() {
  if (!existsSync(EDITORIAL_DIR)) return [];
  return readdirSync(EDITORIAL_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .filter((dir) => existsSync(resolve(EDITORIAL_DIR, dir, 'manifest.json')))
    .map((dir) => ({
      dir,
      manifest: JSON.parse(readFileSync(resolve(EDITORIAL_DIR, dir, 'manifest.json'), 'utf8')),
    }));
}

/** The authoring template is not an essay and never releases. */
export const TEMPLATE_SLUGS = new Set(['starter-example']);

/**
 * Essays that existed before manifests were required (2026-12-21) without a
 * package: their manifest records the true stage with `packageWaived: true`,
 * and the stage's package checks are not applied. Closed list: a new essay
 * earns its stage with a package.
 */
export const PACKAGE_WAIVER_ELIGIBLE = new Set([
  // Written essays
  'borroczyn',
  'cartography',
  'classification-is-cartography',
  'dacia',
  'invisible-maps-of-migration',
  'maps-for-a-crusade',
  'nomen-errans',
  'palimpsest-landscapes',
  'projection-and-perspective',
  'speculum',
  'terra-incognita',
  'the-cartography-of-empire',
  'the-geography-of-power',
  'the-league-that-left-no-map',
  'the-shape-of-a-civilization',
  'venice-sicily',
  'when-maps-create-countries',
  // Planned essays of the wave-3 backlog, which records their rooms
  'frontiers-are-not-borders',
  'invisible-maps-of-disease',
  'myth-as-cartography',
  'naming-as-cartography',
  'ruins-as-documents',
  'the-geography-of-memory',
  'the-invention-of-the-homeland',
  'the-last-blank-spaces',
  'the-problem-of-scale',
  'the-soul-of-places',
  'the-weight-of-distance',
  'why-north-is-up',
]);

/**
 * @param {{essaySlugs: string[], plannedSlugs: string[], manifests: {dir: string, manifest: Record<string, any>}[]}} input
 * @returns {string[]}
 */
export function manifestCoverage({ essaySlugs, plannedSlugs, manifests }) {
  const errors = [];
  const have = new Set(manifests.map(({ manifest }) => manifest.slug));
  for (const { dir, manifest } of manifests) {
    if (manifest.slug !== dir) {
      errors.push(
        `data/editorial/${dir}/manifest.json: slug '${manifest.slug}' does not match its folder`,
      );
    }
  }
  for (const slug of essaySlugs) {
    if (!TEMPLATE_SLUGS.has(slug) && !have.has(slug)) {
      errors.push(`essay '${slug}' has no manifest (data/editorial/${slug}/manifest.json)`);
    }
  }
  const written = new Set(essaySlugs);
  for (const slug of plannedSlugs) {
    if (!written.has(slug) && !have.has(slug)) {
      errors.push(`planned essay '${slug}' has no manifest (data/editorial/${slug}/manifest.json)`);
    }
  }
  return errors;
}

/** One deadline, `{on, label}`: a real date and what is due on it (D41). */
function isDue(due) {
  const on = due?.on;
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(on ?? '') &&
    new Date(`${on}T00:00:00Z`).toJSON()?.slice(0, 10) === on &&
    typeof due.label === 'string' &&
    due.label.trim() !== ''
  );
}

/**
 * Checks that replace the package checks on a waived manifest, and the room
 * rule for manifests of essays not yet written.
 *
 * @param {Record<string, any>} manifest
 * @param {{essayExists: boolean, stageIndex: number, draftIndex: number, roomSlugs: Set<string>}} context
 * @returns {string[]}
 */
export function manifestRules(manifest, { essayExists, stageIndex, draftIndex, roomSlugs }) {
  const label = manifest.slug;
  const errors = [];
  if (manifest.packageWaived) {
    if (!PACKAGE_WAIVER_ELIGIBLE.has(label)) {
      errors.push(
        `${label}: packageWaived is only for essays that predate manifests; build the package`,
      );
    }
    if (stageIndex >= draftIndex && !essayExists) {
      errors.push(`${label}: stage '${manifest.stage}' needs the essay file, which does not exist`);
    }
  }
  // Rooms live in the essay's front matter once it exists (D12). Until then a
  // planned essay's manifest is the only place to record them.
  for (const field of ['room', 'secondaryRooms']) {
    if (!(field in manifest)) continue;
    if (essayExists) {
      errors.push(
        `${label}: manifest carries '${field}'; an essay's rooms live only in its front matter (src/content/essays/${label}.mdx)`,
      );
    }
  }
  if ('due' in manifest && !isDue(manifest.due)) {
    errors.push(`${label}: due needs an 'on' date (YYYY-MM-DD) and a 'label'`);
  }
  if (!essayExists && 'room' in manifest && !roomSlugs.has(manifest.room)) {
    errors.push(`${label}: invalid primary room '${manifest.room}'`);
  }
  if (!essayExists && !(manifest.secondaryRooms ?? []).every((room) => roomSlugs.has(room))) {
    errors.push(`${label}: invalid secondary room`);
  }
  return errors;
}
