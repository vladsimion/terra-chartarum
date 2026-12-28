/**
 * River names in dated sources (KAN-559). Readers see only forms whose page a
 * person has checked; the rest stay counted, never quoted. The same holds for
 * scholars' explanations of how a name reached Romanian.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from '../../scripts/lib/registry-integrity.mjs';

type Row = Record<string, string>;

export interface RiverNameForm {
  id: string;
  form: string;
  lang: string;
  language: string;
  date: string;
  source: string;
  sourceUrl: string;
  locator: string;
  confidence: string;
  contested: boolean;
  note: string;
}

export interface RiverNamePath {
  id: string;
  path: string;
  source: string;
  sourceUrl: string;
  locator: string;
  note: string;
}

export interface River {
  id: string;
  name: string;
  otherNames: string;
  forms: RiverNameForm[];
  awaitingCheck: number;
  paths: RiverNamePath[];
}

const LANGUAGES: Record<string, string> = {
  grc: 'Greek',
  la: 'Latin',
  cu: 'Slavonic',
  ro: 'Romanian',
};
const MODERN: Record<string, string> = { hu: 'Hungarian', de: 'German', uk: 'Ukrainian' };

const PATHS: Record<string, string> = {
  direct: 'Directly from the ancient name',
  via_slavic: 'Through Slavic',
  via_hungarian: 'Through Hungarian',
};

/** An EDTF year or day; negative years are astronomical, so -0439 is 440 BC. */
const year = (value: string): number => Number.parseInt(value, 10);

export function formatSpan(from: string, to: string): string {
  const [a, b] = [year(from), year(to)];
  const circa = from.endsWith('~') || to.endsWith('~') ? 'c. ' : '';
  if (b <= 0) return `${circa}${a === b ? 1 - a : `${1 - a}–${1 - b}`} BC`;
  if (a <= 0) return `${circa}${1 - a} BC – AD ${b}`;
  const era = a < 1000 ? 'AD ' : '';
  return `${circa}${era}${a === b ? a : `${a}–${b}`}`;
}

export function buildRivers(
  forms: Row[],
  places: Row[],
  sources: Row[],
  derivations: Row[] = [],
  evidence: Row[] = [],
): River[] {
  const sourceById = new Map(sources.map((row) => [row.source_id, row]));
  const pathsOf = (riverId: string): RiverNamePath[] =>
    derivations
      .filter((row) => row.river_id === riverId)
      .flatMap((row) =>
        evidence
          .filter(
            (item) => item.target_id === row.derivation_id && item.locator_state === 'verified',
          )
          .map((item) => {
            const source = sourceById.get(item.source_id);
            if (!source) throw new Error(`${item.evidence_id}: unknown source '${item.source_id}'`);
            // An `other` path has no fixed name: its note opens with one, as "Name. Text".
            const [opening, ...rest] = row.reader_note.split('. ');
            const isOther = row.path === 'other';
            const path = isOther ? opening : PATHS[row.path];
            if (!path) throw new Error(`${row.derivation_id}: no name for '${row.path}'`);
            return {
              id: row.derivation_id,
              path,
              source: source.short_title,
              sourceUrl: source.digital_copy,
              locator: item.locator,
              note: isOther ? rest.join('. ') : row.reader_note,
            };
          }),
      );
  return places
    .filter((place) => place.place_type === 'river')
    .map((place) => {
      const own = forms.filter((row) => row.river_id === place.place_id);
      const checked = own.filter((row) => row.locator_state === 'verified');
      return {
        id: place.place_id,
        name: place.reference_name,
        otherNames: place.names
          .split('|')
          .map((entry) => entry.split(':'))
          .filter(([code]) => MODERN[code])
          .map(([code, name]) => `${name} in ${MODERN[code]}`)
          .join(', '),
        forms: checked
          .sort(
            (a, b) => year(a.valid_from) - year(b.valid_from) || a.form_id.localeCompare(b.form_id),
          )
          .map((row) => {
            const source = sourceById.get(row.source_id);
            if (!source) throw new Error(`${row.form_id}: unknown source '${row.source_id}'`);
            const language = LANGUAGES[row.form_language];
            if (!language) throw new Error(`${row.form_id}: no name for '${row.form_language}'`);
            return {
              id: row.form_id,
              form: row.form,
              lang: row.form_language,
              language,
              date: formatSpan(row.valid_from, row.valid_to),
              source: source.short_title,
              sourceUrl: source.digital_copy,
              locator: row.locator,
              confidence: row.confidence,
              contested: row.contested === 'yes',
              note: row.reader_note,
            };
          }),
        awaitingCheck: own.length - checked.length,
        paths: pathsOf(place.place_id),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ro'));
}

export function getRivers(): River[] {
  const read = (name: string) => {
    const path = join(process.cwd(), 'data', 'danube-lands', `${name}.csv`);
    return parseCsv(readFileSync(path, 'utf8'), path) as Row[];
  };
  return buildRivers(
    read('hydronym-forms'),
    read('places'),
    read('sources'),
    read('hydronym-derivations'),
    read('evidence'),
  );
}
