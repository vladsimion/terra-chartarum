import { test, expect } from '@playwright/test';

// Axis labels on the radar charts sit outside the shape and grow away from it,
// so a long one used to run off the side of a phone screen ("RCOLAZIONE").
// Widths depend on the rendered font, which only a browser can measure.

const ESSAYS = ['/essays/venice-sicily/', '/essays/dacia/'];
const WIDTHS = [320, 390, 768, 1280];

for (const path of ESSAYS) {
  for (const width of WIDTHS) {
    test(`${path} keeps every radar label on screen at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);

      const labels = await page.locator('figure.radar .axis-label').evaluateAll((nodes) =>
        nodes.map((node) => {
          const { left, right } = node.getBoundingClientRect();
          return { text: node.textContent?.trim(), cut: left < 0 || right > window.innerWidth };
        }),
      );

      expect(labels.length).toBeGreaterThan(0);
      expect(labels.filter((label) => label.cut)).toEqual([]);
    });
  }
}
