/**
 * The dashboard (D27) and the needs-attention list (D28), computed from the
 * console index at build time. The last build result is the one item that
 * cannot be known here: the page asks GitHub for it when it opens.
 */
import { isOverdue } from './calendar';
import {
  ESSAY_STATES,
  RELEASE_STATES,
  addDays,
  type ConsoleIndex,
  type EssayState,
  type ReleaseState,
} from './model';

/** How far ahead the dashboard lists releases: eight weeks. */
export const UPCOMING_DAYS = 56;

export interface Upcoming {
  kind: 'essay' | 'map';
  id: string;
  title: string;
  releaseAt: string;
  href: string;
}

export interface RoomHealth {
  slug: string;
  title: string;
  /** Live records whose primary room this is. */
  liveEssays: number;
  liveMaps: number;
  /** Live records that list this room as a secondary room. */
  alsoEssays: number;
  alsoMaps: number;
  /** The live headline essay's slug. */
  headline: string | null;
}

export interface Summary {
  essays: Record<EssayState, number>;
  maps: Record<ReleaseState, number>;
  upcoming: Upcoming[];
  byStage: { stage: string; count: number }[];
  programmesByState: { state: string; count: number }[];
  rooms: RoomHealth[];
}

function countBy<K extends string>(keys: K[], values: K[]): Record<K, number> {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const value of values) counts[value] += 1;
  return counts;
}

function ordered(keys: string[], values: (string | null)[]) {
  return keys
    .map((key) => ({ key, count: values.filter((value) => value === key).length }))
    .filter(({ count }) => count > 0);
}

export function summarise(index: ConsoleIndex): Summary {
  const horizon = addDays(index.today, UPCOMING_DAYS);
  const soon = (releaseAt: string | null): releaseAt is string =>
    releaseAt !== null && releaseAt > index.today && releaseAt <= horizon;
  const upcoming: Upcoming[] = [
    ...index.essays
      .filter((essay) => essay.state === 'scheduled' && soon(essay.releaseAt))
      .map((essay) => ({
        kind: 'essay' as const,
        id: essay.slug,
        title: essay.title,
        releaseAt: essay.releaseAt!,
        href: `/essays/${essay.slug}/`,
      })),
    ...index.maps
      .filter((map) => map.state === 'scheduled' && soon(map.releaseAt))
      .map((map) => ({
        kind: 'map' as const,
        id: map.id,
        title: map.title,
        releaseAt: map.releaseAt,
        href: `/maps/${map.id}/`,
      })),
  ].sort((a, b) => a.releaseAt.localeCompare(b.releaseAt) || a.id.localeCompare(b.id));

  const liveEssays = index.essays.filter((essay) => essay.state === 'live');
  const liveMaps = index.maps.filter((map) => map.state === 'live');
  const rooms = [...index.rooms]
    .sort((a, b) => a.order - b.order)
    .map((room) => ({
      slug: room.slug,
      title: room.title,
      liveEssays: liveEssays.filter((essay) => essay.room === room.slug).length,
      liveMaps: liveMaps.filter((map) => map.room === room.slug).length,
      alsoEssays: liveEssays.filter((essay) => essay.secondaryRooms.includes(room.slug)).length,
      alsoMaps: liveMaps.filter((map) => map.secondaryRooms.includes(room.slug)).length,
      headline:
        liveEssays.find((essay) => essay.room === room.slug && essay.roomAnchor)?.slug ?? null,
    }));

  return {
    essays: countBy(
      ESSAY_STATES,
      index.essays.map((essay) => essay.state),
    ),
    maps: countBy(
      RELEASE_STATES,
      index.maps.map((map) => map.state),
    ),
    upcoming,
    byStage: ordered(
      index.stages,
      index.essays.map((essay) => essay.stage),
    ).map(({ key, count }) => ({ stage: key, count })),
    programmesByState: ordered(
      index.programmeStates,
      index.programmes.map((programme) => programme.state),
    ).map(({ key, count }) => ({ state: key, count })),
    rooms,
  };
}

