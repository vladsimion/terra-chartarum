import { defineCollection, z } from 'astro:content';
import { ROOM_SLUGS } from '../data/rooms';
import { apparatusFields } from '../lib/apparatus';
import { HandbookDocFields } from '../lib/handbook';
import { WithdrawnSchema } from '../lib/withdrawal';

// Canonical meta-lens dimensions (see registry.ts crosswalk, §5 of the plan).
export const CANONICAL_DIMENSIONS = [
  'measure',
  'witness',
  'use',
  'cosmos',
  'power',
  'silence',
] as const;

const essays = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    summary: z.string(),
    cover: z.string(), // path under /public (e.g. /covers/cartography.svg)
    hero: z.string().optional(), // optional in-essay hero; distinct from the gallery cover
    // 'legacy' essays are rendered verbatim from public/embed/<slug>/ via the
    // host route's isolation boundary; 'native' essays are authored in MDX.
    status: z.enum(['legacy', 'native']).default('native'),
    embedPath: z.string().optional(), // legacy only: /embed/<slug>/index.html
    eras: z.array(z.string()).default([]),
    regions: z.array(z.string()).default([]),
    lenses: z.array(z.string()).default([]), // native/original axis names
    yearFrom: z.number(),
    yearTo: z.number(),
    mapCount: z.number().optional(),
    readingMinutes: z.number().optional(),
    accent: z.string().optional(), // CSS color for per-essay identity
    order: z.number().default(0),
    featured: z.boolean().default(false),
    // Seven-room cosmography (TC-102 / KAN-93). `room` is the essay's primary
    // room and is REQUIRED - the build fails on a missing or non-canonical slug.
    // `secondaryRooms` (0–2) lets an essay also surface in adjacent rooms;
    // `roomAnchor` marks the essay that headlines its room.
    room: z.enum(ROOM_SLUGS),
    secondaryRooms: z.array(z.enum(ROOM_SLUGS)).max(2).default([]),
    roomAnchor: z.boolean().default(false),
    // Section-level room tagging (TC-104 / KAN-95). A single chapter of an essay
    // can belong to room(s) other than the essay's primary room, so it surfaces
    // on those room pages via a deep link. Each `id` MUST match an anchor in the
    // rendered essay body - a native <Section id> heading or a legacy embed's
    // section id - so the room page can link straight to that chapter.
    sections: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          room: z.enum(ROOM_SLUGS),
          secondaryRooms: z.array(z.enum(ROOM_SLUGS)).max(2).default([]),
          roomAnchor: z.boolean().default(false),
        }),
      )
      .default([]),
    publishedAt: z.string(),
    updatedAt: z.string(),
    // Build-time release gate (KAN-263, see ../lib/release.ts). The essay is
    // built into the site only once `releaseAt` <= the build date; '2099-01-01'
    // means unscheduled. Required - a default would let a new essay surface on
    // its first push. Distinct from `publishedAt` (the editorial date of
    // record) and from `status` above, which is a render mode, not a workflow
    // state.
    releaseAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    // The intended publication date of an essay whose release is gated on
    // scholarly work rather than on a date (KAN-509). Deliberately NOT a gate:
    // `releaseAt` alone decides visibility, so writing an intention here can
    // never publish anything. It exists so the programme stream - the essays
    // that release on the 15th when their gates close - is visible to the
    // build and the corpus report instead of living only in a plan. Only
    // meaningful while `releaseAt` is unscheduled; `validateTargetRelease`
    // in ../lib/release.ts refuses it on a dated essay, where the date is
    // already the schedule and a second one would contradict it.
    targetRelease: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    // Taken down after publication (editorial console D2, see
    // ../lib/withdrawal.ts). The essay leaves every listing; its address keeps a
    // withdrawn page with this date and reason.
    withdrawn: WithdrawnSchema.optional(),
    // The research programme this essay belongs to (D24): the code of one
    // record in data/programmes/. Checked by `editorial:validate`.
    programme: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    // Harmonized meta-lens scores, normalized 0-1 (additive, optional).
    metaScores: z.record(z.enum(CANONICAL_DIMENSIONS), z.number().min(0).max(1)).optional(),
    // Thesis, notes with locators, changelog and still-open list (KAN-571, see
    // ../lib/apparatus.ts). All optional; the essay layout renders what is there.
    ...apparatusFields,
  }),
});

/**
 * Atlas Handbook documents (ATLAS-1216 / KAN-412).
 *
 * Frontmatter is validated here; the cross-field rules and the whole-corpus
 * checks live in `src/lib/handbook.ts` and run in the projection, because a
 * duplicate route or an unresolved reference is only visible with every document
 * in hand. A Pattern A record leaves its body empty and names `sourcePath`: the
 * prose stays in the repository document it came from, so publishing never
 * creates a second copy to drift.
 */
const handbook = defineCollection({
  type: 'content',
  schema: HandbookDocFields.extend({
    /** Pattern A only: the repository Markdown this page projects. */
    sourcePath: z.string().optional(),
  }),
});

export const collections = { essays, handbook };
