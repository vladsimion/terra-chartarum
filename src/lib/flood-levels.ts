/**
 * The printed heights and the treaty levels behind Ada Kaleh's contour figure
 * (KAN-517).
 *
 * The figure compares numbers. It does not draw a shoreline: the sheet gives a
 * dozen spot heights and hachures, which are too little to interpolate a lake from,
 * and the maps that would have carried the real line have not been found
 * (docs/editorial/ada-kaleh/flood-contour.md).
 *
 * Heights are read off the Spezialkarte sheet 6169 as corrected to 1917. `x` and
 * `y` place each on public/images/ada-kaleh/sheet-1917.jpg, in its 1600 x 1000 px.
 */
export interface SpotHeight {
  name: string;
  metres: number;
  x: number;
  y: number;
}

export const FRAME = { width: 1600, height: 1000 } as const;

/** Lowest first. */
export const SPOT_HEIGHTS: readonly SpotHeight[] = [
  { name: 'the bank below Vârciorova', metres: 44, x: 1278, y: 543 },
  { name: "the island's western tip", metres: 45, x: 785, y: 494 },
  { name: 'Ada Kaleh', metres: 48, x: 1040, y: 550 },
  { name: 'the Crown Chapel', metres: 51, x: 440, y: 512 },
  { name: 'the road at Vârciorova', metres: 51, x: 1172, y: 426 },
  { name: 'Zsupány', metres: 63, x: 200, y: 304 },
  { name: 'Tuffás', metres: 69, x: 448, y: 128 },
];

export interface TreatyLevel {
  metres: number;
  rule: string;
}

/** The levels set by the agreement and convention of 30 November 1963. */
export const TREATY_LEVELS: readonly TreatyLevel[] = [
  { metres: 68, rule: 'the upper limit of flooded land' },
  { metres: 69.5, rule: 'the highest water allowed at the dam' },
  { metres: 70.5, rule: 'the line below which a building counts as lost' },
];

export const MIN_LEVEL = 42;
export const MAX_LEVEL = 71;

export const covered = (level: number): SpotHeight[] =>
  SPOT_HEIGHTS.filter((spot) => spot.metres <= level);

/** The highest treaty level reached, or undefined below all of them. */
export const treatyLevelAt = (level: number): TreatyLevel | undefined =>
  TREATY_LEVELS.filter((line) => line.metres <= level).at(-1);

/** The figure's readout: the whole state in words, so nothing rests on colour. */
export function describeLevel(level: number): string {
  const under = covered(level);
  const line = treatyLevelAt(level);
  const heights =
    under.length === 0
      ? 'Every printed height stands above it'
      : under.length === SPOT_HEIGHTS.length
        ? 'Every printed height is at or below it'
        : `${under.length} of ${SPOT_HEIGHTS.length} printed heights are at or below it, the highest at ${under.at(-1)!.name}`;
  const reached = line
    ? line.metres === level
      ? ` This is ${line.rule}.`
      : ` It is past ${line.metres.toFixed(2)} m, ${line.rule}.`
    : '';
  return `${level.toFixed(2)} m. ${heights}.${reached}`;
}
