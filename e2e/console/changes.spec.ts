import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Changing records from the console (KAN-578), against a GitHub played by the
 * test: files come from the working tree, writes are recorded, and any call
 * the test does not know fails. Nothing here can reach the real repository.
 */
const ROOT = resolve(import.meta.dirname, '../..');
const API = 'https://api.github.com/';
const REPO = 'repos/vladsimion/terra-chartarum';
const PROPOSALS = 'repos/vladsimion/terra-chartarum-proposals';
const built = JSON.parse(readFileSync(resolve(ROOT, 'admin/dist/index.json'), 'utf8')) as {
  commit: string;
  records: {
    kind: string;
    id: string;
    path: string;
    releaseAt: string;
    withdrawn: unknown;
    room: string;
    roomAnchor: boolean;
    essaySlug?: string;
  }[];
};

/**
 * Every record is live here, whatever its state in the repository: holding or
 * withdrawing one from the console must not turn this suite red.
 */
for (const record of built.records) {
  record.releaseAt = '2026-01-01';
  record.withdrawn = null;
}
const source = (path: string) =>
  readFileSync(resolve(ROOT, path), 'utf8')
    .replace(/^withdrawn:\n(?: .*\n)+/m, '')
    .replace(/^releaseAt: .*$/m, "releaseAt: '2026-01-01'");
const all = (kind: string) => built.records.filter((record) => record.kind === kind);

interface Write {
  method: string;
  path: string;
  body: Record<string, unknown>;
}

async function github(page: Page, { token = true, moved = false, issues = [] as unknown[] } = {}) {
  const writes: Write[] = [];
  let head = built.commit;
  if (token) {
    await page.addInitScript(() =>
      localStorage.setItem(
        'terra-chartarum-console:token',
        JSON.stringify({ token: 'github_pat_test', expires: '2099-01-01' }),
      ),
    );
  }
  await page.route('**/index.json', (route) => route.fulfill({ json: built }));
  await page.route(`${API}**`, async (route) => {
    // Answers take time, as GitHub's do, so a test that forgets to wait fails every time.
    await new Promise((done) => setTimeout(done, 100));
    const request = route.request();
    const path = decodeURIComponent(request.url().slice(API.length));
    const method = request.method();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, json: body, headers: cors });
    if (method !== 'GET') {
      writes.push({ method, path, body: request.postDataJSON() });
      if (path === `${REPO}/git/trees`) return json({ sha: 'tree' });
      if (path === `${REPO}/git/commits`) return json({ sha: 'c0ffee' });
      if (path === `${REPO}/git/refs/heads/main`) {
        if (moved) {
          moved = false;
          head = 'someone-else';
          return json({ message: 'Update is not a fast forward' }, 422);
        }
        return json({});
      }
      if (path === `${PROPOSALS}/labels`) return json({});
      if (path === `${PROPOSALS}/issues`) {
        const { title, body, labels } = request.postDataJSON();
        const issue = {
          number: 1,
          title,
          body,
          html_url: 'https://github.com/x/1',
          created_at: '2026-12-22T00:00:00Z',
          labels: labels.map((name: string) => ({ name })),
        };
        return json(issue);
      }
    } else {
      if (path === `${REPO}/git/ref/heads/main`) return json({ object: { sha: head } });
      if (path.startsWith(`${REPO}/compare/`)) return json({ status: 'ahead', files: [] });
      if (path.startsWith(`${REPO}/git/commits/`)) return json({ tree: { sha: 'base' } });
      const file = path.match(/\/contents\/(.+)\?ref=/)?.[1];
      if (file) {
        return route.fulfill({ body: source(file), headers: cors });
      }
      if (path.includes('/check-runs')) {
        const run = { name: 'CI', status: 'completed', conclusion: 'success', html_url: '#' };
        return json({ check_runs: [run] });
      }
      if (path.includes('/daily-build.yml/')) return json({ workflow_runs: [] });
      if (path.startsWith(`${PROPOSALS}/issues?`)) return json(issues);
      if (path === REPO || path === PROPOSALS) return json({ permissions: { push: true } });
    }
    return json({ message: `unexpected ${method} ${path}` }, 500);
  });
  return writes;
}

const tree = (writes: Write[]) =>
  writes.find(({ path }) => path.endsWith('/git/trees'))!.body.tree as {
    path: string;
    content: string;
  }[];

test('without a token nothing can be changed, and the page says where to add one', async ({
  page,
}) => {
  await github(page, { token: false });
  await page.goto('/essays/dacia/');
  const change = page.getByRole('region', { name: 'Change', exact: true });
  await expect(change.getByRole('link', { name: 'Add it in Settings' })).toBeVisible();
  await expect(change.getByRole('button')).toHaveCount(0);
});

test('holding an essay is one reviewed commit that changes one line', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/cartography/');
  await page.getByRole('button', { name: 'Hold' }).click();
  await expect(page.getByRole('heading', { name: 'Review' })).toBeFocused();
  await expect(page.locator('.diff')).toHaveText(
    /^- releaseAt: .*\n\+ releaseAt: '2099-01-01'\s*$/,
  );
  expect(writes).toEqual([]);

  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('Hold essay cartography');
  await expect(page.locator('[data-checks]')).toHaveText('Passed: all 1 checks');
  const [file, ...others] = tree(writes);
  expect(others).toEqual([]);
  expect(file.content).toBe(
    source('src/content/essays/cartography.md').replace("'2026-01-01'", "'2099-01-01'"),
  );
  expect(writes.at(-1)).toMatchObject({ method: 'PATCH', body: { sha: 'c0ffee', force: false } });
});

