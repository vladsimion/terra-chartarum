/**
 * The essay apparatus (KAN-571): thesis, notes with locators, changelog and the
 * list of what is still open. Every field is optional and none is a release
 * gate: an essay gains them when it is next touched, and one without them
 * renders exactly as before.
 *
 * The schemas check shape only. Whether a claim is well supported is an
 * editorial judgement (docs/handbook/checklist.md), not something to fail a
 * build over.
 */
import { z } from 'astro:content';
import { ISO_DATE } from './release';

/** The handbook's confidence scale; leave `confidence` out for an unrated claim. */
export const CONFIDENCE = ['secure', 'probable', 'possible', 'conjectural', 'unsupported'] as const;

const text = z.string().trim().min(1);

export const NoteSchema = z
  .object({
    /** Names the note's anchor, `#note-<id>`, so a timeline event can link to it. */
    id: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    claim: text,
    source: text,
    /** Where in the source: a page, folio, sheet, segment or shelfmark. */
    locator: text.optional(),
    url: z.string().url().optional(),
    confidence: z.enum(CONFIDENCE).optional(),
    /**
     * Set only once a person has read the source at the locator: the date, and
     * the copy they read. Without it the page says the locator is unchecked.
     */
    checked: z
      .object({ on: z.string().regex(ISO_DATE), copy: text })
      .strict()
      .optional(),
  })
  .strict()
  .refine((note) => !note.checked || note.locator, {
    message: 'a checked note needs the locator that was checked',
    path: ['locator'],
  });

const VERSION = /^v[1-9]\d*(?:\.[1-9]\d*)?$/;

function versionParts(version: string): [number, number] {
  const [major, minor = '0'] = version.slice(1).split('.');
  return [Number(major), Number(minor)];
}

/** Newest first, so the first entry is the version on the page. */
export const ChangelogSchema = z
  .array(
    z
      .object({
        version: z.string().regex(VERSION, 'version must look like v1 or v1.2'),
        on: z.string().regex(ISO_DATE),
        note: text,
      })
      .strict(),
  )
  .superRefine((entries, ctx) => {
    for (let i = 1; i < entries.length; i += 1) {
      const [newer, older] = [entries[i - 1], entries[i]];
      if (!VERSION.test(newer.version) || !VERSION.test(older.version)) continue;
      const [a, b] = [versionParts(newer.version), versionParts(older.version)];
      const descends = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
      if (!descends || newer.on < older.on) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [i],
          message: `changelog must run newest first: ${newer.version} (${newer.on}) is listed above ${older.version} (${older.on})`,
        });
      }
    }
  });

/** Spread into the essay collection's schema. */
export const apparatusFields = {
  thesis: text.optional(),
  notes: z.array(NoteSchema).default([]),
  changelog: ChangelogSchema.default([]),
  stillOpen: z.array(text).default([]),
};

export type EssayNote = z.infer<typeof NoteSchema>;
export type ChangelogEntry = z.infer<typeof ChangelogSchema>[number];

/** The version on the page, or undefined for an essay that keeps no changelog. */
export function currentVersion(changelog: ChangelogEntry[]): ChangelogEntry | undefined {
  return changelog[0];
}

/** How many locators nobody has yet checked, as a sentence; null when there is no such debt. */
export function locatorDebt(notes: EssayNote[]): string | null {
  const located = notes.filter((note) => note.locator);
  const unchecked = located.filter((note) => !note.checked).length;
  if (unchecked === 0) return null;
  if (unchecked === located.length) {
    return unchecked === 1
      ? 'The locator below has not yet been checked against its source.'
      : `None of the ${unchecked} locators below has yet been checked against its source.`;
  }
  return `${unchecked} of the ${located.length} locators below ${
    unchecked === 1 ? 'has' : 'have'
  } not yet been checked against the source.`;
}
