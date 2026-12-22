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
export function today(now?: Date): string;
export function showUnreleased(): boolean;
export function readEssayReleases(): EssayRelease[];
export function partitionEssays(now?: Date): {
  released: EssayRelease[];
  held: EssayRelease[];
  withdrawn: EssayRelease[];
};
