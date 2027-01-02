import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getGeoLayers } from './geo';

interface GisFeature {
  id: string;
  geometry: { type: string; coordinates: unknown };
  properties: Record<string, string | number>;
}

/** The compiled asset, which is what the Atlas actually fetches. */
function layer(id: string): GisFeature[] {
  const url = getGeoLayers().find((entry) => entry.id === id)?.url;
  if (!url) throw new Error(`no registered layer ${id}`);
  return JSON.parse(readFileSync(join(process.cwd(), 'public', url), 'utf-8')).features;
}

function at(features: GisFeature[], year: number): string[] {
  return features
    .filter(
      (feature) =>
        Number(feature.properties.valid_from) <= year &&
        year <= Number(feature.properties.valid_to),
    )
    .map((feature) => feature.id);
}

describe('shared Dacia GIS layers (KAN-341, KAN-342, KAN-343)', () => {
  it('never claims a feature was digitised from a source', () => {
    // The whole family is drawn or derived. A layer that quietly upgraded its
    // provenance would be claiming an authority nobody has established.
    for (const id of [
      'dacia-roman-sites',
      'dacia-roman-network',
      'dacia-limes-sites',
      'dacia-limes-lines',
      'dacia-principalities',
      'dacia-josephinian-sheets',
      'dacia-treaty-frontiers',
    ]) {
      for (const feature of layer(id)) {
        expect(feature.properties.geometry_provenance).not.toBe('source_geometry');
        expect(feature.properties.geometry_provenance).not.toBe('georeferenced_source');
      }
    }
  });

  it('shows a principality phase only while it existed', () => {
    const phases = layer('dacia-principalities');

    // Habsburg Oltenia exists between Passarowitz and Belgrade and at no other
    // time. A layer that showed it in 1600 would be the timeless polygon this
    // one was built to avoid.
    expect(at(phases, 1600)).not.toContain('pp-oltenia-1718');
    expect(at(phases, 1730)).toContain('pp-oltenia-1718');
    expect(at(phases, 1800)).not.toContain('pp-oltenia-1718');

    // And Wallachia is the other half of that same fact: it holds Oltenia
    // before 1718 and after 1739, and the reduced phase stands in between.
    expect(at(phases, 1600)).toContain('pp-wallachia-1526');
    expect(at(phases, 1730)).toContain('pp-wallachia-1718');
    expect(at(phases, 1800)).toContain('pp-wallachia-1739');

    // Bessarabia is Russian only after 1812, and Bukovina Habsburg only after 1775.
    expect(at(phases, 1770)).not.toContain('pp-bukovina-1775');
    expect(at(phases, 1800)).toContain('pp-bukovina-1775');
    expect(at(phases, 1800)).not.toContain('pp-bessarabia-1812');
    expect(at(phases, 1820)).toContain('pp-bessarabia-1812');

    // The Budjak is Ottoman, not Moldavian, until Russia takes it with the rest.
    expect(at(phases, 1530)).not.toContain('pp-budjak-1538');
    expect(at(phases, 1700)).toContain('pp-budjak-1538');
    expect(at(phases, 1820)).not.toContain('pp-budjak-1538');

    // Southern Bessarabia changes hands in 1856, on both sides of the line.
    expect(at(phases, 1857)).toEqual(
      expect.arrayContaining(['pp-moldavia-1856', 'pp-bessarabia-1856']),
    );
    expect(at(phases, 1857)).not.toContain('pp-bessarabia-1812');
  });

  it('puts each town in one territory, on the right side of the border', () => {
    const phases = layer('dacia-principalities');
    const inside = (ring: number[][], [x, y]: [number, number]) =>
      ring.reduce((odd, [ax, ay], i) => {
        const [bx, by] = ring[(i + 1) % ring.length];
        return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
      }, false);
    const holders = (town: [number, number], year: number) =>
      phases
        .filter((f) => at([f], year).length === 1)
        .filter((f) => inside((f.geometry as { coordinates: number[][][] }).coordinates[0], town))
        .map((f) => String(f.properties.id));

    const bolgrad: [number, number] = [28.61, 45.68];
    expect(holders(bolgrad, 1530)).toEqual(['pp-moldavia-1526']);
    expect(holders(bolgrad, 1700)).toEqual(['pp-budjak-1538']);
    expect(holders(bolgrad, 1830)).toEqual(['pp-bessarabia-1812']);
    // The commissioners of 1857 drew the line north of Bolgrad.
    expect(holders(bolgrad, 1857)).toEqual(['pp-moldavia-1856']);

    expect(holders([30.35, 46.19], 1857)).toEqual(['pp-bessarabia-1856']); // Cetatea Albă
    expect(holders([26.25, 47.65], 1700)).toEqual(['pp-moldavia-1538']); // Suceava
    expect(holders([26.25, 47.65], 1800)).toEqual(['pp-bukovina-1775']);
    expect(holders([23.8, 44.32], 1730)).toEqual(['pp-oltenia-1718']); // Craiova
    expect(holders([25.6, 45.65], 1730)).toEqual(['pp-transylvania-1699']); // Brașov
    expect(holders([27.18, 45.7], 1700)).toEqual(['pp-moldavia-1538']); // Focșani
  });

  it('gives one polity one extent at any moment', () => {
    const byPolity = new Map<string, GisFeature[]>();
    for (const feature of layer('dacia-principalities')) {
      const polity = String(feature.properties.polity_id);
      byPolity.set(polity, [...(byPolity.get(polity) ?? []), feature]);
    }
    for (const [polity, features] of byPolity) {
      for (let year = 1526; year <= 1859; year += 1) {
        const held = at(features, year);
        expect(held.length, `${polity} holds ${held.length} extents in ${year}`).toBeLessThan(2);
      }
    }
  });

  it('joins every Roman site to the corpus place it stands on', () => {
    const sites = layer('dacia-roman-sites');
    expect(sites.length).toBeGreaterThan(0);
    for (const site of sites) {
      expect(String(site.properties.place_id)).toMatch(/^plc-/);
      expect(site.geometry.type).toBe('Point');
    }
  });

  it('separates the joined frontier lines from roads with a published course', () => {
    const network = layer('dacia-roman-network');
    const roads = network.filter((feature) => feature.properties.feature_type === 'road');
    const limites = layer('dacia-limes-lines');
    expect(roads).toHaveLength(network.length);

    expect(roads.length).toBeGreaterThan(0);
    expect(limites.length).toBeGreaterThan(0);
    // A road has a published course; a frontier line only joins sites, and says so.
    for (const road of roads) {
      expect(Number(road.properties.stations)).toBeGreaterThanOrEqual(2);
      expect(road.properties.geometry_provenance).toBe('scholarly_reconstruction');
      expect(road.properties.rights_status).toBe('cc_by');
      expect(String(road.properties.citation)).toContain('Itiner-e');
      // Most of every course is conjectured, and the feature says how much is not.
      expect(Number(road.properties.certain_km)).toBeLessThan(Number(road.properties.length_km));
    }
    for (const limes of limites) {
      expect(limes.properties.rights_status).toBe('cc_by_sa');
      expect(limes.properties.geometry_provenance).toBe('editorial_reconstruction');
    }
  });

  it('shows a treaty frontier only while it held', () => {
    const frontiers = layer('dacia-treaty-frontiers');

    // The Second Vienna Award line existed between 1940 and 1944 and at no
    // other time; the Trianon frontier it displaced is absent while it held.
    expect(at(frontiers, 1930)).not.toContain('tf-seg-northern-transylvania-1940');
    expect(at(frontiers, 1942)).toContain('tf-seg-northern-transylvania-1940');
    expect(at(frontiers, 1942)).not.toContain('tf-seg-transylvania-1920');
    expect(at(frontiers, 1930)).toContain('tf-seg-transylvania-1920');

    // The 1947 restoration is open-ended: it is the frontier still in force.
    expect(at(frontiers, 2000)).toContain('tf-seg-transylvania-1947');

    // No line is timeless.
    for (const feature of frontiers) {
      expect(Number(feature.properties.valid_from)).toBeGreaterThanOrEqual(1829);
    }
  });

  it('keeps competing lines apart instead of averaging them', () => {
    const frontiers = layer('dacia-treaty-frontiers');
    const contested = frontiers.filter((feature) => feature.properties.has_alternative);

    // Two claims on the same moment, each naming the other, and typed
    // differently: one is an instrument and one is an argument.
    expect(contested.length).toBe(2);
    const types = new Set(contested.map((feature) => feature.properties.line_type));
    expect(types).toEqual(new Set(['treaty_line', 'proposal']));

    for (const feature of contested) {
      const other = frontiers.find((entry) => entry.id === feature.properties.alternative_of);
      expect(other).toBeDefined();
      expect(other!.properties.phase_id).toBe(feature.properties.phase_id);
      expect(other!.properties.alternative_of).toBe(feature.id);
      // The two lines are genuinely different geometry, not one line twice.
      expect(JSON.stringify(other!.geometry)).not.toBe(JSON.stringify(feature.geometry));
    }
  });

  it('links each survey sheet to the corpus places inside its own footprint', () => {
    const sheets = layer('dacia-josephinian-sheets');
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) {
      expect(Number(sheet.properties.covers)).toBeGreaterThan(0);
      expect(sheet.properties.scan_redistributed).toBe('no');
      expect(String(sheet.properties.source_url)).toMatch(/^https:/);
    }
  });
});
