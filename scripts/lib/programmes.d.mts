export const PROGRAMMES_DIR: string;
export const PROGRAMME_STATES: string[];
export function readProgrammes(): Array<{ file: string; record: Record<string, unknown> }>;
export function validateProgramme(record: Record<string, unknown>, file: string): string[];
export function validateEssayProgrammes(
  essays: Array<{ slug: string; programme: string | null }>,
  codes: Set<string>,
): string[];
