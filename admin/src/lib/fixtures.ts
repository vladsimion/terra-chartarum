/** Records for the tests, with every field a real one has. */
import type { ConsoleEssay, ConsoleIndex, ConsoleMap } from './model';

export const TODAY = '2026-12-21';

export function essay(slug: string, fields: Partial<ConsoleEssay>): ConsoleEssay {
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
    due: null,
    stageMovedOn: null,
    words: null,
    bibliography: [],
    mapLinks: [],
    file: `src/content/essays/${slug}.mdx`,
    manifest: `data/editorial/${slug}/manifest.json`,
    ...fields,
  };
}

export function map(id: string, fields: Partial<ConsoleMap>): ConsoleMap {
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
    cartographerId: null,
    relatedMapIds: [],
    file: `data/maps/${id}.yaml`,
    ...fields,
  };
}

export function index(fields: Partial<ConsoleIndex>): ConsoleIndex {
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
    cartographers: [],
    layers: [],
    stages: ['concept', 'draft', 'design-qa', 'publish'],
    programmeStates: ['concept', 'registered', 'active', 'parked', 'completed', 'retired'],
    ...fields,
  };
}
