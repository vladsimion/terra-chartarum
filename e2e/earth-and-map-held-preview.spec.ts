import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Held drafts: Ada Kaleh (KAN-517), The Taste of a Place (KAN-537), Hiatvs (KAN-350),
// Târgoviște (KAN-601), Fuerteventura (KAN-591), longitude zero (KAN-592). Their routes 404 in an ordinary build, so they are checked here, in the build made with
// SHOW_UNRELEASED=1. This proves the pages work, not that they should ship.
const ADA = '/essays/ada-kaleh/';
const TASTE = '/essays/the-taste-of-a-place/';
const HIATUS = '/essays/hiatus/';
const TARGOVISTE = '/essays/targoviste-seat-press-and-frontier/';
const FUERTEVENTURA = '/essays/fuerteventura-from-sea-to-land/';
const LONGITUDE = '/essays/counting-from-the-edge-of-the-world/';

for (const route of [ADA, TASTE, HIATUS, TARGOVISTE, FUERTEVENTURA, LONGITUDE]) {
  test(`${route} has no serious accessibility violation and does not scroll sideways`, async ({
    page,
  }) => {
    await page.goto(route);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => v.id),
    ).toEqual([]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  });

  test(`${route} loads every image in its figures`, async ({ page }) => {
    await page.goto(route);
    for (const image of await page.locator('main figure img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth))
        .toBeGreaterThan(0);
    }
  });
}

test('the contour figure says in words what each level covers', async ({ page }) => {
  await page.goto(ADA);
  const figure = page.locator('[data-raise]');
  const slider = figure.getByRole('slider');
  const readout = figure.locator('[data-raise-readout]');
  await slider.scrollIntoViewIfNeeded();
  await slider.press('Home');
  await expect(readout).toContainText('Every printed height stands above it');
  await expect(figure.locator('[data-under]')).toHaveCount(0);
  await slider.press('End');
  await expect(readout).toContainText('Every printed height is at or below it');
  await expect(figure.locator('[data-under]')).toHaveCount(7);
});

test('every Ada Kaleh comparison moves with the keyboard and announces its value', async ({
  page,
}) => {
  await page.goto(ADA);
  const handles = page.locator('[data-compare] [role="slider"]');
  expect(await handles.count()).toBeGreaterThan(0);
  for (const handle of await handles.all()) {
    await expect(handle).toHaveAttribute('aria-label', /Reveal slider between .+ and .+/);
    await handle.focus();
    await page.keyboard.press('End');
    await expect(handle).toHaveAttribute('aria-valuenow', '100');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowRight');
    await expect(handle).toHaveAttribute('aria-valuenow', '2');
  }
});

test('Ada Kaleh describes every map image and does not shift while loading', async ({ page }) => {
  await page.addInitScript(() => {
    const store = window as unknown as { shift: number };
    store.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[])
        if (!entry.hadRecentInput) store.shift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(ADA);
  const images = page.locator('main figure img');
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    expect((await image.getAttribute('alt'))?.length ?? 0).toBeGreaterThan(20);
  }
  expect(await page.evaluate(() => (window as unknown as { shift: number }).shift)).toBeLessThan(
    0.1,
  );
});

test('the figure starts at the level of the step that is marked', async ({ page }) => {
  await page.goto(ADA);
  await expect(page.locator('[data-level="48"][data-active]')).toHaveCount(1);
  await expect(page.locator('[data-raise-readout]')).toContainText('48.00 m');
});

test('scrolling to the step on buildings raises the level to 70.50', async ({ page, isMobile }) => {
  await page.goto(ADA);
  await page
    .locator('[data-level="70.5"]')
    .evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await expect(page.locator('[data-raise-readout]')).toContainText('70.50 m');
  if (!isMobile) await expect(page.locator('[data-raise]')).toBeInViewport();
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('the contour figure still states the convention level', async ({ page }) => {
    await page.goto(ADA);
    await expect(page.locator('[data-raise-readout]')).toContainText(
      'This is the upper limit of flooded land',
    );
    await expect(page.locator('[data-raise-control]')).toBeHidden();
  });
});

test('the Hiatus filters work from the keyboard and never call a gap silence', async ({ page }) => {
  await page.goto(HIATUS);
  const figure = page.locator('[data-hiatus]');
  const status = figure.getByRole('status');
  await expect(status).toContainText('5 source groups shown. None of them can be called silent');

  const charters = figure.getByRole('checkbox', { name: 'Charters' });
  await charters.focus();
  await page.keyboard.press('Space');
  await expect(status).toContainText('4 source groups shown');
  await expect(figure.locator('#hs-charters')).toBeHidden();
  await page.keyboard.press('Space');

  // Four chronicles, one group: splitting the rows must not add to the count.
  const chronicles = figure.getByRole('checkbox', { name: 'Chronicles' });
  await expect(chronicles).toHaveCount(1);
  await chronicles.uncheck();
  await expect(status).toContainText('4 source groups shown');
  await expect(figure.locator('details[data-family="chronicle"]:visible')).toHaveCount(0);
  await chronicles.check();

  await figure.getByLabel('Kind of gap').selectOption('not_asked');
  await expect(status).toContainText('1 source group shown');
  await expect(figure.locator('#hs-fiscal')).toBeVisible();
  await figure.getByLabel('Kind of gap').selectOption('not_named');
  await expect(status).toContainText('No source group is silent');
  await expect(figure.locator('.bar.mark-solid')).toHaveCount(0);
});

test('a Hiatus evidence panel opens from the keyboard and says it is unreviewed', async ({
  page,
}) => {
  await page.goto(HIATUS);
  const panel = page.locator('#hs-notarial');
  await panel.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(panel).toContainText('Nobody has checked this entry against the source');
  await expect(panel.getByRole('link')).toHaveAttribute('href', /^https:/);
});

test.describe('the Hiatus timeline without script', () => {
  test.use({ javaScriptEnabled: false });

  test('shows every bar and panel and no dead controls', async ({ page }) => {
    await page.goto(HIATUS);
    await expect(page.locator('[data-hiatus-filters]')).toBeHidden();
    await expect(page.locator('[data-hiatus] details')).toHaveCount(8);
    await expect(page.locator('[data-hiatus] .chart .bar')).toHaveCount(8);
  });
});
