import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { assertPreviewIsPrivate } from '../../../scripts/lib/essay-release.mjs';
import { STEP_PREFIX, readSteps } from './validators';

const ROOT = resolve(import.meta.dirname, '../../..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');

describe('the validators of the last build (D44)', () => {
  it('has a CI step for every validator the build runs', () => {
    const { build } = JSON.parse(read('package.json')).scripts as { build: string };
    const inBuild = [...build.matchAll(/npm run ([\w:]+):validate/g)].map((match) => match[1]);
    const steps = parse(read('.github/workflows/ci.yml')).jobs.verify.steps as {
      name: string;
      run?: string;
    }[];
    const inCi = steps.filter(({ name }) => name.startsWith(STEP_PREFIX));
    expect(inCi.map(({ name }) => name.slice(STEP_PREFIX.length))).toEqual(inBuild);
    for (const { name, run } of inCi) {
      expect(run).toBe(`npm run ${name.slice(STEP_PREFIX.length)}:validate`);
    }
  });

  it('reads results and links each to its step in the log', () => {
    const step = (name: string, number: number, conclusion: string | null) => ({
      name,
      number,
      status: conclusion ? 'completed' : 'in_progress',
      conclusion,
    });
    const jobs = [
      {
        html_url: 'https://x/job/1',
        steps: [
          step('Checkout', 1, 'success'),
          step('Validator: editorial', 2, 'failure'),
          step('Validator: indexing', 3, null),
        ],
      },
      { html_url: 'https://x/job/2' },
    ];
    expect(readSteps(jobs)).toEqual([
      { name: 'editorial', result: 'failure', url: 'https://x/job/1#step:2:1' },
      { name: 'indexing', result: 'running', url: 'https://x/job/1#step:3:1' },
    ]);
  });
});

describe('assertPreviewIsPrivate (D42)', () => {
  const on =
    (host: string, SHOW_UNRELEASED = '1') =>
    () =>
      assertPreviewIsPrivate({ SHOW_UNRELEASED, CF_PAGES: '1', CF_PAGES_URL: `https://${host}` });

  it('lets only the project behind Access show held essays', () => {
    expect(on('abc.terra-chartarum-preview.pages.dev')).not.toThrow();
    expect(on('abc.terra-chartarum.pages.dev')).toThrow(/Access/);
    expect(on('terra-chartarum-preview.pages.dev.example.org')).toThrow(/Access/);
    expect(() => assertPreviewIsPrivate({ SHOW_UNRELEASED: '1', CF_PAGES: '1' })).toThrow();
  });

  it('leaves ordinary builds and local authoring alone', () => {
    expect(on('abc.terra-chartarum.pages.dev', '')).not.toThrow();
    expect(() => assertPreviewIsPrivate({ SHOW_UNRELEASED: '1' })).not.toThrow();
  });
});
