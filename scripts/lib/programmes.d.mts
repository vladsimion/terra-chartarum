export {
  PROGRAMME_STATES,
  validateEssayProgrammes,
  validateProgramme,
} from './programme-rules.mjs';
export const PROGRAMMES_DIR: string;
export function readProgrammes(): Array<{ file: string; record: Record<string, unknown> }>;
