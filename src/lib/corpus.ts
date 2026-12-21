/**
 * Cross-essay corpus (ATLAS-501) + rich catalogue backbone (ATLAS-801 / KAN-65)
 *
 * A unified list of individual historical maps referenced across the essays,
 * each geolocated (where it depicts / was made) so the atlas can plot the whole
 * corpus on one map + timeline. Coordinates are [lng, lat] (GeoJSON order).
 *
 * This is authored data, not derived - it links a map to its source essay so
 * pins deep-link back into the essay that discusses it. The records live in
 * `data/maps/<id>.yaml`, one file each (KAN-576); this module holds their
 * schema and the release gate over them.
 *
 * The record schema is a *superset*: every field the collection catalogue will
 * eventually surface (cartographer, provenance, bibliography, imagery…) is
 * present but optional/defaulted, so today's 15 seed records validate unchanged.
 * The atlas map only ever consumes the `MapCore` projection (see getCorpusCore),
 * which keeps the heavyweight catalogue metadata out of the inline client
 * payload it ships to every visitor.
 */
import { z } from 'astro:content';
import { ROOM_SLUGS } from '../data/rooms';
import { readMapRecords } from './map-records';
import { ISO_DATE, isPublic, showUnreleased } from './release';
import { WithdrawnSchema } from './withdrawal';

/**
 * An inline citation on a map - a self-contained reference that isn't (yet) in
 * the shared bibliography registry. Records may instead cite a registry entry
 * by its string key; see `MapBibRefSchema` (KAN-70).
 */
export const InlineBibSchema = z.object({
  citation: z.string(),
  url: z.string().optional(),
  author: z.string().optional(),
  year: z.number().optional(),
  title: z.string().optional(),
});

/** A map cites a work either by shared-registry key (string) or inline. */
export const MapBibRefSchema = z.union([z.string(), InlineBibSchema]);
export type MapBibRef = z.infer<typeof MapBibRefSchema>;

/**
 * A reproduction / scan of the map, with attribution + licensing. When a
 * high-resolution tiled source is available (KAN-69), `dziTileSource` (a DeepZoom
 * .dzi produced by scripts/build-map-tiles.mjs) or `iiif` (an IIIF info.json)
 * opts the image into the pan/zoom viewer; `src` stays the static fallback.
 */
export const MapImageSchema = z.object({
  src: z.string(),
  alt: z.string(),
  credit: z.string().optional(),
  license: z.string().optional(),
  dziTileSource: z.string().optional(),
  iiif: z.string().optional(),
});

/**
 * What somebody saw when they had the object in front of them (TC-CAT-2 /
 * KAN-391).
 *
 * The catalogue already carries `dimensions`, `edition`, `state`, `publisher`
 * and `condition` in one flat list, which quietly puts two different kinds of
 * claim on the same footing. An edition is an inference from a bibliography; a
 * fold is something a person looked at. When they sit in the same shape,
 * a record cannot say which of its facts would survive the object being
 * reattributed.
 *
 * So observations live here, and `observedBy` and `observedOn` are **required**.
 * An observation nobody made on no particular day is not an observation, it is
 * an assumption with better formatting - and the usual source of one is dealer
 * copy, which the ticket is explicit may not be the sole authority.
 *
 * Nothing populates this yet. That is the same pattern as `dacia-attestations`:
 * the contract ships ahead of the evidence, so that the day somebody does
 * handle a sheet there is somewhere to put what they saw, and so the audit can
 * report a real gap instead of a hardcoded one.
 */
export const PhysicalObservationSchema = z.object({
  /** What is on the back: blank, letterpress text, a collector's mark, a stamp. */
  verso: z.string().optional(),
  /** Colour as observed, and whether it is original or later. */
  colour: z.string().optional(),
  /** Folds, as an atlas or a folded map carries them. */
  folds: z.string().optional(),
  /** Tears, repairs, backing, trimming - what has been done to the sheet. */
  conditionNotes: z.string().optional(),
  /** Who examined the object. Required: see above. */
  observedBy: z.string().min(1),
  /** ISO date of the examination. Required. */
  observedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Whether the object itself was handled, or only a reproduction of it. */
  basis: z.enum(['object_in_hand', 'high_resolution_image', 'institutional_record']),
});

export type PhysicalObservation = z.infer<typeof PhysicalObservationSchema>;

/**
 * A question this record cannot currently answer (KAN-391 / KAN-392).
 *
 * Both tickets require unresolved state, colour and provenance uncertainty to
 * be *explicit*. An absent field is not explicit - it reads as "nobody got to
 * it yet" whether or not anyone tried. This is how a record says it was looked
 * at and remains open.
 */
export const CatalogueUncertaintySchema = z.object({
  field: z.enum(['edition', 'state', 'colour', 'provenance', 'attribution', 'date']),
  question: z.string().min(1),
  /** What would settle it: a catalogue, a collation, an institution to write to. */
  wouldResolve: z.string().min(1),
});

