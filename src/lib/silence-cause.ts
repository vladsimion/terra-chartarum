// The cause of a blank (KAN-564). Terra Sigillata's VACAT verdicts say why a map
// leaves space unrepresented, in the project's own vocabulary: the `silence_state`
// list in docs/handbook/glossary.md, which silence-cause.test.ts holds this to.
const LABELS = {
  non_survival: 'non-survival',
  non_survey: 'non-survey',
  non_request: 'non-request',
  alternative_naming: 'alternative naming',
  outside_frame: 'outside frame',
  source_not_applicable: 'source-not-applicable',
  meaningful_silence: 'meaningful silence',
} as const;

export type SilenceState = keyof typeof LABELS;
export const SILENCE_STATES = Object.keys(LABELS) as SilenceState[];

/** The reader's words for `state`. Throws on anything else, so the page fails to build. */
export function silenceCauseLabel(state: string): string {
  if (Object.hasOwn(LABELS, state)) return LABELS[state as SilenceState];
  throw new Error(`"${state}" is not a silence state (${SILENCE_STATES.join(', ')})`);
}