export interface AttentionItem {
  id: string;
  label: string;
  href: string;
  detail: string | null;
}

export interface AttentionGroup {
  id: string;
  title: string;
  /** One sentence on why these are listed and what would clear them. */
  explain: string;
  items: AttentionItem[];
}

/** The needs-attention list (D28), each group only when it has items. */
export function needsAttention(index: ConsoleIndex): AttentionGroup[] {
  const publish = index.stages.indexOf('publish');
  const stageIndex = (stage: string | null) => (stage ? index.stages.indexOf(stage) : -1);
  const essayItem = (essay: ConsoleIndex['essays'][number], detail: string | null) => ({
    id: essay.slug,
    label: essay.title,
    href: `/essays/${essay.slug}/`,
    detail,
  });
  const mapItem = (map: ConsoleIndex['maps'][number], detail: string | null) => ({
    id: map.id,
    label: map.title,
    href: `/maps/${map.id}/`,
    detail,
  });
  const maps = index.maps.filter((map) => map.state !== 'withdrawn');
  const summary = summarise(index);

  const groups: AttentionGroup[] = [
    {
      id: 'scheduled-not-ready',
      title: 'Scheduled below the publish stage',
      explain: 'These essays go live on their date but their manifest is not at publish.',
      items: index.essays
        .filter((essay) => essay.state === 'scheduled' && stageIndex(essay.stage) < publish)
        .map((essay) =>
          essay.releaseAt
            ? essayItem(essay, `${essay.releaseAt} · stage ${essay.stage ?? 'none'}`)
            : essayItem(essay, null),
        ),
    },
    {
      id: 'overdue',
      title: 'Overdue',
      explain: 'The deadline has passed and the stage has not moved since.',
      items: index.essays
        .filter((essay) => isOverdue(essay, index.today))
        .map((essay) =>
          essayItem(essay, `${essay.due!.label} · due ${essay.due!.on} · stage ${essay.stage}`),
        ),
    },
    {
      id: 'held-no-date',
      title: 'Held with no release date',
      explain: 'Written essays at 2099-01-01. Give each a date, or leave it held on purpose.',
      items: index.essays
        .filter((essay) => essay.state === 'held')
        .map((essay) =>
          essayItem(
            essay,
            [
              `stage ${essay.stage ?? 'none'}`,
              essay.targetRelease ? `intended ${essay.targetRelease}` : null,
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        ),
    },
    {
      id: 'map-uncertainties',
      title: 'Maps with open uncertainties',
      explain: 'Questions the record was looked at for and still cannot answer.',
      items: maps
        .filter((map) => map.uncertainties.length > 0)
        .map((map) =>
          mapItem(
            map,
            map.uncertainties.map((u) => `${u.field}: ${u.question}`).join(' · ') || null,
          ),
        ),
    },
    {
      id: 'map-no-rights',
      title: 'Maps with no rights statement',
      explain: 'The record does not say on what terms the image is shown.',
      items: maps.filter((map) => !map.rightsStatement).map((map) => mapItem(map, map.state)),
    },
    {
      id: 'room-no-headline',
      title: 'Rooms with no headline',
      explain: 'No live essay in the room carries roomAnchor.',
      items: summary.rooms
        .filter((room) => room.headline === null)
        .map((room) => ({
          id: room.slug,
          label: room.title,
          href: `/rooms/${room.slug}/`,
          detail: `${room.liveEssays} live essay${room.liveEssays === 1 ? '' : 's'}`,
        })),
    },
    {
      id: 'programme-parked',
      title: 'Parked programmes',
      explain: 'Each waits on its restart condition.',
      items: index.programmes
        .filter((programme) => programme.state === 'parked')
        .map((programme) => ({
          id: programme.code,
          label: programme.title,
          href: `/programmes/${programme.code}/`,
          detail: programme.restartCondition ? `Restart: ${programme.restartCondition}` : null,
        })),
    },
  ];
  return groups.filter((group) => group.items.length > 0);
}
