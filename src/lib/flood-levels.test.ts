import { describe, expect, it } from 'vitest';
import {
  FRAME,
  MAX_LEVEL,
  MIN_LEVEL,
  SPOT_HEIGHTS,
  TREATY_LEVELS,
  covered,
  describeLevel,
  treatyLevelAt,
} from './flood-levels';

describe('flood levels (KAN-517)', () => {
  it('lists heights from the lowest up, each inside the frame and the range', () => {
    const metres = SPOT_HEIGHTS.map((spot) => spot.metres);
    expect(metres).toEqual([...metres].sort((a, b) => a - b));
    for (const spot of SPOT_HEIGHTS) {
      expect(spot.x).toBeGreaterThan(0);
      expect(spot.x).toBeLessThan(FRAME.width);
      expect(spot.y).toBeGreaterThan(0);
      expect(spot.y).toBeLessThan(FRAME.height);
      expect(spot.metres).toBeGreaterThan(MIN_LEVEL);
      expect(spot.metres).toBeLessThan(MAX_LEVEL);
    }
  });

  it('keeps the levels of the 1963 texts', () => {
    expect(TREATY_LEVELS.map((line) => line.metres)).toEqual([68, 69.5, 70.5]);
  });

  it('covers a height once the level reaches it', () => {
    expect(covered(47.5).map((spot) => spot.name)).not.toContain('Ada Kaleh');
    expect(covered(48).map((spot) => spot.name)).toContain('Ada Kaleh');
    expect(covered(68).map((spot) => spot.name)).not.toContain('Tuffás');
    expect(covered(70.5)).toHaveLength(SPOT_HEIGHTS.length);
  });

  it('names the highest treaty level reached', () => {
    expect(treatyLevelAt(67.5)).toBeUndefined();
    expect(treatyLevelAt(69)?.metres).toBe(68);
    expect(treatyLevelAt(71)?.metres).toBe(70.5);
  });

  it('puts the whole state in words', () => {
    expect(describeLevel(42)).toBe('42.00 m. Every printed height stands above it.');
    expect(describeLevel(48)).toBe(
      '48.00 m. 3 of 7 printed heights are at or below it, the highest at Ada Kaleh.',
    );
    expect(describeLevel(68)).toContain('This is the upper limit of flooded land.');
    expect(describeLevel(69)).toContain('It is past 68.00 m');
    expect(describeLevel(70.5)).toContain('Every printed height is at or below it');
  });
});
