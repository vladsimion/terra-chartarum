import { describe, expect, it } from 'vitest';
import {
  collectionLinks,
  duplicateHeadlines,
  mapsTakenOutUnderLiveEssays,
} from '../../scripts/lib/release-rules.mjs';

// Editorial console D14, D17 (KAN-576): states the build must refuse.

const essay = (slug: string, over: Record<string, unknown> = {}) => ({
  slug,
  live: true,
  body: '',
  room: 'map',
  roomAnchor: false,
  ...over,
});
const map = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  state: 'live',
  essaySlug: 'other',
  relatedEssaySlugs: [] as string[],
  room: 'map',
  roomAnchor: false,
  ...over,
});

describe('collectionLinks', () => {
  it('finds /collection/<id>/ links in essay text, once each', () => {
    const body =
      'See [it](/collection/hereford/) and <a href="/collection/hereford/#x">again</a>, ' +
      'and the [index](/collection/?essay=a).';
    expect(collectionLinks(body)).toEqual(['hereford']);
  });
});

describe('mapsTakenOutUnderLiveEssays', () => {
  it('refuses a held map that is a live essay’s source map, naming both', () => {
    const errors = mapsTakenOutUnderLiveEssays(
      [essay('maps-that-age')],
      [map('age-ort1-1570', { state: 'held', essaySlug: 'maps-that-age' })],
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('age-ort1-1570');
    expect(errors[0]).toContain('maps-that-age');
  });

  it('refuses a withdrawn map named in a live essay’s relatedEssaySlugs', () => {
    const errors = mapsTakenOutUnderLiveEssays(
      [essay('cartography')],
      [map('hereford', { state: 'withdrawn', relatedEssaySlugs: ['cartography'] })],
    );
    expect(errors[0]).toMatch(/withdrawn map 'hereford'.*cartography/);
  });

  it('refuses a withdrawn map linked from live essay text, listing every essay', () => {
    const errors = mapsTakenOutUnderLiveEssays(
      [
        essay('a', { body: '[x](/collection/hereford/)' }),
        essay('b', { body: '[y](/collection/hereford/)' }),
      ],
      [map('hereford', { state: 'withdrawn' })],
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("'a'");
    expect(errors[0]).toContain("'b'");
  });

  it('allows it when the essay is itself held or withdrawn', () => {
    expect(
      mapsTakenOutUnderLiveEssays(
        [essay('a', { live: false, body: '[x](/collection/hereford/)' })],
        [map('hereford', { state: 'held', essaySlug: 'a' })],
      ),
    ).toEqual([]);
  });

  it('allows a live map anywhere', () => {
    expect(
      mapsTakenOutUnderLiveEssays(
        [essay('a', { body: '[x](/collection/hereford/)' })],
        [map('hereford', { essaySlug: 'a' })],
      ),
    ).toEqual([]);
  });
});

describe('duplicateHeadlines', () => {
  it('refuses two live headline essays in one primary room, naming both', () => {
    const errors = duplicateHeadlines('essay', [
      { id: 'cartography', live: true, room: 'map', roomAnchor: true },
      { id: 'projection', live: true, room: 'map', roomAnchor: true },
      { id: 'dacia', live: true, room: 'border', roomAnchor: true },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('cartography');
    expect(errors[0]).toContain('projection');
    expect(errors[0]).toContain("'map'");
  });

  it('ignores headlines that are not live', () => {
    expect(
      duplicateHeadlines('map', [
        { id: 'a', live: true, room: 'map', roomAnchor: true },
        { id: 'b', live: false, room: 'map', roomAnchor: true },
      ]),
    ).toEqual([]);
  });
});
