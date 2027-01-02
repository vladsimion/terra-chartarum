/**
 * Every AdaptiveTimeline event links somewhere or says why it does not.
 *
 * Pure functions over an essay's MDX source, so `editorial:validate` can run
 * them on the files and the tests on fixtures. Whether a linked map is released
 * is checked with the other release states, in release-rules.mjs.
 */
import { collectionLinks } from './release-rules.mjs';

const TIMELINE = /<AdaptiveTimeline\b[\s\S]*?\n\/>/g;
const EVENT = /\{\s*year:[\s\S]*?\n?\s*\}/g;
const field = (event, name) =>
  event.match(new RegExp(`\\b${name}:\\s*(['"\`])(.*?)\\1`))?.[2]?.trim();

/** The events of every AdaptiveTimeline in an essay, in order. */
export function timelineEvents(source) {
  return [...source.matchAll(TIMELINE)].flatMap(([timeline]) =>
    [...timeline.matchAll(EVENT)].map(([event]) => ({
      label: field(event, 'label') ?? '(no label)',
      href: field(event, 'href'),
      unlinked: field(event, 'unlinked'),
    })),
  );
}

/** Anchors an essay's page will have: authored ids and frontmatter notes. */
function anchors(source) {
  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]);
  const notes = [...source.matchAll(/^ {2}- id: (\S+)\n {4}claim:/gm)].map((m) => `note-${m[1]}`);
  return new Set([...ids, ...notes]);
}

/**
 * @param {string} slug
 * @param {string} source
 * @param {Set<string>} mapIds
 * @returns {string[]}
 */
export function timelineLinkProblems(slug, source, mapIds) {
  const known = anchors(source);
  return timelineEvents(source).flatMap(({ label, href, unlinked }) => {
    const at = `${slug}: timeline event '${label}'`;
    if (!href) {
      return unlinked ? [] : [`${at} has no href; link it, or give the reason in unlinked`];
    }
    if (href.startsWith('#') && !known.has(href.slice(1))) {
      return [`${at} links to ${href}, which is not in the essay`];
    }
    return collectionLinks(href)
      .filter((id) => !mapIds.has(id))
      .map((id) => `${at} links to a collection record that does not exist: ${id}`);
  });
}
