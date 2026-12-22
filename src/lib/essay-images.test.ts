import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// An image without a size takes no space until it loads, then pushes everything
// below it down while someone is reading or about to click.
it('gives every essay image a width and a height', () => {
  const dir = 'src/content/essays';
  const images = readdirSync(dir)
    .filter((file) => file.endsWith('.mdx'))
    .flatMap((file) => {
      const source = readFileSync(`${dir}/${file}`, 'utf8');
      return [...source.matchAll(/<img\b[\s\S]*?\/>/g)].map((m) => ({
        at: `${file}:${source.slice(0, m.index).split('\n').length}`,
        sized: /\swidth=["{]\d/.test(m[0]) && /\sheight=["{]\d/.test(m[0]),
      }));
    });
  expect(images.length).toBeGreaterThan(0);
  expect(images.filter((image) => !image.sized).map((image) => image.at)).toEqual([]);
});
