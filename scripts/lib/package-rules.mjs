/**
 * What each editorial stage requires of an essay's package
 * (`data/editorial/<slug>/manifest.json`).
 *
 * `editorial:validate` runs it on every manifest at its own stage. The
 * editorial console's build runs it at every stage (KAN-579), so the console can
 * refuse a move the build would refuse.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { URL } from 'node:url';
import { STAGES, manifestRules } from './manifests.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
export const ROOM_SLUGS = new Set(['earth', 'map', 'city', 'border', 'road', 'archive', 'theatre']);

/** A path the manifest names. A missing one is not the repository root. */
const fileExists = (path) => Boolean(path) && existsSync(resolve(ROOT, path));

/** Words of prose, counted the same way everywhere. */
export function words(markdown) {
  return (markdown.match(/\b[\p{L}\p{N}][\p{L}\p{N}’'-]*\b/gu) ?? []).length;
}

function check(condition, message, errors) {
  if (!condition) errors.push(message);
}

function localCrossLinkResolves(rawPath) {
  if (typeof rawPath !== 'string' || !rawPath.startsWith('/')) return false;
  const pathname = new URL(rawPath, 'https://terra-chartarum.local').pathname;
  const room = pathname.match(/^\/rooms\/([^/]+)\/$/);
  if (room) return ROOM_SLUGS.has(room[1]);

  const essay = pathname.match(/^\/essays\/([^/]+)\/$/);
  if (essay) {
    return ['md', 'mdx'].some((extension) =>
      existsSync(resolve(ROOT, `src/content/essays/${essay[1]}.${extension}`)),
    );
  }

  const series = pathname.match(/^\/series\/([^/]+)\/$/);
  if (series) return existsSync(resolve(ROOT, `src/pages/series/${series[1]}.astro`));

  if (pathname === '/collection/')
    return existsSync(resolve(ROOT, 'src/pages/collection/index.astro'));
  return false;
}

/**
 * What a manifest lacks for the stage it names, as sentences; empty when it
 * meets the stage.
 *
 * @param {Record<string, any>} manifest
 * @param {string} [file]
 * @returns {string[]}
 */
export function packageProblems(manifest, file = 'manifest') {
  const label = manifest.slug ?? file;
  const errors = [];
  const stage = STAGES.indexOf(manifest.stage);

  check(stage >= 0, `${label}: unknown stage '${manifest.stage}'`, errors);
  const essayExists = ['md', 'mdx'].some((ext) =>
    existsSync(resolve(ROOT, `src/content/essays/${manifest.slug}.${ext}`)),
  );
  errors.push(
    ...manifestRules(manifest, {
      essayExists,
      stageIndex: stage,
      draftIndex: STAGES.indexOf('draft'),
      roomSlugs: ROOM_SLUGS,
    }),
  );
  // A waived manifest records the stage of an essay that predates packages;
  // the package checks below would only restate that it has none.
  if (manifest.packageWaived) return errors;

  check((manifest.thesis ?? '').length >= 80, `${label}: thesis is not substantive`, errors);
  check((manifest.whyThisSite ?? '').length >= 80, `${label}: why-this-site angle missing`, errors);

  const corpus = manifest.corpus ?? [];
  const mapIds = new Set(corpus.map((map) => map.id));
  if (stage >= STAGES.indexOf('corpus')) {
    check(
      corpus.length >= 8,
      `${label}: corpus has ${corpus.length} maps; expected at least 8`,
      errors,
    );
    check(
      corpus.filter((map) => map.hero).length === 1,
      `${label}: corpus must identify exactly one hero map`,
      errors,
    );
    for (const map of corpus) {
      check(
        Boolean(map.id && map.title && map.sourceUrl),
        `${label}: incomplete corpus row`,
        errors,
      );
      check(
        Boolean(map.rights && map.scanQuality),
        `${label}/${map.id}: rights or scan QA missing`,
        errors,
      );
    }
  }

  const bibliography = manifest.bibliography ?? [];
  const citationIds = new Set(bibliography.map((item) => item.id));
  if (stage >= STAGES.indexOf('research')) {
    check(
      bibliography.length >= 4,
      `${label}: research bibliography has fewer than 4 entries`,
      errors,
    );
    check(
      (manifest.claims ?? []).length >= 4,
      `${label}: claims ledger has fewer than 4 claims`,
      errors,
    );
    for (const claim of manifest.claims ?? []) {
      check(
        (claim.citationIds ?? []).every((id) => citationIds.has(id)),
        `${label}: claim '${claim.id}' has an unresolved citation`,
        errors,
      );
    }
  }

  if (stage >= STAGES.indexOf('outline')) {
    check(
      (manifest.sections ?? []).length >= 3,
      `${label}: outline has fewer than 3 sections`,
      errors,
    );
    check(
      (manifest.sections ?? []).some((section) => Boolean(section.interactive)),
      `${label}: outline identifies no interactive moment`,
      errors,
    );
    for (const section of manifest.sections ?? []) {
      check(
        (section.mapIds ?? []).length > 0 && section.mapIds.every((mapId) => mapIds.has(mapId)),
        `${label}/${section.id}: section map assignment is empty or unresolved`,
        errors,
      );
    }
  }

  if (stage >= STAGES.indexOf('draft')) {
    const drafted = fileExists(manifest.draftPath);
    check(drafted, `${label}: draft file does not exist`, errors);
    if (drafted) {
      const count = words(readFileSync(resolve(ROOT, manifest.draftPath), 'utf8'));
      check(
        count >= (manifest.minimumDraftWords ?? 3000),
        `${label}: draft has ${count} words; expected at least ${manifest.minimumDraftWords ?? 3000}`,
        errors,
      );
    }
  }

  if (stage >= STAGES.indexOf('build')) {
    check(
      fileExists(manifest.contentPath),
      `${label}: built essay content path does not exist`,
      errors,
    );
    const review = manifest.editorialReview ?? {};
    const accepted = new Set(['approved', 'approved-with-notes']);
    check(accepted.has(review.outline), `${label}: outline review is not approved`, errors);
    check(accepted.has(review.narrative), `${label}: narrative review is not approved`, errors);
    check(
      /^\d{4}-\d{2}-\d{2}$/.test(review.reviewedAt ?? ''),
      `${label}: editorial review date is missing`,
      errors,
    );
    check(fileExists(review.notesPath), `${label}: editorial review notes do not exist`, errors);
  }

  if (stage >= STAGES.indexOf('design-qa')) {
    check(fileExists(manifest.coverPath), `${label}: cover asset does not exist`, errors);
    check(fileExists(manifest.ogPath), `${label}: social preview asset does not exist`, errors);
  }

  if (stage >= STAGES.indexOf('publish')) {
    check(
      fileExists(manifest.publishedPath),
      `${label}: published content path does not exist`,
      errors,
    );
    check(
      (manifest.crossLinks ?? []).length >= 3,
      `${label}: publish package has fewer than 3 cross-links`,
      errors,
    );
    check(
      new Set(manifest.crossLinks ?? []).size === (manifest.crossLinks ?? []).length,
      `${label}: publish package has duplicate cross-links`,
      errors,
    );
    for (const path of manifest.crossLinks ?? []) {
      check(
        localCrossLinkResolves(path),
        `${label}: cross-link '${path}' does not resolve to a published local route`,
        errors,
      );
    }
    if (manifest.seriesPath) {
      check(fileExists(manifest.seriesPath), `${label}: series path does not exist`, errors);
    }
    for (const path of manifest.cartometryPaths ?? []) {
      check(fileExists(path), `${label}: Cartometry export '${path}' missing`, errors);
    }
  }

  return errors;
}