export type CatalogueUncertainty = z.infer<typeof CatalogueUncertaintySchema>;

/**
 * Whether anybody working on this project can put the object on a table
 * (TC-CAT-2 / KAN-391).
 *
 * `PhysicalObservationSchema` above fixed half of a problem. It gave an
 * examination somewhere to live, so a recorded verso stopped being impossible.
 * It did not give the audit any way to say that an examination is *not going to
 * happen*, and the audit's only two answers are `recorded` and
 * `not_yet_verified`. So the Hereford Mappa Mundi - a cathedral treasure in a
 * case in Hereford - reports its verso as "not yet verified", which reads as
 * work outstanding. Nobody is going to turn it over. The Madaba map is a church
 * floor and has no verso at all.
 *
 * That is the same conflation the observation schema was written to end, one
 * level up: a gap that cannot be closed looks exactly like a gap nobody got to,
 * and an enrichment queue built on the difference ranks them identically.
 *
 * - `held` - in this collection. An examination is available; until somebody
 *   makes one the observation fields are genuinely outstanding.
 * - `institutional` - belongs to a named repository, which `repository` must
 *   record. Reachable through that institution, not from here.
 * - `unlocated` - no impression or witness has been traced. The Honterus
 *   Chorographia is the standing example: "likely Budapest", unconfirmed.
 */
export const CustodySchema = z.enum(['held', 'institutional', 'unlocated']);

export type Custody = z.infer<typeof CustodySchema>;

/**
 * What this record stands for (TC-CAT-3 / KAN-392).
 *
 * `custody` answers "where is it". This answers the prior question the object
 * audit assumes and never asks: is there an *it*.
 *
 * The KAN-392 queue is what forced this. It ranks `mercator` - the Mercator
 * projection - by how much of its edition, state, dimensions, verso and colour
 * have been recorded. A projection has no verso. `eratosthenes` is a map known
 * from Strabo's description and reconstructed by modern scholars; there is no
 * artefact to catalogue and never was. Both sat near the bottom of the queue,
 * which is to say the queue was recommending work that cannot be done, ahead of
 * work that can.
 *
 * The third case is different and must not be folded into the other two.
 * `cassini` and `idrisi` name a *work* - a 182-sheet survey, a treatise
 * surviving in later copies - where real objects exist but this record has not
 * said which one it means. That is genuinely outstanding, and the resolution is
 * to choose a witness, so it stays outstanding rather than becoming exempt.
 *
 * - `object` - a specific artefact. The default, and the only scope the object
 *   audit was written for.
 * - `work` - a work, edition or survey with no witness yet chosen. Physical
 *   criteria stay outstanding; picking a witness is what closes them.
 * - `concept` - a projection, method or modern reconstruction. There is no
 *   artefact, so the physical criteria are a category error rather than a gap.
 */
export const RecordScopeSchema = z.enum(['object', 'work', 'concept']);

export type RecordScope = z.infer<typeof RecordScopeSchema>;

/**
 * The full catalogue record. `MapCoreSchema` below picks the atlas-critical
 * subset; everything outside that subset is optional and defaults to empty so
 * the existing seed data (core fields only) parses without modification.
 */
export const HistoricalMapSchema = z.object({
  // --- Atlas-critical core (mirrored by MapCoreSchema) ---
  id: z.string(),
  // Release control (D13, see ./release.ts): public once this date has
  // arrived, `2099-01-01` held. Required, as on essays - a default would let a
  // new record surface on its first push.
  releaseAt: z.string().regex(ISO_DATE),
  // Taken down after publication (D2): the map leaves every listing and its
  // address keeps a withdrawn page giving this date and reason.
  withdrawn: WithdrawnSchema.optional(),
  title: z.string(),
  year: z.number(), // negative = BC
  essaySlug: z.string(),
  region: z.string(),
  coords: z.tuple([z.number(), z.number()]), // [lng, lat]
  blurb: z.string().optional(),

  // --- Rich catalogue metadata (all optional / defaulted) ---
  cartographer: z.string().optional(), // free-text maker (display fallback)
  cartographerId: z.string().optional(), // link into the cartographer registry
  publisher: z.string().optional(),
  engraver: z.string().optional(),
  edition: z.string().optional(),
  state: z.string().optional(),
  dimensions: z.string().optional(), // e.g. "54 × 41 cm"
  scale: z.string().optional(),
  medium: z.string().optional(), // e.g. "copper engraving, hand-coloured"
  condition: z.string().optional(),
  provenance: z.string().optional(),
  acquisition: z.string().optional(),
  objectType: z.string().optional(),
  sourceObjectId: z.string().optional(),
  repository: z.string().optional(),
  repositoryId: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  rightsStatement: z.string().optional(),
  attribution: z.string().optional(),
  publicationStatus: z.enum(['published_witness', 'reference_only']).optional(),
  /**
   * Physical observation, kept apart from the bibliographic fields above
   * (KAN-391). `dimensions`, `edition`, `state` and `publisher` are what the
   * literature says the object is; this is what somebody saw.
   */
  physicalObservation: PhysicalObservationSchema.optional(),
  /**
   * Whether an examination is available to this project at all (KAN-391).
   * Absent means unclassified, which the audit treats as `held` would be -
   * outstanding - so declaring it is what moves a record, never omitting it.
   */
  custody: CustodySchema.optional(),
  /**
   * Whether there is an artefact behind this record at all (KAN-392). Absent
   * means `object`, so the audit's demands stand until a record says otherwise.
   */
  recordScope: RecordScopeSchema.optional(),
  /** Questions this record has been looked at and still cannot answer. */
  uncertainties: z.array(CatalogueUncertaintySchema).default([]),
  bibliography: z.array(MapBibRefSchema).default([]),
  relatedMapIds: z.array(z.string()).default([]),
  relatedEssaySlugs: z.array(z.string()).default([]),
  images: z.array(MapImageSchema).default([]),
  tags: z.array(z.string()).default([]),
  coveragePath: z.string().optional(), // depicted extent; fragment into the merged coverage.geojson (KAN-74)
  // Seven-room cosmography (TC-102 / KAN-93). Optional here so existing seed
  // records validate unchanged; retro-tagging lands in KAN-94.
  room: z.enum(ROOM_SLUGS).optional(),
  secondaryRooms: z.array(z.enum(ROOM_SLUGS)).max(2).default([]),
  roomAnchor: z.boolean().default(false),
});

