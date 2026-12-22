/**
 * The knowledge graph (D45, task 5.5): every record as a node, every existing
 * link between records as an edge. Derived at each console build and never
 * edited; a link changes only through the record's own field.
 */
import { UNSCHEDULED, type ConsoleIndex } from './model';

export const NODE_KINDS = [
  'essay',
  'map',
  'cartographer',
  'bibliography',
  'room',
  'programme',
  'layer',
] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export interface GraphNode {
  /** `<kind>:<id>`, since an essay and a room may share a slug. */
  id: string;
  kind: NodeKind;
  title: string;
  /** Release state, stage of life or lifecycle; null where a record has none. */
  state: string | null;
  href: string;
}

/** The field an edge was read from, and how each end reads it. */
export const EDGE_LABELS = {
  essaySlug: ['its essay', 'map of this essay'],
  relatedEssaySlugs: ['related essay', 'related map'],
  relatedMapIds: ['related map', 'related map'],
  collectionLink: ['map linked in the text', 'essay that links here'],
  cartographerId: ['cartographer', 'map'],
  bibliography: ['work cited', 'cited by'],
  room: ['room', 'in this room'],
  secondaryRooms: ['also in room', 'also in this room'],
  programme: ['programme', 'essay of this programme'],
  essaySlugs: ['essay', 'named by'],
} as const;
export type EdgeKind = keyof typeof EDGE_LABELS;

export interface GraphEdge {
  from: string;
  to: string;
  kind: EdgeKind;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** Links whose target has no record: `edge.to` names the missing node. */
  dangling: GraphEdge[];
}

const FOLDERS: Record<NodeKind, string> = {
  essay: 'essays',
  map: 'maps',
  cartographer: 'cartographers',
  bibliography: 'bibliography',
  room: 'rooms',
  programme: 'programmes',
  layer: 'layers',
};

export function buildGraph(index: ConsoleIndex): Graph {
  const nodes: GraphNode[] = [];
  const found: GraphEdge[] = [];
  const node = (kind: NodeKind, id: string, title: string, state: string | null) => {
    nodes.push({ id: `${kind}:${id}`, kind, title, state, href: `/${FOLDERS[kind]}/${id}/` });
    return `${kind}:${id}`;
  };
  const link = (from: string, kind: EdgeKind, to: NodeKind, ids: (string | null)[]) => {
    for (const id of new Set(ids)) if (id) found.push({ from, to: `${to}:${id}`, kind });
  };
  const rooms = (from: string, record: { room: string | null; secondaryRooms: string[] }) => {
    link(from, 'room', 'room', [record.room]);
    link(from, 'secondaryRooms', 'room', record.secondaryRooms);
  };
  // An essay's package may cite works the registry does not hold; those are not nodes.
  const registry = new Set(index.bibliography.map(({ id }) => id));

  for (const essay of index.essays) {
    const from = node('essay', essay.slug, essay.title, essay.state);
    rooms(from, essay);
    link(from, 'programme', 'programme', [essay.programme]);
    link(from, 'collectionLink', 'map', essay.mapLinks);
    link(
      from,
      'bibliography',
      'bibliography',
      essay.bibliography.map(({ id }) => id).filter((id) => registry.has(id)),
    );
  }
  for (const map of index.maps) {
    const from = node('map', map.id, map.title, map.state);
    rooms(from, map);
    link(from, 'essaySlug', 'essay', [map.essaySlug]);
    link(from, 'relatedEssaySlugs', 'essay', map.relatedEssaySlugs);
    link(from, 'relatedMapIds', 'map', map.relatedMapIds);
    link(from, 'cartographerId', 'cartographer', [map.cartographerId]);
    link(
      from,
      'bibliography',
      'bibliography',
      map.bibliography.filter((ref) => !ref.inline).map(({ key }) => key),
    );
  }
  for (const person of index.cartographers) {
    const from = node('cartographer', person.id, person.name, null);
    rooms(from, person);
    link(from, 'essaySlugs', 'essay', person.essaySlugs);
  }
  for (const layer of index.layers) {
    const from = node('layer', layer.id, layer.title, layer.lifecycle);
    rooms(from, layer);
    link(from, 'essaySlugs', 'essay', layer.essaySlugs);
  }
  for (const work of index.bibliography) node('bibliography', work.id, work.citation, null);
  for (const room of index.rooms) node('room', room.slug, room.title, null);
  for (const programme of index.programmes) {
    node('programme', programme.code, programme.title, programme.state);
  }

  const known = new Set(nodes.map(({ id }) => id));
  return {
    nodes,
    edges: found.filter(({ to }) => known.has(to)),
    dangling: found.filter(({ to }) => !known.has(to)),
  };
}

export interface Neighbour {
  node: GraphNode;
  /** Every link between the two, as read from this side. */
  via: string[];
}

/** The records linked to or from one record, by kind and then title. */
export function neighbours(graph: Graph, id: string): Neighbour[] {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const via = new Map<string, Set<string>>();
  for (const { from, to, kind } of graph.edges) {
    if (from !== id && to !== id) continue;
    const other = from === id ? to : from;
    via.set(other, (via.get(other) ?? new Set()).add(EDGE_LABELS[kind][from === id ? 0 : 1]));
  }
  return [...via]
    .map(([other, labels]) => ({ node: byId.get(other)!, via: [...labels] }))
    .sort(
      (a, b) =>
        NODE_KINDS.indexOf(a.node.kind) - NODE_KINDS.indexOf(b.node.kind) ||
        a.node.title.localeCompare(b.node.title),
    );
}

