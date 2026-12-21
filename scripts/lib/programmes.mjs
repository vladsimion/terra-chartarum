/**
 * Research programme records, `data/programmes/<code>.yaml` (editorial console
 * D21-D24, KAN-576). Each record is the only home of its programme's state;
 * Confluence keeps the dossier narrative and points here.
 *
 * States run concept -> registered -> active -> parked -> completed, with
 * retired reachable from any of them. Gating ("corpus-gated") is a note, not a
 * state.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';

export const PROGRAMMES_DIR = resolve(import.meta.dirname, '../../data/programmes');
export const PROGRAMME_STATES = [
  'concept',
  'registered',
  'active',
  'parked',
  'completed',
  'retired',
];
/** From `registered` on, a programme has a dossier and a Jira epic (D23). */
const NEEDS_DOSSIER = new Set(['registered', 'active', 'parked', 'completed']);
const CODE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

/** Problems with one record, as sentences naming the file. */
export function validateProgramme(record, file) {
  const label = `programmes/${file}`;
  const errors = [];
  if (!CODE.test(record.code ?? '')) errors.push(`${label}: code must be a lowercase slug`);
  else if (`${record.code}.yaml` !== file)
    errors.push(`${label}: code '${record.code}' does not match its file name`);
  if (!record.title) errors.push(`${label}: title missing`);
  if (!PROGRAMME_STATES.includes(record.state)) {
    errors.push(`${label}: state '${record.state}' is not one of ${PROGRAMME_STATES.join(', ')}`);
  }
  if (record.state === 'parked' && !record.restart_condition) {
    errors.push(`${label}: a parked programme needs a restart_condition`);
  }
  if (NEEDS_DOSSIER.has(record.state)) {
    if (!/^https:\/\/\S+$/.test(record.dossier ?? '')) {
      errors.push(`${label}: a ${record.state} programme needs a dossier (Confluence URL)`);
    }
    if (!/^[A-Z][A-Z0-9]*-\d+$/.test(record.jira_epic ?? '')) {
      errors.push(`${label}: a ${record.state} programme needs a jira_epic (e.g. KAN-510)`);
    }
  }
  return errors;
}

/** An essay's `programme` must name exactly one existing record (D24). */
export function validateEssayProgrammes(essays, codes) {
  return essays
    .filter((essay) => essay.programme && !codes.has(essay.programme))
    .map(
      (essay) =>
        `essay '${essay.slug}' names programme '${essay.programme}', which has no record in data/programmes/`,
    );
}