export type HistoricalMap = z.infer<typeof HistoricalMapSchema>;

/**
 * The atlas-critical subset - exactly the fields the MapLibre island needs to
 * plot a pin, filter it, and deep-link back to its essay. AtlasMap serialises
 * *this* shape into its inline payload so rich catalogue fields never inflate
 * the bytes every visitor downloads.
 */
export const MapCoreSchema = HistoricalMapSchema.pick({
  id: true,
  title: true,
  year: true,
  essaySlug: true,
  region: true,
  coords: true,
  blurb: true,
});

export type MapCore = z.infer<typeof MapCoreSchema>;

/**
 * Every map record, whatever its release state, read from `data/maps/<id>.yaml`
 * (KAN-576). Validated at module load so a malformed record fails the build,
 * naming its file, rather than the browser.
 *
 * Use this only where held and withdrawn maps must be seen - validation and
 * the withdrawn pages. Every public surface reads `CORPUS` / `getCorpus()`.
 */
export const ALL_MAPS: HistoricalMap[] = readMapRecords()
  .map(({ file, record }) => {
    const parsed = HistoricalMapSchema.safeParse(record);
    if (!parsed.success) {
      throw new Error(
        `data/maps/${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
      );
    }
    return parsed.data;
  })
  // Chronological, then by id so maps of the same year keep a fixed order.
  .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));

/**
 * The public collection: maps whose `releaseAt` has arrived and that are not
 * withdrawn (D13). Rooms, the collection, the Atlas, search and the sitemap all
 * read this. `SHOW_UNRELEASED=1` shows held maps too, as it does held essays; a
 * withdrawn map stays out either way, because withdrawal is a decision about
 * the record rather than about its date.
 */
export const CORPUS: HistoricalMap[] = ALL_MAPS.filter((m) => isPublic(m, showUnreleased()));

export function getCorpus(): HistoricalMap[] {
  return [...CORPUS];
}

/** Maps taken down after publication; each keeps a withdrawn page (D2). */
export function getWithdrawnMaps(): HistoricalMap[] {
  return ALL_MAPS.filter((m) => m.withdrawn);
}

/**
 * Atlas-critical projection (ATLAS-802 / KAN-66). AtlasMap consumes *this* so
 * rich catalogue fields never enter the inline client payload. Sorted like
 * getCorpus for a stable pin/list order.
 */
export function getCorpusCore(): MapCore[] {
  return getCorpus().map((m) => MapCoreSchema.parse(m));
}

/** A public map by id; held and withdrawn maps are not found. */
export function getMapById(id: string): HistoricalMap | undefined {
  return CORPUS.find((m) => m.id === id);
}

export function corpusYearRange(): [number, number] {
  const years = CORPUS.map((m) => m.year);
  return [Math.min(...years), Math.max(...years)];
}

/**
 * Human century label for a signed year (negative = BC), used as a catalogue
 * facet. 600 BC → "6th century BC"; AD 150 → "2nd century"; 1569 → "16th century".
 */
export function centuryLabel(year: number): string {
  const n = Math.ceil(Math.abs(year) / 100);
  const suffix =
    n % 100 >= 11 && n % 100 <= 13
      ? 'th'
      : n % 10 === 1
        ? 'st'
        : n % 10 === 2
          ? 'nd'
          : n % 10 === 3
            ? 'rd'
            : 'th';
  return `${n}${suffix} century${year < 0 ? ' BC' : ''}`;
}
