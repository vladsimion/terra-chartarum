/**
 * Release states the build refuses (editorial console D14, D17 / KAN-576).
 *
 * Pure functions over plain records, so `editorial:validate` can run them on
 * the files and the tests can run them on fixtures. The editorial console runs
 * the same checks before it commits; this is the backstop.
 */

/** Map ids linked as `/collection/<id>/` in essay text, each once, in order. */
export function collectionLinks(body) {
  const ids = [...body.matchAll(/\/collection\/([a-z0-9]+(?:-[a-z0-9]+)*)\//g)].map((m) => m[1]);
  return [...new Set(ids)];
}

/**
 * A held or withdrawn map must not be used by a live essay (D14): through the
 * map's `essaySlug` or `relatedEssaySlugs`, or a `/collection/<id>/` link in
 * the essay's text. One message per map, naming every essay that uses it.
 *
 * @param {{slug: string, live: boolean, body: string}[]} essays
 * @param {{id: string, state: 'live'|'held'|'withdrawn', essaySlug: string, relatedEssaySlugs?: string[]}[]} maps
 * @returns {string[]}
 */
export function mapsTakenOutUnderLiveEssays(essays, maps) {
  const live = essays.filter((essay) => essay.live);
  const linkedFromText = new Map();
  for (const essay of live) {
    for (const id of collectionLinks(essay.body)) {
      linkedFromText.set(id, [...(linkedFromText.get(id) ?? []), essay.slug]);
    }
  }
  const liveSlugs = new Set(live.map((essay) => essay.slug));
  const errors = [];
  for (const map of maps) {
    if (map.state === 'live') continue;
    const users = new Set([
      ...[map.essaySlug, ...(map.relatedEssaySlugs ?? [])].filter((slug) => liveSlugs.has(slug)),
      ...(linkedFromText.get(map.id) ?? []),
    ]);
    if (users.size === 0) continue;
    const names = [...users]
      .sort()
      .map((slug) => `'${slug}'`)
      .join(', ');
    errors.push(
      `${map.state} map '${map.id}' is used by live essay${users.size > 1 ? 's' : ''} ${names}; ` +
        `release the map, or take it out of those essays first`,
    );
  }
  return errors;
}

/**
 * At most one live headline (`roomAnchor: true`) per primary room, counted
 * separately for essays and for maps (D17).
 *
 * @param {'essay'|'map'} kind
 * @param {{id: string, live: boolean, room?: string|null, roomAnchor?: boolean}[]} records
 * @returns {string[]}
 */
export function duplicateHeadlines(kind, records) {
  const byRoom = new Map();
  for (const record of records) {
    if (!record.live || !record.roomAnchor || !record.room) continue;
    byRoom.set(record.room, [...(byRoom.get(record.room) ?? []), record.id]);
  }
  return [...byRoom]
    .filter(([, ids]) => ids.length > 1)
    .map(
      ([room, ids]) =>
        `room '${room}' has ${ids.length} live headline ${kind}s (${ids.join(', ')}); ` +
        `keep roomAnchor on one`,
    );
}