test('an essay that other pages link to is withdrawn, not held', async ({ page }) => {
  await github(page);
  await page.goto('/essays/dacia/');
  await page.getByRole('button', { name: 'Hold' }).click();
  await expect(page.getByRole('alert')).toContainText('Corpus Chartarum Daciae page');
  await expect(page.getByRole('button', { name: 'Commit to main' })).toHaveCount(0);
});

test('withdrawing an essay offers its own maps, unticked', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/dacia/');
  const boxes = page.locator('input[name="maps"]');
  await expect(boxes.first()).toBeVisible();
  await expect(page.locator('input[name="maps"]:checked')).toHaveCount(0);
  await boxes.first().check();
  await page.getByLabel('Reason for withdrawing').fill('rights query');
  await page.getByRole('button', { name: 'Withdraw' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toBeVisible();
  expect(tree(writes)).toHaveLength(2);
  for (const { content } of tree(writes)) expect(content).toContain("  reason: 'rights query'\n");
});

test('a map used by a live essay cannot be held', async ({ page }) => {
  const essays = new Set(all('essay').map(({ id }) => id));
  const map = all('map').find(({ essaySlug }) => essays.has(essaySlug!))!;
  const writes = await github(page);
  await page.goto(`/maps/${map.id}/`);
  await page.getByRole('button', { name: 'Hold' }).click();
  await expect(page.getByRole('alert')).toContainText(`'${map.essaySlug}'`);
  await expect(page.getByRole('button', { name: 'Commit to main' })).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('a new headline clears the old one in the same commit', async ({ page }) => {
  const old = all('essay').find(({ roomAnchor }) => roomAnchor)!;
  const next = built.records.find(
    (record) => record.kind === 'essay' && record.room === old.room && !record.roomAnchor,
  )!;
  const writes = await github(page);
  await page.goto(`/essays/${next.id}/`);
  await page.getByLabel('Headline of its primary room').check();
  await page.getByRole('button', { name: 'Review rooms and links' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText(`(was ${old.id})`);
  const files = new Map(tree(writes).map(({ path, content }) => [path, content]));
  expect(files.get(next.path)).toMatch(/^roomAnchor: true$/m);
  expect(files.get(old.path)).not.toMatch(/^roomAnchor: true$/m);
});

test('if main moved during the review, nothing is overwritten', async ({ page }) => {
  await github(page, { moved: true });
  await page.goto('/essays/cartography/');
  await page.getByRole('button', { name: 'Hold' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.getByRole('alert')).toContainText('nothing was committed');
  await expect(page.locator('[data-committed]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Hold' })).toBeVisible();
});

test('a proposal becomes an issue and commits nothing', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/dacia/');
  await page.getByText('Propose a change').click();
  await page.getByLabel('Section').selectOption('The church that is both');
  await page.getByLabel('The words it is about').fill('a <b>small</b> church');
  await page.getByLabel('Proposed change').fill('a parish church');
  await page.getByRole('button', { name: 'File proposal' }).click();
  await expect(page.getByRole('alert')).toContainText('Give a reason.');
  await page.getByLabel('Reason', { exact: true }).fill('more exact');
  await page.getByRole('button', { name: 'File proposal' }).click();
  await expect(page.getByText('essay dacia: The church that is both (open)')).toBeVisible();
  // What was typed is shown as text, never as markup.
  await page.getByText('essay dacia: The church that is both (open)').click();
  await expect(page.locator('.prewrap')).toContainText('<b>small</b>');
  expect(writes.every(({ path }) => path.startsWith(PROPOSALS))).toBe(true);
});

test('settings keep a fine-grained token in this browser and can remove it', async ({ page }) => {
  await github(page, { token: false });
  await page.goto('/settings/');
  await page.getByLabel('Token').fill('ghp_classic');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.getByRole('alert')).toContainText('github_pat_');
  await page.getByLabel('Token').fill('github_pat_abc');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.locator('[data-expiry]')).toContainText('in 90 days');
  await expect(page.getByText('terra-chartarum-proposals: found.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove token' }).click();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('every screen fits 360 px, passes axe and breaks no content policy', async ({ page }) => {
  const refused: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') refused.push(message.text());
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await github(page);
  const map = readdirSync(resolve(ROOT, 'data/maps'))[0].replace('.yaml', '');
  for (const path of ['/', '/settings/', '/essays/dacia/', `/maps/${map}/`]) {
    await page.goto(path);
    await expect(page.getByText('Loading…')).toHaveCount(0);
    for (const summary of await page.locator('summary').all()) await summary.click();
    const { scrollWidth, clientWidth } = await page.evaluate(() => document.documentElement);
    expect([path, scrollWidth]).toEqual([path, clientWidth]);
    const small = await page
      .locator('main :is(button, select, summary, .tick, input:not([type="checkbox"]))')
      .evaluateAll((controls) =>
        controls
          .filter((control) => control.getBoundingClientRect().height < 43.5)
          .map((control) => control.outerHTML.slice(0, 80)),
      );
    expect([path, small]).toEqual([path, []]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect([path, violations.map(({ id, nodes }) => [id, nodes[0].html])]).toEqual([path, []]);
  }
  expect(refused).toEqual([]);
});
