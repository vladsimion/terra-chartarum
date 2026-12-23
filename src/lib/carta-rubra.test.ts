import { describe, expect, it } from 'vitest';
import { distortion, getCartaRubraMethod, getCartaRubraPackage } from './carta-rubra';

describe('Carta Rubra methods', () => {
  it('reads every method from one table and stays unpublished', () => {
    const data = getCartaRubraPackage();
    expect(data.units).toHaveLength(22);
    expect(data.methods.every((method) => method.units.length === 22)).toBe(true);
    expect(data.publicReady).toBe(false);
  });

  it('shows what each rule does to the same people', () => {
    expect(distortion('plurality_fill', 'romanian')).toBe(13.8);
    expect(distortion('condensed_density', 'romanian')).toBe(0);
    expect(distortion('town_circles', 'hungarian')).toBe(33.1);
    expect(getCartaRubraMethod('condensed_density').blankShareOfLand).toBe(48.5);
  });

  it('points at the shared frontier and holds no geometry', () => {
    expect(getCartaRubraPackage().frontier.layerId).toBe('dacia-treaty-frontiers');
    expect(JSON.stringify(getCartaRubraPackage())).not.toContain('"coordinates"');
  });
});
