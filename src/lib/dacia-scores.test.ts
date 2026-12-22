import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Terra Sigillata's scores are argued from its scale anchors (KAN-565), so each
// scale defines its middle as well as its ends, and a section comparison may
// only plot the scores its strata were given.
const BODY = readFileSync('src/content/essays/dacia.mdx', 'utf8');
const SEALS = ['MENSVRA', 'AVCTORITAS', 'NOMINA', 'LIMES', 'SILENTIVM'];
const READINGS = ['ORDINATIO', 'LITTERAE', 'RESTITVTIO', 'CORRECTIO', 'RASVRA', 'VACAT'];

/** The first table after `marker`: header row, then body rows, as trimmed cells. */
function tableAfter(marker: string): string[][] {
  const at = BODY.indexOf(marker);
  expect(at, `"${marker}" is in the essay`).toBeGreaterThanOrEqual(0);
  const table = BODY.slice(at).match(/(?:^\|.*\n)+/m)?.[0] ?? '';
  const rows = table
    .trim()
    .split('\n')
    .map((row) =>
      row
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  return rows.filter((_, i) => i !== 1);
}

describe.each([
  ['the Five Seals', 'Seal', SEALS],
  ['the Six Readings', 'Reading', READINGS],
])('scale anchors: %s', (title, first, names) => {
  it('defines 0, 2.5 and 5 for every entry', () => {
    const [header, ...rows] = tableAfter(`### Scale anchors · ${title}\n`);
    expect(header).toEqual([first, '0', '2.5', '5']);
    expect(rows.map((row) => row[0])).toEqual(names);
    for (const row of rows) expect(row.every(Boolean), `${row[0]} has no empty cell`).toBe(true);
  });
});

describe('section comparisons', () => {
  const series = [...BODY.matchAll(/label: '(\S+) · [^']+', values: \[([^\]]+)\]/g)];

  it('finds the three comparisons', () => {
    expect(series).toHaveLength(6);
  });

  it.each(series.map((m) => [m[1], m[2]]))('stratum %s is plotted at its scores', (id, values) => {
    const scores = tableAfter(`**Stratum ${id} ·`)
      .slice(1)
      .map((row) => Number(row[1]));
    expect(values.split(',').map((v) => Number((Number(v) * 5).toFixed(1)))).toEqual(scores);
  });
});
