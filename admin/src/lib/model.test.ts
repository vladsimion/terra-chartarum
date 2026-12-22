import { describe, expect, it } from 'vitest';
import { addDays, buildEssays, mapBibliographyKeys, releaseState } from './model';

const TODAY = '2026-12-21';

describe('releaseState', () => {
  it('is live once the date has arrived, today included', () => {
    expect(releaseState({ releaseAt: '2026-12-21' }, TODAY)).toBe('live');
    expect(releaseState({ releaseAt: '2025-01-01' }, TODAY)).toBe('live');
  });

  it('is scheduled for a real future date and held for the placeholder', () => {
    expect(releaseState({ releaseAt: '2027-01-07' }, TODAY)).toBe('scheduled');
    expect(releaseState({ releaseAt: '2099-01-01' }, TODAY)).toBe('held');
  });

  it('is withdrawn whatever the date', () => {
    const withdrawn = { on: '2026-12-01', reason: 'rights query' };
    expect(releaseState({ releaseAt: '2025-01-01', withdrawn }, TODAY)).toBe('withdrawn');
    expect(releaseState({ releaseAt: '2099-01-01', withdrawn }, TODAY)).toBe('withdrawn');
  });
});

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-12-21', 56)).toBe('2027-02-15');
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
  });
});

describe('buildEssays', () => {
  const files = [
    {
      slug: 'speculum',
      title: 'Speculum',
      releaseAt: '2025-01-01',
      withdrawn: null,
      room: 'map',
      secondaryRooms: ['archive'],
      roomAnchor: true,
      programme: null,
      order: 2,
      targetRelease: null,
      file: 'speculum.md',
    },
    {
      slug: 'starter-example',
      title: 'Template',
      releaseAt: '2099-01-01',
      withdrawn: null,
      room: 'map',
      secondaryRooms: [],
      roomAnchor: false,
      programme: null,
      order: null,
      targetRelease: null,
      file: 'starter-example.mdx',
    },
  ];
  const manifests = [
    { dir: 'speculum', manifest: { slug: 'speculum', title: 'Speculum', stage: 'publish' } },
    {
      dir: 'around-the-map',
      manifest: { slug: 'around-the-map', title: 'Around the Map', stage: 'concept', room: 'map' },
    },
  ];

  it('joins a written essay to its manifest stage', () => {
    const [speculum] = buildEssays(files, manifests, TODAY);
    expect(speculum).toMatchObject({
      slug: 'speculum',
      state: 'live',
      stage: 'publish',
      room: 'map',
      file: 'src/content/essays/speculum.md',
      manifest: 'data/editorial/speculum/manifest.json',
    });
  });

  it('lists a manifest without an essay file as unwritten, with its planned room', () => {
    const planned = buildEssays(files, manifests, TODAY).find((e) => e.slug === 'around-the-map');
    expect(planned).toMatchObject({
      state: 'unwritten',
      stage: 'concept',
      room: 'map',
      file: null,
    });
    expect(planned?.releaseAt).toBeNull();
  });

  it('leaves out the authoring template', () => {
    expect(buildEssays(files, manifests, TODAY).map((e) => e.slug)).not.toContain(
      'starter-example',
    );
  });
});

describe('mapBibliographyKeys', () => {
  it('keeps registry keys and labels inline citations', () => {
    expect(
      mapBibliographyKeys(['harley-2001', { citation: 'Smith, A. Atlas. 1990.', url: 'x' }]),
    ).toEqual([
      { key: 'harley-2001', inline: false },
      { key: 'Smith, A. Atlas. 1990.', inline: true },
    ]);
  });
});
