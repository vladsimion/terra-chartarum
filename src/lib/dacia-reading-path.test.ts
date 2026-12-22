import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Terra Sigillata's reading path (KAN-566): what a new reader is told before the
// first stone, how the wall and the trench point at each other, and how it closes.
const BODY = readFileSync('src/content/essays/dacia.mdx', 'utf8').split(/^---$/m).slice(2).join('');
const at = (marker: string) => {
  const i = BODY.indexOf(marker);
  expect(i, `"${marker}" is in the essay`).toBeGreaterThanOrEqual(0);
  return i;
};
const paragraphs = (from: string, to: string) =>
  BODY.slice(at(from), at(to))
    .split(/\n\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim());

describe('the opening', () => {
  it('has an abstract of 100 to 150 words before the first section', () => {
    const abstract = BODY.slice(at('**Abstract.**'), at('<Section id="brief"'));
    const words = abstract.replace('**Abstract.**', '').trim().split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(100);
    expect(words).toBeLessThanOrEqual(150);
  });

  it.each([
    ...['ORDINATIO', 'LITTERAE', 'RESTITVTIO', 'CORRECTIO', 'RASVRA', 'VACAT'],
    ...['MENSVRA', 'AVCTORITAS', 'NOMINA', 'LIMES', 'SILENTIVM'],
  ])('glosses %s where it first appears', (term) => {
    expect(BODY.slice(BODY.search(new RegExp(`\\b${term}\\b`)))).toMatch(
      new RegExp(`^${term}\\*\\* \\(_(the|it) [a-z ]+_\\)`),
    );
  });

  it('names the five continuities together', () => {
    const senses = ['place', 'people', 'name', 'map', 'authority'];
    const brief = paragraphs('<Section id="brief"', '<Section id="museum"');
    expect(brief.some((p) => senses.every((s) => p.includes(`the ${s}`)))).toBe(true);
  });
});

describe('the worked example of the two instruments', () => {
  const example = () =>
    paragraphs('The two instruments overlap', '<Section id="museum"')[0].replace(/\*/g, '');
  const scores = (marker: string) =>
    new Map(
      [
        ...BODY.slice(at(marker))
          .match(/(?:^\|.*\n)+/m)![0]
          .matchAll(/^\| ([A-Z]+) +\| ([\d.]+) /gm),
      ].map((m) => [m[1], m[2]]),
    );

  it('quotes the scores the Josephine survey was given', () => {
    const stone = scores('<h4 id="stela-josephine">');
    const layer = scores('**Stratum IV ·');
    const text = example();
    expect(text).toContain(`LITTERAE score ${stone.get('LITTERAE')}:`);
    expect(text).toContain(`NOMINA score ${layer.get('NOMINA')}:`);
    expect(stone.get('CORRECTIO')).toBe(layer.get('MENSVRA'));
    expect(text).toContain(`both reach ${stone.get('CORRECTIO')},`);
    expect(text).toContain(`RASVRA ${stone.get('RASVRA')},`);
    expect(text).toContain(`VACAT ${stone.get('VACAT')},`);
    expect(text).toContain(`SILENTIVM ${layer.get('SILENTIVM')},`);
  });
});

describe('the trench', () => {
  it('links every layer to its own stone', () => {
    const steps = BODY.split('<div data-scrolly-step>').slice(1);
    expect(steps).toHaveLength(13);
    for (const step of steps) {
      const id = step.match(/<h4 id="stratum-([a-z]+)">/)?.[1];
      const link = step.match(/_On the wall:_ \[stela ([IVX]+)\]\(#stela-([a-z]+)\)/);
      expect(link?.[2], `stratum ${id}`).toBe(id);
      expect(BODY).toContain(`<h4 id="stela-${id}">${link?.[1]} ·`);
    }
  });

  it('draws the secret century from 11.0 up to 3.7 cm on the core sample scale', () => {
    const top = (id: string) =>
      Number(
        BODY.slice(at(`<a href="#stratum-${id}"`)).match(
          /<rect x="13" y="([\d.]+)" width="56"/,
        )?.[1],
      );
    const surface = top('satellite');
    const perCm = (top('secret') - surface) / 11;
    const [, y, height] = BODY.slice(at('data-band="1916-1989"'))
      .match(/y="([\d.]+)" width="56" height="([\d.]+)"/)!
      .map(Number);
    expect(y).toBeCloseTo(surface + 3.7 * perCm, 0);
    expect(y + height).toBeCloseTo(surface + 11 * perCm, 0);
  });
});

describe('the closing synthesis', () => {
  it('answers each continuity in its own paragraph, after the last pit', () => {
    expect(at('### What remains when the map disappears?')).toBeGreaterThan(at('### Pit 4'));
    const text = paragraphs('### What remains when the map disappears?', '## Finds shed');
    for (const sense of ['The name', 'The map', 'Authority', 'The place', 'The people']) {
      expect(text.filter((p) => p.startsWith(`**${sense}**`))).toHaveLength(1);
    }
    expect(text.find((p) => p.startsWith('**The people**'))).toContain('not judged');
  });
});
