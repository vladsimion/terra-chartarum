export function collectionLinks(body: string): string[];
export function mapsTakenOutUnderLiveEssays(
  essays: Array<{ slug: string; live: boolean; body: string }>,
  maps: Array<{
    id: string;
    state: string;
    essaySlug: string;
    relatedEssaySlugs?: string[];
  }>,
): string[];
export function duplicateHeadlines(
  kind: 'essay' | 'map',
  records: Array<{ id: string; live: boolean; room?: string | null; roomAnchor?: boolean }>,
): string[];
