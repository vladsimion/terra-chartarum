import { describe, expect, it } from 'vitest';
import { loadBuiltIndex, loadIndex, loadPassages } from './load';
import { embedHeadings, essayHeadings, mapPassages } from './passages';

describe('the index the browser starts from', async () => {
  const built = await loadBuiltIndex();
  const index = await loadIndex();
  const byPath = new Map(built.records.map((record) => [record.path, record]));

  it("reads every record as the site's own loaders do", () => {
    const written = index.essays.filter((essay) => essay.file);
    expect(built.records).toHaveLength(written.length + index.maps.length);
    for (const record of [...written, ...index.maps]) {
      const mine = byPath.get(record.file!)!;
      const shared = Object.keys(mine).filter((key) => key in record && key !== 'title');
      expect(shared.length).toBeGreaterThan(5);
      for (const key of shared) {
        expect([record.file, key, mine[key as keyof typeof mine]]).toEqual([
          record.file,
          key,
          record[key as keyof typeof record],
        ]);
      }
    }
  });

  it('knows which live essays the build will not let go to a 404', () => {
    // Found by building the site with each live essay held on its own (KAN-578).
    const linked = (slug: string) =>
      (built.linkedFrom[slug] ?? []).length > 0 ||
      built.records.some((r) => r.kind === 'essay' && r.essayLinks.includes(slug));
    for (const slug of [
      'dacia',
      'cities-remember',
      'maps-that-age',
      'nomen-errans',
      'the-league-that-left-no-map',
      'venice-sicily',
    ]) {
      expect([slug, linked(slug)]).toEqual([slug, true]);
    }
    for (const slug of [
      'cartography',
      'speculum',
      'projection-and-perspective',
      'invisible-maps-religion',
      'invisible-maps-trade',
      'the-shape-of-a-civilization',
    ]) {
      expect([slug, linked(slug)]).toEqual([slug, false]);
    }
  });

  it('names the commit it was read at', () => expect(built.commit).toMatch(/^[0-9a-f]{40}$/));

  it('finds passages in every record', () => {
    const empty = [...loadPassages()].filter(([, passages]) => passages.length === 0);
    expect(empty).toEqual([]);
  });
});

describe('headings', () => {
  it('reads sections and Markdown headings in order, not code', () => {
    expect(
      essayHeadings(
        '# T\n<Section id="a" title="It\'s one">\n## Two `b`\n```\n## not\n```\n<Section\n  id="c"\n  title="Three"\n>\n',
      ),
    ).toEqual(["It's one", 'Two `b`', 'Three']);
  });

  it('reads a legacy document without its script templates', () => {
    expect(
      embedHeadings(
        '<h1>A &amp; B</h1><script>x = "<h2>${no}</h2>"</script><h2 class="x">C <i>d</i></h2>',
      ),
    ).toEqual(['A & B', 'C d']);
  });

  it("lists a map's fields, without the switches and links", () => {
    expect(mapPassages({ id: 'a', room: 'map', title: 'T', blurb: 'b' })).toEqual([
      'title',
      'blurb',
    ]);
  });
});
