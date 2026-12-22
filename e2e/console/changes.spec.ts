import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * Changing records from the console (KAN-578 to KAN-581), against a GitHub played by the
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
  manifests: { id: string; path: string; stage: string; problems: Record<string, string[]> }[];
  programmes: { id: string; path: string; state: string }[];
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

interface Options {
  /** Whether this browser holds a token. */
  token?: boolean;
  /** Whether `main` moves while the first change is reviewed. */
  moved?: boolean;
  /** Whether the token's account may push: the editor, or a contributor. */
  push?: boolean;
  /** Open proposals; a filed one is added, a closed one removed. */
  issues?: { number: number; [field: string]: unknown }[];
}

async function github(
  page: Page,
  { token = true, moved = false, push = true, issues = [] }: Options = {},
) {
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
        issues.push(issue);
        return json(issue);
      }
      if (path.startsWith(`${PROPOSALS}/issues/1`)) {
        if (request.postDataJSON().state === 'closed') issues.length = 0;
        return json({});
      }
    } else {
      if (path === `${REPO}/git/ref/heads/main`) return json({ object: { sha: head } });
      if (path.startsWith(`${REPO}/compare/`)) return json({ status: 'ahead', files: [] });
      if (path.startsWith(`${REPO}/git/commits/`)) return json({ tree: { sha: 'base' } });
      const file = path.match(/\/contents\/(.+)\?ref=/)?.[1];
      if (file) {
        if (!existsSync(resolve(ROOT, file))) return json({ message: 'Not Found' }, 404);
        return route.fulfill({ body: source(file), headers: cors });
      }
      if (path.includes('/check-runs')) {
        const run = { name: 'CI', status: 'completed', conclusion: 'success', html_url: '#' };
        return json({ check_runs: [run] });
      }
      if (path.includes('/ci.yml/')) {
        const run = {
          id: 7,
          head_sha: built.commit,
          created_at: '2026-12-22T00:00:00Z',
          html_url: 'https://github.com/x/runs/7',
        };
        return json({ workflow_runs: [run] });
      }
      if (path.startsWith(`${REPO}/actions/runs/7/jobs`)) {
        const step = (name: string, number: number, conclusion: string) => ({
          name,
          number,
          status: 'completed',
          conclusion,
        });
        const steps = [
          step('Validator: editorial', 9, 'success'),
          step('Validator: geo:interop', 21, 'failure'),
        ];
        return json({ jobs: [{ html_url: 'https://github.com/x/job/1', steps }] });
      }
      if (path.includes('/daily-build.yml/')) return json({ workflow_runs: [] });
      if (path.startsWith(`${PROPOSALS}/issues?`)) return json(issues);
      if (path === `${PROPOSALS}/issues/1`) return json(issues[0]);
      if (path === REPO || path === PROPOSALS) return json({ permissions: { push } });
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
  await page.goto('/essays/dacia/#publication');
  const change = page.getByRole('region', { name: 'Change', exact: true });
  await expect(change.getByRole('link', { name: 'Add it in Settings' })).toBeVisible();
  await expect(change.getByRole('button')).toHaveCount(0);
});

test('holding an essay is one reviewed commit that changes one line', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/cartography/#publication');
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
  await page.goto('/essays/dacia/#publication');
  await page.getByRole('button', { name: 'Hold' }).click();
  await expect(page.getByRole('alert')).toContainText('Corpus Chartarum Daciae page');
  await expect(page.getByRole('button', { name: 'Commit to main' })).toHaveCount(0);
});

test('withdrawing an essay offers its own maps, unticked', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/dacia/#publication');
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
  await page.goto(`/essays/${next.id}/#publication`);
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
  await page.goto('/essays/cartography/#publication');
  await page.getByRole('button', { name: 'Hold' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.getByRole('alert')).toContainText('nothing was committed');
  await expect(page.locator('[data-committed]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Hold' })).toBeVisible();
});

