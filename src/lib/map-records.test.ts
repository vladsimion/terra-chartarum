import { describe, expect, it } from 'vitest';
import { ALL_MAPS, CORPUS, HistoricalMapSchema } from './corpus';
import { readMapRecords } from './map-records';

// Map records as data (D8, D13 / KAN-576).

describe('map records', () => {
  it('reads one record per file, named by its id', () => {
    const records = readMapRecords();
    expect(records).toHaveLength(59);
    for (const { file, record } of records) {
      expect(file).toBe(`${(record as { id: string }).id}.yaml`);
    }
  });

  it('keeps every map public: the collection lists the same 59 maps', () => {
    expect(ALL_MAPS).toHaveLength(59);
    expect(CORPUS.map((m) => m.id)).toEqual(ALL_MAPS.map((m) => m.id));
    expect(ALL_MAPS.every((m) => m.releaseAt <= '2026-12-21' && !m.withdrawn)).toBe(true);
  });

  it('orders the collection by year, then id', () => {
    const keys = CORPUS.map((m) => [m.year, m.id] as const);
    const sorted = [...keys].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
    expect(keys).toEqual(sorted);
  });

  it('requires releaseAt and a well-formed withdrawal', () => {
    const base = { id: 'x', title: 'X', year: 1500, essaySlug: 'e', region: 'r', coords: [0, 0] };
    expect(HistoricalMapSchema.safeParse(base).success).toBe(false);
    expect(HistoricalMapSchema.safeParse({ ...base, releaseAt: '2026-01-01' }).success).toBe(true);
    expect(
      HistoricalMapSchema.safeParse({
        ...base,
        releaseAt: '2026-01-01',
        withdrawn: { on: '2027-01-10' },
      }).success,
    ).toBe(false);
  });
});
