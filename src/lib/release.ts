/**
 * Staged essay release (KAN-263).
 *
 * The site is fully static: Cloudflare Pages rebuilds on a push to `main` and
 * every morning through a deploy hook (.github/workflows/daily-build.yml,
 * KAN-576). The gate below is evaluated once, at build time - a record whose
 * `releaseAt` date has arrived goes live with that day's build. Maps pass the
 * same gate (`isPublic`), and a withdrawn record is out whatever its date.
 *
 * `releaseAt` is distinct from `publishedAt`, which is the essay's editorial
 * date of record and only orders the RSS feed.
 */

/** The date an essay carries when it has no scheduled release. */
export const UNSCHEDULED = '2099-01-01';

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A record taken down after publication (editorial console D2). */
export interface Withdrawal {
  on: string;
  reason: string;
}

/** Today's date as `YYYY-MM-DD`, in the build machine's local timezone. */
export function today(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * True once the release date has arrived. Zero-padded ISO dates sort
 * lexicographically, so a string compare is both correct and timezone-free.
 */
export function isReleased(releaseAt: string, now: Date = new Date()): boolean {
  if (!ISO_DATE.test(releaseAt)) {
    throw new Error(`releaseAt must be YYYY-MM-DD, received '${releaseAt}'`);
  }
  return releaseAt <= today(now);
}

/**
 * Local authoring escape hatch: `SHOW_UNRELEASED=1 npm run dev` renders the
 * whole collection so embargoed essays can still be edited and previewed. The
 * only Cloudflare Pages project that may set it is the private preview behind
 * Access (`assertPreviewIsPrivate`), so production and branch previews both
 * apply the gate.
 *
 * Read from `process.env`, not `import.meta.env`: Vite only surfaces `.env`
 * files there, so a shell-supplied variable would silently do nothing. The gate
 * runs server-side only (Astro frontmatter), but the guard keeps it inert if
 * this module ever reaches a client bundle - where it must fail closed.
 */
/**
 * A held essay may declare the date it is *intended* to publish on, so the
 * programme stream is recorded where the build can see it. The intention must
 * never be mistaken for the gate, which is why it is refused on an essay that
 * already carries a real `releaseAt`: there the date is the schedule, and a
 * second one would be a contradiction rather than a plan.
 *
 * Returns the problem as a sentence, or `null` when the pair is coherent.
 */
export function validateTargetRelease(
  releaseAt: string,
  targetRelease: string | undefined,
): string | null {
  if (targetRelease === undefined) return null;
  if (!ISO_DATE.test(targetRelease)) {
    return `targetRelease must be YYYY-MM-DD, received '${targetRelease}'`;
  }
  if (releaseAt !== UNSCHEDULED) {
    return `targetRelease is only meaningful while an essay is unscheduled; this one releases on ${releaseAt}`;
  }
  return null;
}

export function showUnreleased(): boolean {
  return typeof process !== 'undefined' && process.env?.SHOW_UNRELEASED === '1';
}

/**
 * Whether a record - an essay or a map - belongs on the public site: its
 * release date has arrived (or `showHeld` is set, for local authoring) and it
 * has not been withdrawn. Withdrawal wins over everything: a withdrawn record
 * leaves every listing and keeps only its withdrawn page.
 */
export function isPublic(
  record: { releaseAt: string; withdrawn?: Withdrawal },
  showHeld = false,
  now: Date = new Date(),
): boolean {
  if (record.withdrawn) return false;
  return showHeld || isReleased(record.releaseAt, now);
}
