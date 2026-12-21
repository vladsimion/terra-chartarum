/**
 * Withdrawal (editorial console D2 / D29, KAN-576).
 *
 * `withdrawn: {on, reason}` takes down an essay or a map that was public. The
 * record leaves rooms, the collection, the Atlas, search, RSS and the sitemap;
 * its address keeps a page giving the date and the reason, marked `noindex`.
 * Putting it back is one edit: remove `withdrawn` and set `releaseAt`.
 */
import { z } from 'astro:content';
import { ISO_DATE } from './release';

export const WithdrawnSchema = z.object({
  on: z.string().regex(ISO_DATE),
  reason: z.string().min(1),
});

/** What a withdrawn page says, computed apart from the markup so it can be tested. */
export interface WithdrawnNotice {
  kind: 'essay' | 'map';
  title: string;
  /** The withdrawal date as written, `YYYY-MM-DD`. */
  on: string;
  /** The same date for reading, e.g. "10 January 2027". */
  onLabel: string;
  reason: string;
  /** The record's rooms, primary first, then the overview of all rooms. */
  links: { href: string; label: string }[];
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function withdrawnNotice(input: {
  kind: 'essay' | 'map';
  title: string;
  withdrawn: { on: string; reason: string };
  rooms: { slug: string; title: string }[];
}): WithdrawnNotice {
  const [y, m, d] = input.withdrawn.on.split('-').map(Number);
  const seen = new Set<string>();
  const rooms = input.rooms.filter((r) => !seen.has(r.slug) && seen.add(r.slug));
  return {
    kind: input.kind,
    title: input.title,
    on: input.withdrawn.on,
    onLabel: `${d} ${MONTHS[m - 1]} ${y}`,
    reason: input.withdrawn.reason,
    links: [
      ...rooms.map((r) => ({ href: `/rooms/${r.slug}/`, label: r.title })),
      { href: '/rooms/', label: 'All seven rooms' },
    ],
  };
}
