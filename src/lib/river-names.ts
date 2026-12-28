/**
 * River names in dated sources (KAN-559). Readers see only forms whose page a
 * person has checked; the rest stay counted, never quoted. Scholars' derivations
 * of the names are held (docs/danube-lands/README.md).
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

export interface River {
  id: string;
  name: string;
  otherNames: string;
  forms: RiverNameForm[];
  awaitingCheck: number;
}

const LANGUAGES: Record<string, string> = { grc: 'Greek', la: 'Latin', cu: 'Slavonic' };
const MODERN: Record<string, string> = { hu: 'Hungarian', de: 'German', uk: 'Ukrainian' };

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

export function buildRivers(forms: Row[], places: Row[], sources: Row[]): River[] {
  const sourceById = new Map(sources.map((row) => [row.source_id, row]));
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
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'ro'));
}

export function getRivers(): River[] {
  const read = (name: string) => {
    const path = join(process.cwd(), 'data', 'danube-lands', `${name}.csv`);
    return parseCsv(readFileSync(path, 'utf8'), path) as Row[];
  };
  return buildRivers(read('hydronym-forms'), read('places'), read('sources'));
}
