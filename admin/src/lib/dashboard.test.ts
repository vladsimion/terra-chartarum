import { describe, expect, it } from 'vitest';
import { needsAttention, summarise } from './dashboard';
import type { ConsoleEssay, ConsoleIndex, ConsoleMap } from './model';

const TODAY = '2026-12-21';

function essay(slug: string, fields: Partial<ConsoleEssay>): ConsoleEssay {
  return {
    slug,
    title: slug,
    state: 'live',
    stage: 'publish',
    releaseAt: '2025-01-01',
    targetRelease: null,
    withdrawn: null,
    room: 'map',
    secondaryRooms: [],
    roomAnchor: false,
    programme: null,
    order: null,
    packageWaived: false,
    file: `src/content/essays/${slug}.mdx`,
    manifest: `data/editorial/${slug}/manifest.json`,
    ...fields,
  };
}

function map(id: string, fields: Partial<ConsoleMap>): ConsoleMap {
  return {
    id,
    title: id,
    year: 1570,
    state: 'live',
    releaseAt: '2025-01-01',
    withdrawn: null,
    room: 'map',
    secondaryRooms: [],
    roomAnchor: false,
    essaySlug: 'speculum',
    relatedEssaySlugs: [],
    bibliography: [],
    uncertainties: [],
    rightsStatement: 'Public domain',
    cartographer: null,
    file: `data/maps/${id}.yaml`,
    ...fields,
  };
}

function index(fields: Partial<ConsoleIndex>): ConsoleIndex {
  return {
    today: TODAY,
    essays: [],
    maps: [],
    programmes: [],
    rooms: [
      { slug: 'map', title: 'The Map', order: 2 },
      { slug: 'city', title: 'The City', order: 3 },
    ],
    bibliography: [],
    stages: ['concept', 'draft', 'design-qa', 'publish'],
    programmeStates: ['concept', 'registered', 'active', 'parked', 'completed', 'retired'],
    ...fields,
  };
}

describe('summarise', () => {
  const sample = index({
    essays: [
      essay('speculum', { roomAnchor: true }),
      essay('soon', { state: 'scheduled', releaseAt: '2027-01-07', stage: 'design-qa' }),
      essay('later', { state: 'scheduled', releaseAt: '2027-03-01' }),
      essay('held', { state: 'held', releaseAt: '2099-01-01', room: 'city' }),
      essay('gone', {
        state: 'withdrawn',
        withdrawn: { on: '2026-12-01', reason: 'rights query' },
      }),
      essay('idea', { state: 'unwritten', stage: 'concept', releaseAt: null, file: null }),
    ],
    maps: [
      map('ortelius-1570', { secondaryRooms: ['city'] }),
      map('held-map', { state: 'held', releaseAt: '2099-01-01' }),
      map('soon-map', { state: 'scheduled', releaseAt: '2027-02-15', room: 'city' }),
    ],
    programmes: [
      { code: 'a', title: 'A', state: 'active' },
      { code: 'b', title: 'B', state: 'parked', restartCondition: 'when the scans arrive' },
      { code: 'c', title: 'C', state: 'active' },
    ].map((p) => ({ dossier: null, jiraEpic: null, note: null, restartCondition: null, ...p })),
  });
  const summary = summarise(sample);

  it('counts essays and maps by release state', () => {
    expect(summary.essays).toEqual({
      live: 1,
      scheduled: 2,
      held: 1,
      withdrawn: 1,
      unwritten: 1,
    });
    expect(summary.maps).toEqual({ live: 1, scheduled: 1, held: 1, withdrawn: 0 });
  });

  it('lists releases of the next eight weeks, soonest first, maps included', () => {
    expect(summary.upcoming.map((r) => `${r.kind}:${r.id}:${r.releaseAt}`)).toEqual([
      'essay:soon:2027-01-07',
      'map:soon-map:2027-02-15',
    ]);
  });

  it('counts essays by stage in stage order, leaving out empty stages', () => {
    expect(summary.byStage).toEqual([
      { stage: 'concept', count: 1 },
      { stage: 'design-qa', count: 1 },
      { stage: 'publish', count: 4 },
    ]);
  });

  it('counts programmes by state in state order', () => {
    expect(summary.programmesByState).toEqual([
      { state: 'active', count: 2 },
      { state: 'parked', count: 1 },
    ]);
  });

  it('gives each room its live essays and maps, primary and secondary, and its headline', () => {
    expect(summary.rooms).toEqual([
      {
        slug: 'map',
        title: 'The Map',
        liveEssays: 1,
        liveMaps: 1,
        alsoEssays: 0,
        alsoMaps: 0,
        headline: 'speculum',
      },
      {
        slug: 'city',
        title: 'The City',
        liveEssays: 0,
        liveMaps: 0,
        alsoEssays: 0,
        alsoMaps: 1,
        headline: null,
      },
    ]);
  });
});

describe('needsAttention', () => {
  function groups(sample: ConsoleIndex) {
    return Object.fromEntries(
      needsAttention(sample).map((group) => [group.id, group.items.map((item) => item.id)]),
    );
  }

  it('flags a scheduled essay below the publish stage', () => {
    const found = groups(
      index({
        essays: [
          essay('ready', { state: 'scheduled', releaseAt: '2027-01-07' }),
          essay('not-ready', { state: 'scheduled', releaseAt: '2027-01-07', stage: 'draft' }),
        ],
      }),
    );
    expect(found['scheduled-not-ready']).toEqual(['not-ready']);
  });

  it('flags a held essay with no date, but not a planned or withdrawn one', () => {
    const found = groups(
      index({
        essays: [
          essay('held', { state: 'held', releaseAt: '2099-01-01' }),
          essay('idea', { state: 'unwritten', releaseAt: null, file: null }),
        ],
      }),
    );
    expect(found['held-no-date']).toEqual(['held']);
  });

  it('flags maps with open uncertainties or no rights statement, but not withdrawn ones', () => {
    const question = { field: 'date', question: 'Which state?', wouldResolve: 'collation' };
    const found = groups(
      index({
        maps: [
          map('open', { uncertainties: [question] }),
          map('no-rights', { rightsStatement: null }),
          map('withdrawn', {
            state: 'withdrawn',
            rightsStatement: null,
            withdrawn: { on: '2026-12-01', reason: 'x' },
          }),
          map('fine', {}),
        ],
      }),
    );
    expect(found['map-uncertainties']).toEqual(['open']);
    expect(found['map-no-rights']).toEqual(['no-rights']);
  });

  it('flags rooms with no live headline essay', () => {
    const found = groups(
      index({
        essays: [
          essay('anchor', { roomAnchor: true }),
          essay('held-anchor', { room: 'city', roomAnchor: true, state: 'held' }),
        ],
      }),
    );
    expect(found['room-no-headline']).toEqual(['city']);
  });

  it('lists parked programmes with their restart conditions', () => {
    const [parked] = needsAttention(
      index({
        programmes: [
          {
            code: 'ada-kaleh',
            title: 'Ada Kaleh',
            state: 'parked',
            restartCondition: 'when the survey scans are licensed',
            dossier: null,
            jiraEpic: null,
            note: null,
          },
        ],
      }),
    ).filter((group) => group.id === 'programme-parked');
    expect(parked.items).toEqual([
      expect.objectContaining({
        id: 'ada-kaleh',
        detail: 'Restart: when the survey scans are licensed',
      }),
    ]);
  });

  it('returns only groups that have items', () => {
    expect(needsAttention(index({ essays: [essay('anchor', { roomAnchor: true })] }))).toEqual([
      expect.objectContaining({ id: 'room-no-headline' }),
    ]);
  });
});