export interface Query {
  id: string;
  title: string;
  explain: string;
  /** One of the D44 integrity checks, shown on the integrity page too. */
  integrity: boolean;
  items: { label: string; href: string; detail: string | null }[];
}

/** A room with fewer live essays than this is listed. */
export const FEW_ESSAYS = 3;

/** The saved queries (D44, D45), empty ones included: an empty list is an answer. */
export function savedQueries(index: ConsoleIndex): Query[] {
  const live = new Set(
    index.essays.filter((essay) => essay.state === 'live').map(({ slug }) => slug),
  );
  const maps = index.maps.filter((map) => map.state !== 'withdrawn');
  const mapItem = (map: (typeof maps)[number], detail: string | null) => ({
    label: map.title,
    href: `/maps/${map.id}/`,
    detail,
  });
  const linked = new Set([
    ...index.essays.filter(({ slug }) => live.has(slug)).flatMap((essay) => essay.mapLinks),
    ...maps
      .filter((map) => [map.essaySlug, ...map.relatedEssaySlugs].some((slug) => live.has(slug)))
      .map(({ id }) => id),
  ]);
  const cited = new Set([
    ...index.essays
      .filter(({ slug }) => live.has(slug))
      .flatMap((essay) => essay.bibliography.map(({ id }) => id)),
    ...maps
      .filter((map) => map.state === 'live')
      .flatMap((map) => map.bibliography.filter((ref) => !ref.inline).map(({ key }) => key)),
  ]);
  const roomTitle = (slug: string) => index.rooms.find((room) => room.slug === slug)?.title ?? slug;
  const roomsOf = (id: string) => [
    ...new Set(
      maps
        .filter((map) => map.cartographerId === id && map.room)
        .map((map) => roomTitle(map.room!)),
    ),
  ];

  return [
    {
      id: 'maps-no-rights',
      title: 'Maps with no rights statement',
      explain: 'The record does not say on what terms the image is shown.',
      integrity: true,
      items: maps.filter((map) => !map.rightsStatement).map((map) => mapItem(map, map.state)),
    },
    {
      id: 'maps-uncertain',
      title: 'Maps with open uncertainties',
      explain: 'Questions the record was looked at for and still cannot answer.',
      integrity: true,
      items: maps
        .filter((map) => map.uncertainties.length > 0)
        .map((map) =>
          mapItem(map, map.uncertainties.map((u) => `${u.field}: ${u.question}`).join(' · ')),
        ),
    },
    {
      id: 'maps-unused',
      title: 'Maps no live essay links to',
      explain: 'Not through essaySlug, relatedEssaySlugs or a link in the text.',
      integrity: true,
      items: maps
        .filter((map) => !linked.has(map.id))
        .map((map) => mapItem(map, `${map.state} · its essay: ${map.essaySlug}`)),
    },
    {
      id: 'bibliography-uncited',
      title: 'Bibliography entries no live record cites',
      explain: 'No live map lists the key, and no live essay has it in its package.',
      integrity: true,
      items: index.bibliography
        .filter(({ id }) => !cited.has(id))
        .map(({ id, citation }) => ({
          label: citation,
          href: `/bibliography/${id}/`,
          detail: id,
        })),
    },
    {
      id: 'essays-no-programme',
      title: 'Essays with no programme',
      explain: 'A programme is optional; an essay may stand alone on purpose.',
      integrity: true,
      items: index.essays
        .filter((essay) => !essay.programme)
        .map((essay) => ({
          label: essay.title,
          href: `/essays/${essay.slug}/`,
          detail: `${essay.state} · stage ${essay.stage ?? 'none'}`,
        })),
    },
    {
      id: 'cartographers-several-rooms',
      title: 'Cartographers in several rooms',
      explain: 'Their maps have different primary rooms.',
      integrity: false,
      items: index.cartographers
        .filter(({ id }) => roomsOf(id).length > 1)
        .map(({ id, name }) => ({
          label: name,
          href: `/cartographers/${id}/`,
          detail: roomsOf(id).join(', '),
        })),
    },
    {
      id: 'rooms-few-essays',
      title: `Rooms with fewer than ${FEW_ESSAYS} live essays`,
      explain: 'Counting essays whose primary room it is.',
      integrity: false,
      items: index.rooms
        .map((room) => ({
          room,
          count: index.essays.filter((e) => e.state === 'live' && e.room === room.slug).length,
          waiting: index.essays.filter(
            (e) => e.room === room.slug && ['held', 'scheduled'].includes(e.state),
          ),
        }))
        .filter(({ count }) => count < FEW_ESSAYS)
        .map(({ room, count, waiting }) => ({
          label: room.title,
          href: `/rooms/${room.slug}/`,
          detail: [
            `${count} live`,
            ...waiting.map((e) =>
              e.releaseAt === UNSCHEDULED ? `${e.title} held` : `${e.title} on ${e.releaseAt}`,
            ),
          ].join(' · '),
        })),
    },
  ];
}

/** Rows as CSV (RFC 4180), with a header line. */
export function toCsv<T extends object>(columns: (keyof T & string)[], rows: T[]): string {
  const cell = (value: unknown) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [columns.join(','), ...rows.map((row) => columns.map((key) => cell(row[key])).join(','))]
    .map((line) => `${line}\r\n`)
    .join('');
}
