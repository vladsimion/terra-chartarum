import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// Two held drafts: Ada Kaleh (KAN-517) and The Taste of a Place (KAN-537). Their
// routes 404 in an ordinary build, so they are checked here, in the build made with
// SHOW_UNRELEASED=1. This proves the pages work, not that they should ship.
const ADA = '/essays/ada-kaleh/';
const TASTE = '/essays/the-taste-of-a-place/';

for (const route of [ADA, TASTE]) {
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
