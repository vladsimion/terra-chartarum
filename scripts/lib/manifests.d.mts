export const EDITORIAL_DIR: string;
export const STAGES: string[];
export function readManifests(): Array<{ dir: string; manifest: Record<string, unknown> }>;
export const TEMPLATE_SLUGS: Set<string>;
export const PACKAGE_WAIVER_ELIGIBLE: Set<string>;
export function manifestCoverage(input: {
  essaySlugs: string[];
  plannedSlugs: string[];
  manifests: Array<{ dir: string; manifest: Record<string, unknown> }>;
}): string[];
export function manifestRules(
  manifest: Record<string, unknown>,
  context: { essayExists: boolean; stageIndex: number; draftIndex: number; roomSlugs: Set<string> },
): string[];
