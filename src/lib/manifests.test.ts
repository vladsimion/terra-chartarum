import { describe, expect, it } from 'vitest';
import { manifestCoverage, manifestRules } from '../../scripts/lib/manifests.mjs';

// Every essay has a manifest (D11, D26 / KAN-576).

const rooms = new Set(['map', 'city', 'road']);
const ctx = (over = {}) => ({
  essayExists: true,
  stageIndex: 7,
  draftIndex: 4,
  roomSlugs: rooms,
  ...over,
});

describe('manifestCoverage', () => {
  it('names an essay and a planned essay with no manifest, sparing the template', () => {
    const errors = manifestCoverage({
      essaySlugs: ['cartography', 'starter-example', 'speculum'],
      plannedSlugs: ['why-north-is-up'],
      manifests: [{ dir: 'cartography', manifest: { slug: 'cartography' } }],
    });
    expect(errors).toEqual([
      expect.stringContaining("essay 'speculum'"),
      expect.stringContaining("planned essay 'why-north-is-up'"),
    ]);
  });

  it('refuses a manifest whose slug is not its folder', () => {
    expect(
      manifestCoverage({
        essaySlugs: [],
        plannedSlugs: [],
        manifests: [{ dir: 'a', manifest: { slug: 'b' } }],
      })[0],
    ).toContain('does not match its folder');
  });
});

describe('manifestRules', () => {
  it('lets a pre-existing essay waive its package', () => {
    expect(
      manifestRules({ slug: 'cartography', stage: 'publish', packageWaived: true }, ctx()),
    ).toEqual([]);
  });

  it('refuses a waiver on a new essay', () => {
    expect(
      manifestRules({ slug: 'new-essay', stage: 'publish', packageWaived: true }, ctx())[0],
    ).toContain('packageWaived');
  });

  it('refuses a waived stage past draft without the essay file', () => {
    expect(
      manifestRules(
        { slug: 'why-north-is-up', stage: 'draft', packageWaived: true },
        ctx({ essayExists: false, stageIndex: 4 }),
      )[0],
    ).toContain('needs the essay file');
  });

  it('refuses rooms in the manifest of a written essay, pointing at its front matter', () => {
    expect(manifestRules({ slug: 'cartography', room: 'map' }, ctx())[0]).toContain('front matter');
  });

  it('keeps the rooms of an essay not yet written, if they are real rooms', () => {
    const planned = ctx({ essayExists: false, stageIndex: 0 });
    expect(manifestRules({ slug: 'x', room: 'road', secondaryRooms: ['city'] }, planned)).toEqual(
      [],
    );
    expect(manifestRules({ slug: 'x', room: 'sea' }, planned)[0]).toContain('invalid primary room');
  });
});
