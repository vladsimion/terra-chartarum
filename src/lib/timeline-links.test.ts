import { describe, expect, it } from 'vitest';
import { timelineEvents, timelineLinkProblems } from '../../scripts/lib/timeline-links.mjs';
import { BAND_PX, packLabels } from './timeline-layout';

const essay = (event: string, rest = '') =>
  `---\nnotes:\n  - id: snow\n    claim: A\n---\n<AdaptiveTimeline\n  events={[\n    ${event},\n  ]}\n/>\n${rest}`;
const problems = (event: string, rest?: string) =>
  timelineLinkProblems('e', essay(event, rest), new Set(['hereford']));

describe('timeline links', () => {
  it('reads events on one line or several', () => {
    const source = essay(
      "{\n      year: 1,\n      label: 'A',\n      href: '#x',\n    },\n    { year: 2, label: 'B' }",
    );
    expect(timelineEvents(source).map((e) => [e.label, e.href])).toEqual([
      ['A', '#x'],
      ['B', undefined],
    ]);
  });

  it('wants a link or a reason', () => {
    expect(problems("{ year: 1, label: 'A' }")).toHaveLength(1);
    expect(problems("{ year: 1, label: 'A', unlinked: 'No source found.' }")).toEqual([]);
  });

  it('wants the link to lead somewhere', () => {
    expect(problems("{ year: 1, label: 'A', href: '/collection/hereford/' }")).toEqual([]);
    expect(problems("{ year: 1, label: 'A', href: '/collection/nowhere/' }")).toHaveLength(1);
    expect(problems("{ year: 1, label: 'A', href: '#note-snow' }")).toEqual([]);
    expect(problems("{ year: 1, label: 'A', href: '#map-x' }")).toHaveLength(1);
    expect(problems("{ year: 1, label: 'A', href: '#map-x' }", '<span id="map-x"></span>')).toEqual(
      [],
    );
  });
});

describe('timeline label packing', () => {
  it('keeps stems out of other labels when several events crowd together', () => {
    const boxes = [0.44, 0.5, 0.52, 0.55, 0.58].map((p) => ({ p, width: 260 }));
    const out = packLabels(boxes).map((s, i) => {
      const x = boxes[i]!.p * BAND_PX;
      const left = x - s.anchor * 260;
      return { ...s, x, left, right: left + 260 };
    });
    for (const a of out) {
      expect(a.left).toBeGreaterThanOrEqual(-0.1);
      expect(a.right).toBeLessThanOrEqual(BAND_PX + 0.1);
      for (const b of out) {
        if (a === b || a.side !== b.side) continue;
        if (a.lane === b.lane) expect(a.right <= b.left || b.right <= a.left).toBe(true);
        if (a.lane > b.lane) expect(a.x < b.left || a.x > b.right).toBe(true);
      }
    }
  });

  it('refuses a timeline it cannot lay out', () => {
    expect(() => packLabels(Array.from({ length: 20 }, () => ({ p: 0.5, width: 300 })))).toThrow(
      /no room/,
    );
  });
});
