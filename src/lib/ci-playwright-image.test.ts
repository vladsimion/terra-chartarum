import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// CI runs the browser tests in Playwright's own image. Its browsers match one
// Playwright version only, so updating the package means updating the image too.
it('runs CI’s browser tests in the image of the locked Playwright version', () => {
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const version = lock.packages['node_modules/@playwright/test'].version;
  const images = readFileSync('.github/workflows/ci.yml', 'utf8').match(
    /mcr\.microsoft\.com\/playwright:\S+/g,
  );
  expect(images).toEqual([`mcr.microsoft.com/playwright:v${version}-noble`]);
});
