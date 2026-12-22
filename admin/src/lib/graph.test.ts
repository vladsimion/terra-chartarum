import { describe, expect, it } from 'vitest';
import { essay, index, map } from './fixtures';
import { buildGraph, neighbours, savedQueries, toCsv } from './graph';
import { loadIndex } from './load';

const person = (id: string, fields = {}) => ({
  id,
  name: id,
  sortName: id,
  born: null,
  died: null,
  room: null,
  secondaryRooms: [],
  essaySlugs: [],
  ...fields,
});
const work = (id: string) => ({ id, citation: id, author: null, year: null, url: null });
const ids = (records: ReturnType<typeof index>, query: string) =>
  savedQueries(records)
    .find(({ id }) => id === query)!
    .items.map(({ label }) => label);

describe('the graph of the real records (D45)', async () => {
  const records = await loadIndex();
  const graph = buildGraph(records);

  it('has every edge between two existing nodes, and no link to nothing', () => {
    const known = new Set(graph.nodes.map(({ id }) => id));
    expect(known.size).toBe(graph.nodes.length);
    expect(graph.edges.filter(({ from, to }) => !known.has(from) || !known.has(to))).toEqual([]);
    expect(graph.dangling).toEqual([]);
  });

  it('has every record as a node', () => {
    expect(graph.nodes).toHaveLength(
      records.essays.length +
        records.maps.length +
        records.cartographers.length +
        records.layers.length +
        records.bibliography.length +
        records.rooms.length +
        records.programmes.length,
    );
  });
});

describe('neighbours', () => {
  const records = index({
    essays: [essay('dacia', { mapLinks: ['m'] })],
    maps: [
      map('m', { essaySlug: 'dacia', cartographerId: 'moll', relatedMapIds: ['n'] }),
      map('n', { essaySlug: 'dacia', cartographerId: 'moll', relatedMapIds: ['m'] }),
    ],
    cartographers: [person('moll')],
  });
  const graph = buildGraph(records);

  it('follows a map to its cartographer and on to their other maps', () => {
    const near = neighbours(graph, 'map:m').map(({ node }) => node.id);
    expect(near).toEqual(['essay:dacia', 'map:n', 'cartographer:moll', 'room:map']);
    expect(neighbours(graph, 'cartographer:moll').map(({ node }) => node.id)).toEqual([
      'map:m',
      'map:n',
    ]);
  });

  it('lists a record once, with every link to it', () => {
    expect(neighbours(graph, 'map:m')[0].via).toEqual(['essay that links here', 'its essay']);
  });

  it('keeps a link to a missing record apart', () => {
    const { edges, dangling } = buildGraph(index({ maps: [map('m', { essaySlug: 'gone' })] }));
    expect(dangling.map(({ to }) => to)).toEqual(['essay:gone']);
    expect(edges.map(({ to }) => to)).toEqual(['room:map']);
  });
});

describe('savedQueries (D44)', () => {
  it('lists the maps no live essay links to', () => {
    const records = index({
      essays: [
        essay('live', { mapLinks: ['in-text'] }),
        essay('held', { state: 'held', mapLinks: ['unused'] }),
      ],
      maps: [
        map('own', { essaySlug: 'live' }),
        map('related', { essaySlug: 'held', relatedEssaySlugs: ['live'] }),
        map('in-text', { essaySlug: 'held' }),
        map('unused', { essaySlug: 'held' }),
        map('withdrawn', { essaySlug: 'held', state: 'withdrawn' }),
      ],
    });
    expect(ids(records, 'maps-unused')).toEqual(['unused']);
  });

  it('lists the works no live essay or map cites', () => {
    const records = index({
      bibliography: ['by-map', 'by-essay', 'by-held', 'nobody'].map(work),
      essays: [
        essay('a', { bibliography: [{ id: 'by-essay', citation: '' }] }),
        essay('b', { state: 'held', bibliography: [{ id: 'by-held', citation: '' }] }),
      ],
      maps: [
        map('m', {
          bibliography: [
            { key: 'by-map', inline: false },
            { key: 'nobody', inline: true },
          ],
        }),
      ],
    });
    expect(ids(records, 'bibliography-uncited')).toEqual(['by-held', 'nobody']);
  });

  it('lists essays with no programme, cartographers in several rooms and thin rooms', () => {
    const records = index({
      essays: [essay('a', { programme: 'p' }), essay('b', {}), essay('c', {})],
      maps: [
        map('m', { cartographerId: 'moll' }),
        map('n', { cartographerId: 'moll', room: 'city' }),
        map('o', { cartographerId: 'blaeu' }),
      ],
      cartographers: [person('moll'), person('blaeu')],
    });
    expect(ids(records, 'essays-no-programme')).toEqual(['b', 'c']);
    expect(ids(records, 'cartographers-several-rooms')).toEqual(['moll']);
    expect(ids(records, 'rooms-few-essays')).toEqual(['The City']);
  });
});

describe('toCsv', () => {
  it('quotes what needs it', () => {
    expect(toCsv(['a', 'b'], [{ a: 'x, "y"', b: null }])).toBe('a,b\r\n"x, ""y""",\r\n');
  });
});
