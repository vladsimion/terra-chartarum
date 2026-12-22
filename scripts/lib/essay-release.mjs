/**
 * Staged release helpers for the plain-Node build scripts (KAN-263).
 *
 * The site's own gate lives in src/lib/release.ts and runs inside Astro. These
 * scripts run outside it - before or after `astro build` - so they parse the
 * frontmatter directly. Keep the two in step: same field, same comparison.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { URL } from 'node:url';
import { parse } from 'yaml';

const ESSAYS = resolve(import.meta.dirname, '../../src/content/essays');

/** Today's date as `YYYY-MM-DD`, local time - mirrors release.ts `today()`. */
export function today(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The Cloudflare Pages project behind Access that may show held essays (D42). */
export const PRIVATE_PREVIEW_PROJECT = 'terra-chartarum-preview';

/**
 * Refuses held essays on any other Cloudflare Pages project: `pages.dev`
 * addresses are public unless Access covers them. `editorial:validate` calls it
 * at the start of every build.
 */
export function assertPreviewIsPrivate(env = process.env) {
  if (env.SHOW_UNRELEASED !== '1' || !env.CF_PAGES) return;
  const host = env.CF_PAGES_URL ? new URL(env.CF_PAGES_URL).hostname : '';
  if (!host.endsWith(`.${PRIVATE_PREVIEW_PROJECT}.pages.dev`)) {
    throw new Error(
      `SHOW_UNRELEASED=1 is set on ${host || 'an unnamed Pages project'}; only ${PRIVATE_PREVIEW_PROJECT}, behind Cloudflare Access, may show held essays`,
    );
  }
}

/**
 * Honours the same local-authoring escape hatch as the site. When set, every
 * essay is built, so the release assertions must stand down rather than fail a
 * deliberately unfiltered build.
 */
export function showUnreleased() {
  return process.env.SHOW_UNRELEASED === '1';
}

/**
 * Every essay's slug, title, release date, last-modified date and legacy embed
 * path, read straight from frontmatter. The title is here for the checks that
 * assert a held essay is not named on a public page: the page prints the title,
 * not the slug.
 *
 * Throws on a missing or malformed `releaseAt`, or a missing title - the schema
 * requires both, and a silent default here could publish an embargoed essay. `updatedAt` is also schema-required, but it feeds the
 * sitemap's <lastmod> rather than the embargo, so a missing value degrades to
 * null (no lastmod) instead of failing the build.
 */
export function readEssayReleases() {
  return readdirSync(ESSAYS)
    .filter((file) => /\.(md|mdx)$/.test(file))
    .sort()
    .map((file) => {
      const slug = file.replace(/\.(md|mdx)$/, '');
      const source = readFileSync(resolve(ESSAYS, file), 'utf8');
      const frontmatter = source.split(/^---$/m)[1] ?? '';
      const releaseAt = frontmatter.match(/^releaseAt: '?(\d{4}-\d{2}-\d{2})'?\s*$/m)?.[1];
      if (!releaseAt) throw new Error(`${file}: missing or malformed releaseAt`);
      const title = frontmatter.match(/^title: *['"]?(.+?)['"]? *$/m)?.[1];
      if (!title) throw new Error(`${file}: missing title`);
      const updatedAt = frontmatter.match(/^updatedAt: '?(\d{4}-\d{2}-\d{2})'?\s*$/m)?.[1] ?? null;
      const embedPath = frontmatter.match(/^embedPath: '?(\S+?)'?\s*$/m)?.[1] ?? null;
      // Nested and rare, so read with a YAML parser rather than a line match.
      const fields = parse(frontmatter) ?? {};
      const withdrawn = fields.withdrawn ?? null;
      if (withdrawn && !(/^\d{4}-\d{2}-\d{2}$/.test(withdrawn.on ?? '') && withdrawn.reason)) {
        throw new Error(`${file}: withdrawn needs an 'on' date (YYYY-MM-DD) and a 'reason'`);
      }
      return {
        slug,
        title,
        releaseAt,
        updatedAt,
        embedPath,
        withdrawn,
        room: fields.room ?? null,
        secondaryRooms: fields.secondaryRooms ?? [],
        roomAnchor: fields.roomAnchor === true,
        programme: fields.programme ?? null,
        order: typeof fields.order === 'number' ? fields.order : null,
        targetRelease: fields.targetRelease ?? null,
        file,
      };
    });
}

/**
 * Essays split as the site's gate splits them (src/lib/release.ts `isPublic`):
 * released (date arrived, not withdrawn), held (date not arrived) and
 * withdrawn (taken down after publication; each keeps a withdrawn page).
 */
export function partitionEssays(now = new Date()) {
  const all = readEssayReleases();
  const withdrawn = all.filter((essay) => essay.withdrawn);
  const rest = all.filter((essay) => !essay.withdrawn);
  if (showUnreleased()) return { released: rest, held: [], withdrawn };
  const cutoff = today(now);
  return {
    released: rest.filter((essay) => essay.releaseAt <= cutoff),
    held: rest.filter((essay) => essay.releaseAt > cutoff),
    withdrawn,
  };
}