test('a proposal becomes an issue and commits nothing', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/dacia/#proposals');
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

test('moving a stage changes one line of the manifest', async ({ page }) => {
  const manifest = built.manifests.find(({ id }) => id === 'dacia')!;
  const writes = await github(page);
  await page.goto('/essays/dacia/#publication');
  await page.locator('select[name="stage"]').selectOption('design-qa');
  await page.getByRole('button', { name: 'Move stage' }).click();
  await expect(page.locator('.diff')).toHaveText(
    /^- {3}"stage": "publish",\n\+ {3}"stage": "design-qa",\s*$/,
  );
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('design-qa (was publish)');
  const source = readFileSync(resolve(ROOT, manifest.path), 'utf8');
  expect(tree(writes)).toMatchObject([
    { path: manifest.path, content: source.replace('"stage": "publish"', '"stage": "design-qa"') },
  ]);
});

test('a stage whose requirements are not met is refused with the reasons', async ({ page }) => {
  const { id, problems } = built.manifests.find(
    ({ stage, problems: found }) => stage === 'concept' && found.publish.length > 0,
  )!;
  const writes = await github(page);
  await page.goto(`/essays/${id}/#publication`);
  await page.locator('select[name="stage"]').selectOption('publish');
  await page.getByRole('button', { name: 'Move stage' }).click();
  await expect(page.getByRole('alert')).toContainText(problems.publish[0]);
  await expect(page.getByRole('button', { name: 'Commit to main' })).toHaveCount(0);
  expect(writes).toEqual([]);
});

test('a programme is parked only with a restart condition', async ({ page }) => {
  const programme = built.programmes.find(({ state }) => state === 'active')!;
  const writes = await github(page);
  await page.goto(`/programmes/${programme.id}/`);
  await page.locator('select[name="state"]').selectOption('parked');
  await page.getByRole('button', { name: 'Review programme' }).click();
  await expect(page.getByRole('alert')).toContainText('restart_condition');
  await page.getByLabel(/Restart condition/).fill('Two readers ask for it');
  await page.getByRole('button', { name: 'Review programme' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('parked (was active)');
  const [file, ...others] = tree(writes);
  expect(others).toEqual([]);
  expect(file.path).toBe(programme.path);
  expect(file.content).toMatch(/^state: parked$/m);
  expect(file.content).toContain('Two readers ask for it');
});

test('reordering a room is one commit, by keyboard', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/rooms/map/');
  const order = page.getByRole('region', { name: 'Reading order' });
  const titles = order.locator('.card-title');
  const second = (await titles.nth(1).textContent())!.replace('2. ', '');
  await page.getByRole('button', { name: `Move ${second} up` }).focus();
  await page.keyboard.press('Enter');
  await expect(titles.first()).toHaveText(`1. ${second}`);
  await expect(page.getByRole('button', { name: `Move ${second} down` })).toBeFocused();
  await page.getByRole('button', { name: 'Review order' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('Reorder room map');
  expect(writes.filter(({ path }) => path.endsWith('/git/commits'))).toHaveLength(1);
  for (const { path, content } of tree(writes)) {
    expect(content.replace(/^order: .*$/m, '')).toBe(source(path).replace(/^order: .*$/m, ''));
  }
});

test('a contributor sees every record, changes none and can propose', async ({ page }) => {
  const issues = [
    {
      number: 1,
      title: 'essay dacia: Intro',
      body: 'text',
      html_url: 'https://github.com/x/1',
      created_at: '2026-12-22T00:00:00Z',
      labels: [{ name: 'essay:dacia' }],
    },
  ];
  await github(page, { push: false, issues });
  await page.goto('/essays/dacia/#publication');
  const panel = page.getByRole('tabpanel', { name: 'Publication' });
  await expect(panel.locator('[data-read-only]')).toBeVisible();
  await expect(panel.getByRole('button')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Proposals' }).click();
  await page.getByText('essay dacia: Intro (open)').click();
  await expect(page.getByRole('link', { name: 'Issue 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(Accept|Decline|Mark reviewed)/ })).toHaveCount(
    0,
  );
  await expect(page.getByText('Propose a change', { exact: true })).toBeVisible();
  for (const path of ['/rooms/map/', '/programmes/transylvania/', '/programmes/', '/essays/']) {
    await page.goto(path);
    await expect(page.locator('[data-read-only]')).toBeVisible();
  }
});

test('a contributor may use a classic token', async ({ page }) => {
  await github(page, { token: false, push: false });
  await page.goto('/settings/');
  await page.getByLabel('Token').fill('ghp_classic');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.getByText('you are a contributor')).toBeVisible();
});

test('a new essay is proposed, then accepted as a concept in one commit', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/#propose');
  // The form that adds an essay without a proposal has fields of the same names.
  const area = page.locator('[data-proposals]');
  await page.getByText('Propose a new essay').click();
  await area.getByLabel('Title').fill('The river that moved');
  await area
    .getByLabel('The question it asks')
    .fill('What does a boundary river do to a map when the river itself changes its course?');
  await area.getByLabel('Room').selectOption('map');
  await area.getByLabel('Why it belongs on this site').fill('Because of maps.');
  await area.getByRole('button', { name: 'File proposal' }).click();
  await page.getByText(/The river that moved \(open\)/).click();
  await area.getByRole('button', { name: 'Accept as a concept' }).click();
  await expect(area.getByLabel('Address')).toHaveValue('the-river-that-moved');
  await area.getByRole('button', { name: 'Review the concept' }).click();
  await expect(area.getByRole('alert')).toContainText('needs at least 80 characters');
  await area
    .getByLabel('Why this site (public)')
    .fill('The Danube and Tisza sheets already here show the same bend in three different places.');
  await area.getByRole('button', { name: 'Review the concept' }).click();
  await area.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.getByText('The proposal is accepted and closed.')).toBeVisible();
  const [file, ...others] = tree(writes);
  expect(others).toEqual([]);
  expect(file.path).toBe('data/editorial/the-river-that-moved/manifest.json');
  expect(JSON.parse(file.content)).toMatchObject({ stage: 'concept', room: 'map' });
  expect(writes.at(-1)!.path.startsWith(`${PROPOSALS}/issues/1`)).toBe(true);
});

test('the editor adds an essay idea without a proposal', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/');
  await page.getByText('Add an essay', { exact: true }).click();
  const area = page.locator('[data-create="essay"]');
  await area.getByLabel('Title').fill('The Lighthouse on the Chart');
  await expect(area.getByLabel('Address')).toHaveValue('the-lighthouse-on-the-chart');
  await area.getByLabel('Room').selectOption('road');
  await area.getByLabel('Programme').selectOption('crusades');
  await area.getByLabel('Question or thesis').fill('A question about lighthouses. '.repeat(4));
  await area.getByLabel('Why this site').fill('A reason that it belongs here. '.repeat(4));
  await area.getByRole('button', { name: 'Review the concept' }).click();
  await area.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('the-lighthouse-on-the-chart');
  await expect(area.getByLabel('Title')).toHaveValue('');
  const [file, ...others] = tree(writes);
  expect(others).toEqual([]);
  expect(file.path).toBe('data/editorial/the-lighthouse-on-the-chart/manifest.json');
  expect(JSON.parse(file.content)).toMatchObject({ stage: 'concept', programme: 'crusades' });
  expect(writes.some(({ path }) => path.startsWith(PROPOSALS))).toBe(false);
});

test('a programme is added in one commit; if main moved, what was typed stays', async ({
  page,
}) => {
  const writes = await github(page, { moved: true });
  await page.goto('/programmes/');
  await page.getByText('Add a programme', { exact: true }).click();
  await page.getByLabel('Title').fill('Lights on the Coast');
  await expect(page.getByLabel(/^Code/)).toHaveValue('lights-on-the-coast');
  await page.locator('select[name="state"]').selectOption('active');
  await page.getByRole('button', { name: 'Review the new programme' }).click();
  await expect(page.getByRole('alert')).toContainText('needs a dossier');
  await page.locator('select[name="state"]').selectOption('concept');
  await page.getByRole('button', { name: 'Review the new programme' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.getByRole('alert')).toContainText('nothing was committed');
  await expect(page.getByLabel('Title')).toHaveValue('Lights on the Coast');
  writes.length = 0;
  await page.getByRole('button', { name: 'Review the new programme' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('Add programme lights-on-the-coast');
  expect(tree(writes).map(({ path }) => path)).toEqual([
    'data/programmes/lights-on-the-coast.yaml',
  ]);
});

test('a planned essay is started held, in one commit', async ({ page }) => {
  const written = new Set(all('essay').map(({ id }) => id));
  const { id, path } = built.manifests.find((manifest) => !written.has(manifest.id))!;
  const writes = await github(page);
  await page.goto(`/essays/${id}/#publication`);
  await page.getByRole('button', { name: 'Start the essay' }).click();
  await expect(page.getByRole('alert')).toContainText('Give a summary');
  await page.getByLabel('Subtitle').fill('A subtitle');
  await page.getByLabel(/^Summary/).fill('One sentence.');
  await page.getByLabel('Primary room').selectOption('road');
  await page.getByLabel(/^First year/).fill('1500');
  await page.getByLabel(/^Last year/).fill('1900');
  await page.getByRole('button', { name: 'Start the essay' }).click();
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText(`Start essay ${id}, held`);
  const files = new Map(tree(writes).map((file) => [file.path, file.content]));
  expect([...files.keys()]).toEqual([
    path,
    `src/content/essays/${id}.mdx`,
    `public/covers/${id}.svg`,
  ]);
  expect(files.get(`src/content/essays/${id}.mdx`)).toMatch(/^releaseAt: '2099-01-01'$/m);
  expect(JSON.parse(files.get(path)!)).not.toHaveProperty('room');
});

test('a written essay is put in a programme', async ({ page }) => {
  const writes = await github(page);
  await page.goto('/essays/cities-remember/#publication');
  await page.getByLabel('Belongs to').selectOption('tc-cosmography');
  await page.getByRole('button', { name: 'Review its programme' }).click();
  await expect(page.locator('.diff')).toHaveText(/^\+ programme: tc-cosmography\s*$/);
  await page.getByRole('button', { name: 'Commit to main' }).click();
  await expect(page.locator('[data-committed]')).toContainText('in programme tc-cosmography');
  expect(tree(writes)).toHaveLength(1);
});

test('the six tabs work by keyboard and by address', async ({ page }) => {
  await github(page);
  await page.goto('/essays/dacia/');
  await expect(page.getByRole('tab')).toHaveText([
    'Content',
    'References',
    'Relationships',
    'Publication',
    'History',
    'Proposals',
  ]);
  await expect(page.getByRole('tabpanel')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Content' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tabpanel', { name: 'References' })).toBeVisible();
  await expect(page).toHaveURL(/#references$/);
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: 'Proposals' })).toBeFocused();
  await page.reload();
  await expect(page.getByRole('tabpanel', { name: 'Proposals' })).toBeVisible();
});

test('a page whose script did not load says so', async ({ page, request }) => {
  await github(page);
  const missing = await request.get('/_astro/of-an-earlier-build.js');
  expect(missing.status()).toBe(404);
  // What a browser keeps when a build renames a script: here, every script that the
  // page's own one imports, because which of them exist is up to the bundler.
  await page.route(/\/_astro\/(?!hoisted\.)[^/]+\.js$/, (route) =>
    route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }),
  );
  await page.goto('/essays/dacia/');
  await expect(page.getByRole('alert')).toContainText('The script of this page did not load');
  await expect(page.getByText('Loading…')).toHaveCount(0);
});

test('declining a proposal closes its issue with the reason', async ({ page }) => {
  const issue = {
    number: 1,
    title: 'essay dacia: Intro',
    body: 'text',
    html_url: 'https://github.com/x/1',
    created_at: '2026-12-22T00:00:00Z',
    labels: [{ name: 'essay:dacia' }, { name: 'status:open' }],
  };
  const writes = await github(page, { issues: [issue] });
  await page.goto('/essays/dacia/#proposals');
  await page.getByText('essay dacia: Intro (open)').click();
  await page.getByLabel('Reason for declining (optional)').fill('a test');
  await page.getByRole('button', { name: 'Decline' }).click();
  await expect(page.getByText('No open proposals.')).toBeVisible();
  expect(writes.map(({ body }) => body)).toContainEqual({ body: 'Declined: a test' });
  expect(writes.at(-1)).toMatchObject({
    method: 'PATCH',
    body: {
      labels: ['essay:dacia', 'status:declined'],
      state: 'closed',
      state_reason: 'not_planned',
    },
  });
});

test('the integrity page shows each validator with a link to its log', async ({ page }) => {
  await github(page, { token: false });
  await page.goto('/integrity/');
  const failed = page.locator('[data-result="failure"]');
  await expect(failed).toContainText('Failed');
  await expect(failed.getByRole('link', { name: 'geo:interop' })).toHaveAttribute(
    'href',
    'https://github.com/x/job/1#step:21:1',
  );
  await expect(page.locator('[data-result="success"]')).toContainText('editorial');
});

test('a saved query downloads as CSV and JSON', async ({ page, request }) => {
  await github(page);
  await page.goto('/graph/');
  const href = await page.getByRole('link', { name: 'CSV' }).first().getAttribute('href');
  const csv = await request.get(href!);
  expect(csv.ok()).toBe(true);
  expect((await csv.text()).split('\r\n')[0]).toContain(',');
  const json = await request.get(href!.replace(/csv$/, 'json'));
  expect(Array.isArray(await json.json())).toBe(true);
});

test('settings keep a fine-grained token in this browser and can remove it', async ({ page }) => {
  await github(page, { token: false });
  await page.goto('/settings/');
  await page.getByLabel('Token').fill('password');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.getByRole('alert')).toContainText('not a GitHub token');
  // A classic token reaches everything its owner can, so the editor may not use one.
  await page.getByLabel('Token').fill('ghp_classic');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.getByRole('alert')).toContainText('github_pat_');
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  await page.getByLabel('Token').fill('github_pat_abc');
  await page.getByRole('button', { name: 'Save token' }).click();
  await expect(page.locator('[data-expiry]')).toContainText('in 90 days');
  await expect(page.getByText('you are the editor')).toBeVisible();
  await expect(page.getByText('terra-chartarum-proposals: found.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove token' }).click();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test('every screen fits 360 px, passes axe and breaks no content policy', async ({ page }) => {
  test.slow();
  const refused: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') refused.push(message.text());
  });
  await page.setViewportSize({ width: 360, height: 740 });
  await github(page);
  const map = readdirSync(resolve(ROOT, 'data/maps'))[0].replace('.yaml', '');
  const written = new Set(all('essay').map(({ id }) => id));
  const planned = built.manifests.find(({ id }) => !written.has(id))!.id;
  const cartographer = readdirSync(resolve(ROOT, 'admin/dist/cartographers'), {
    withFileTypes: true,
  }).find((entry) => entry.isDirectory())!.name;
  const tabs = ['content', 'references', 'relationships', 'publication', 'history', 'proposals'];
  for (const path of [
    '/',
    '/settings/',
    '/essays/',
    ...tabs.map((tab) => `/essays/dacia/#${tab}`),
    `/maps/${map}/`,
    '/rooms/map/',
    '/programmes/',
    '/programmes/transylvania/',
    `/essays/${planned}/#publication`,
    '/calendar/',
    '/integrity/',
    '/graph/',
    '/site/',
    '/layers/',
    `/cartographers/${cartographer}/`,
    '/bibliography/',
  ]) {
    await page.goto('about:blank');
    await page.goto(path);
    await expect(page.getByText(/^(Loading|Asking GitHub)…$/)).toHaveCount(0);
    for (const summary of await page.locator('summary').all()) {
      if (await summary.isVisible()) await summary.click();
    }
    const { scrollWidth, clientWidth } = await page.evaluate(() => document.documentElement);
    expect([path, scrollWidth]).toEqual([path, clientWidth]);
    const small = await page
      .locator('main :is(button, select, summary, .tick, input:not([type="checkbox"]))')
      .evaluateAll((controls) =>
        controls
          .filter((control) => control.checkVisibility())
          .filter((control) => control.getBoundingClientRect().height < 43.5)
          .map((control) => control.outerHTML.slice(0, 80)),
      );
    expect([path, small]).toEqual([path, []]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect([path, violations.map(({ id, nodes }) => [id, nodes[0].html])]).toEqual([path, []]);
  }
  expect(refused).toEqual([]);
});
