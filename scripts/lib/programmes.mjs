/**
 * Research programme records, `data/programmes/<code>.yaml` (editorial console
 * D21-D24, KAN-576). Each record is the only home of its programme's state;
 * Confluence keeps the dossier narrative and points here.
 * The rules are in ./programme-rules.mjs.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

export {
  PROGRAMME_STATES,
  validateEssayProgrammes,
  validateProgramme,
} from './programme-rules.mjs';

export const PROGRAMMES_DIR = resolve(import.meta.dirname, '../../data/programmes');
/** Every programme record, with the file it came from. */
export function readProgrammes() {
  return readdirSync(PROGRAMMES_DIR)
    .filter((file) => file.endsWith('.yaml'))
    .sort()
    .map((file) => ({
      file,
      record: parse(readFileSync(resolve(PROGRAMMES_DIR, file), 'utf8')) ?? {},
    }));
}
