export interface EssayRelease {
  slug: string;
  title: string;
  releaseAt: string;
  updatedAt: string | null;
  embedPath: string | null;
  withdrawn: { on: string; reason: string } | null;
  room: string | null;
  secondaryRooms: string[];
  roomAnchor: boolean;
  programme: string | null;
  order: number | null;
  targetRelease: string | null;
  file: string;
}
export const PRIVATE_PREVIEW_PROJECT: string;
export function assertPreviewIsPrivate(env?: Record<string, string | undefined>): void;
export function today(now?: Date): string;
export function showUnreleased(): boolean;
export function readEssayReleases(): EssayRelease[];
export function partitionEssays(now?: Date): {
  released: EssayRelease[];
  held: EssayRelease[];
  withdrawn: EssayRelease[];
};
