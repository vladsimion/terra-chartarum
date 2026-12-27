import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SILENCE_STATES, silenceCauseLabel } from './silence-cause';

const ESSAY = readFileSync('src/content/essays/dacia.mdx', 'utf8');
const GLOSSARY = readFileSync('docs/handbook/glossary.md', 'utf8');
const READINGS = ['ORDINATIO', 'LITTERAE', 'RESTITVTIO', 'CORRECTIO', 'RASVRA', 'VACAT'];

describe('silence-state labels', () => {
  it('match the glossary, value for value and word for word', () => {
    const values = GLOSSARY.split('### `silence_state`')[1]!.split('\n### ')[0]!;
    expect(SILENCE_STATES).toEqual([...values.matchAll(/^\| `(\w+)`/gm)].map((m) => m[1]));
    const term = GLOSSARY.match(/^\| \*\*Silence state\*\*\s*\| [^:|]+: ([^|]+?)\.\s*\|/m)![1]!;
    expect(SILENCE_STATES.map(silenceCauseLabel)).toEqual(term.split(', '));
  });

  it.each(['censored', '', 'toString'])('refuses %j', (state) => {
    expect(() => silenceCauseLabel(state)).toThrow(/is not a silence state/);
  });
});

// Every stone's Six Readings, from its `stela-` anchor to the next one.
const stones = ESSAY.split(/id="stela-/)
  .slice(1)
  .map((part) => {
    const rows = [...part.matchAll(/^\| ([A-Z]+) +\| ([\d.]+) +\| (.+?) +\|$/gm)]
      .filter((m) => READINGS.includes(m[1]!))
      .slice(0, 6)
      .map((m) => [m[1]!, { score: Number(m[2]), verdict: m[3]! }] as const);
    return { id: part.slice(0, part.indexOf('"')), rows, reading: Object.fromEntries(rows) };
  });
const open = ESSAY.slice(ESSAY.indexOf('\nstillOpen:'), ESSAY.indexOf('\nchangelog:')).replace(
  /\s+/g,
  ' ',
);

// Decided with the author: the essay's text gives these no cause or no source yet,
// and "Still open" says so. Take a stone off its list when it gains one.
const CAUSE_OPEN = ['cantemir', 'russia', 'szathmari', 'secret'];
const UNCITED_ERASURE = ['josephine', 'russia', 'satellite'];
const CITED_ERASURE = ['secret'];

describe('the blanks and erasures on the wall', () => {
  it('reads all thirteen stones, six Readings each', () => {
    expect(stones).toHaveLength(13);
    for (const s of stones)
      expect(
        s.rows.map((r) => r[0]),
        s.id,
      ).toEqual(READINGS);
  });

  it.each(stones.map((s) => [s.id, s.reading.VACAT!] as const))(
    '%s opens its VACAT with a cause, or says it has none yet',
    (id, { score, verdict }) => {
      const cause = verdict.match(/^<SilenceCause state="(\w+)" \/>: \S/)?.[1];
      if (score < 1) expect(verdict).not.toContain('SilenceCause');
      else if (CAUSE_OPEN.includes(id)) expect(verdict).toMatch(/^_cause not yet named_: \S/);
      else expect(SILENCE_STATES).toContain(cause);
    },
  );

  it('scores RASVRA above 0 only on the stones listed as cited or still to be cited', () => {
    const scored = stones.filter((s) => s.reading.RASVRA!.score > 0).map((s) => s.id);
    expect(scored.filter((id) => !CITED_ERASURE.includes(id))).toEqual(UNCITED_ERASURE);
    expect(scored).toEqual(expect.arrayContaining(CITED_ERASURE));
  });

  it('lists both gaps under "Still open"', () => {
    expect(open).toMatch(/Four VACAT verdicts name no cause yet: Cantemir, the Russian/);
    expect(open).toMatch(/Three RASVRA verdicts cite no source yet: the Josephine survey 4\.5/);
    expect(open).toMatch(/The secret century's RASVRA 4\.5 rests on/);
  });

  it('repeats the stones’ scores in the Collatio', () => {
    const table = ESSAY.slice(ESSAY.indexOf('| Reading    | Herefordia'));
    const by = (id: string) => stones.find((s) => s.id === id)!.reading;
    for (const name of READINGS) {
      const cells = table.match(new RegExp(`^\\| ${name} .*$`, 'm'))![0].split('|');
      const [h, v, delta] = cells.slice(2, 5).map((c) => Number(c.trim().replace('−', '-')));
      expect([h, v], name).toEqual([by('hereford')[name]!.score, by('vesconte')[name]!.score]);
      expect(delta, name).toBe(v! - h!);
    }
  });
});
