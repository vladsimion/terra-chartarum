export function timelineEvents(
  source: string,
): Array<{ label: string; href?: string; unlinked?: string }>;
export function timelineLinkProblems(slug: string, source: string, mapIds: Set<string>): string[];
