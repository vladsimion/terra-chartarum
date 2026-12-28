import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// The Carta Rubra figure (KAN-355) is not cleared for publication. Its page exists only in
// a build made with SHOW_UNRELEASED=1; indexing:validate proves it is absent from the other.
const ROUTE = '/previews/carta-rubra/';

test('the figure is accessible, fits the screen and says it is unchecked', async ({ page }) => {
  await page.goto(ROUTE);
  const figure = page.locator('[data-carta-rubra]');
  await expect(figure).toContainText('Candidate data.');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  for (const summary of await figure.locator('summary').all()) await summary.click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')).map((v) => v.id),
  ).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test('the Teleki map loads, and its caption gives the date and the library', async ({ page }) => {
  await page.goto(ROUTE);
  const plate = page.locator('figure.plate');
  await plate.scrollIntoViewIfNeeded();
  await expect
    .poll(() => plate.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(plate.locator('figcaption')).toContainText('1922');
  await expect(plate.locator('figcaption')).toContainText('Boston Public Library');
});

test('no number is cut off by its block', async ({ page }) => {
  await page.goto(ROUTE);
  const cut = await page
    .locator('[data-carta-rubra] .bar .ink')
    .evaluateAll((blocks) => blocks.filter((b) => b.scrollWidth > b.clientWidth).length);
  expect(cut).toBe(0);
});

test.describe('without script', () => {
  test.use({ javaScriptEnabled: false });

  test('all five bars and both tables are there', async ({ page }) => {
    await page.goto(ROUTE);
    const figure = page.locator('[data-carta-rubra]');
    await expect(figure.getByRole('img')).toHaveCount(5);
    await expect(
      figure.getByRole('img', { name: /One colour per county: Romanian 67\.6%/ }),
    ).toBeVisible();
    await figure.getByText('The 22 counties behind the bars').click();
    await expect(figure.locator('table').last().locator('tbody tr')).toHaveCount(22);
  });
});
