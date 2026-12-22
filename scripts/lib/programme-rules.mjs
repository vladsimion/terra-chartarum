/**
 * The rules of a programme record (editorial console D21-D24), apart from the
 * code that reads the files, so the console can run them in the browser before
 * it commits (KAN-579).
 *
 * States run concept -> registered -> active -> parked -> completed, with
 * retired reachable from any of them. Gating ("corpus-gated") is a note, not a
 * state.
 */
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
