import { test, expect, type Page } from '@playwright/test';

import { partitionEssays } from '../scripts/lib/essay-release.mjs';

/**
 * Whether an essay is in the build this suite is running against, decided by
 * the same `releaseAt` frontmatter and the same comparison the site's gate
 * uses. Imported rather than reimplemented: `essay-release.mjs` asks that the
 * copies of this rule be kept in step, and the cheapest way to keep two copies
 * in step is to have one.
 */
function isReleased(slug: string): boolean {
  return partitionEssays().released.some((essay) => essay.slug === slug);
}

/**
 * On phones the primary list sits behind a Menu button. Open it when the button
 * is showing; at desktop widths the button is hidden and the list is always out.
 */
async function openPrimaryNav(page: Page) {
  const toggle = page.getByRole('banner').getByRole('button', { name: 'Menu' });
  if ((await toggle.isVisible()) && (await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click();
  }
}

// Core user flows (KAN-54 / ATLAS-603). These run on every engine in the
// Playwright config - Chromium, Firefox, WebKit - and on two mobile viewports
// (Pixel 5, iPhone 13), so they double as the cross-browser / responsive QA
// gate. They are deliberately click- and value-driven (no keyboard-focus
// assertions, which are engine-specific and covered chromium-only in
// smoke.spec.ts) and make no assumptions about the exact essay count.

test.describe('flow: primary navigation', () => {
  test('header nav reaches Essays, Rooms and Atlas from the home page', async ({ page }) => {
    await page.goto('/');

    // The primary nav is present and usable at every viewport. On phones its
    // list folds behind a Menu button, which is opened before each click.
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav).toBeAttached();

    await openPrimaryNav(page);
    await nav.getByRole('link', { name: 'Essays' }).click();
    await page.waitForURL(/\/essays\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Visual essays' })).toBeVisible();

    await openPrimaryNav(page);
    await nav.getByRole('link', { name: 'Rooms' }).click();
    await page.waitForURL(/\/rooms\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'The Seven Rooms' })).toBeVisible();
    await expect(
      // includeHidden: on phones the list is folded behind the Menu button.
      nav.getByRole('link', { name: 'Rooms', includeHidden: true }),
    ).toHaveAttribute('aria-current', 'page');

    await page.goto('/rooms/city/');
    await expect(
      // includeHidden: on phones the list is folded behind the Menu button.
      nav.getByRole('link', { name: 'Rooms', includeHidden: true }),
    ).toHaveAttribute('aria-current', 'page');

    await openPrimaryNav(page);
    await nav.getByRole('link', { name: 'Atlas' }).click();
    await page.waitForURL(/\/atlas\/?$/);
    await expect(page.locator('h1').first()).toBeVisible();

    // The brand mark returns to the home page.
    await page.getByRole('link', { name: 'Terra Chartarum - home' }).click();
    await page.waitForURL(/\/$/);
    await expect(page.locator('h1').first()).toBeVisible();
  });

  test('every primary link is on screen without a horizontal scroll (KAN-65)', async ({ page }) => {
    await page.goto('/');
    await openPrimaryNav(page);

    const nav = page.getByRole('navigation', { name: 'Primary' });
    const links = nav.getByRole('link');
    await expect(links).toHaveCount(7);

    // The nav used to sit in an overflow-x box with the scrollbar hidden, so the
    // last items were off screen with no affordance. It now
    // shrinks and wraps instead: nothing scrolls, everything is clickable.
    const overflow = await nav.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    const pageOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(pageOverflow).toBeLessThanOrEqual(1);

    const viewport = page.viewportSize();
    for (const link of await links.all()) {
      await expect(link).toBeVisible();
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual((viewport?.width ?? 0) + 1);
    }

    await expect(nav.getByRole('link', { name: 'Bibliography' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Colophon' })).toHaveCount(0);
    await expect(
      page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'Colophon' }),
    ).toBeVisible();
  });
});

test.describe('flow: gallery → essay', () => {
  test('opening an essay card lands on that essay', async ({ page }) => {
    await page.goto('/essays/');

    const firstCard = page.locator('#grid .card').first();
    await expect(firstCard).toBeVisible();

    // Click the title (a small target inside the card's anchor) rather than the
    // full-height card-link: on narrow viewports the link's centre falls behind
    // the sticky header, which would intercept the pointer.
    await firstCard.locator('.card-title').click();
    await page.waitForURL(/\/essays\/.+/);
    // The chosen essay renders its own <h1> (native) or the legacy essay iframe.
    const heading = page.locator('h1').first();
    const frame = page.locator('iframe.essay-frame');
    await expect(heading.or(frame).first()).toBeVisible();
  });
});

test.describe('flow: essay sticky chrome', () => {
  // Every essay page pins the site header and, below it, the essay bar. Both are
  // sticky, and the bar used to sit at top:0 too, so the header (z-index 50)
  // painted straight over it and its back link, crumb, badge and pager were
  // unreachable on every scrolled essay page.
  test('the essay bar stays visible and clickable below the header', async ({ page }) => {
    await page.goto('/essays/venice-sicily/');
    // Scroll far enough that both bars are pinned. Not page.mouse.wheel: mobile
    // WebKit has no wheel. Instant, because global.css scrolls smoothly.
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: 'instant' }));

    const boxes = async () =>
      page.evaluate(() => {
        const header = document.querySelector('.site-header')!.getBoundingClientRect();
        const bar = document.querySelector('.essay-bar')!.getBoundingClientRect();
        const mid = document.elementFromPoint(bar.left + 60, (bar.top + bar.bottom) / 2);
        return {
          headerBottom: header.bottom,
          barTop: bar.top,
          barHitsBar: !!mid?.closest('.essay-bar'),
        };
      });

    await expect(async () => {
      const { headerBottom, barTop, barHitsBar } = await boxes();
      // Sub-pixel layout rounding, hence the 1px tolerance.
      expect(barTop).toBeGreaterThanOrEqual(headerBottom - 1);
      // Nothing is painted over the bar, so its own controls take the click.
      expect(barHitsBar).toBe(true);
    }).toPass();

    await expect(page.locator('.essay-bar .back')).toBeVisible();
  });
});

test.describe('flow: first-visit guidance', () => {
  test('offers story, subject, and map-or-place entry paths', async ({ page }) => {
    await page.goto('/');

    const start = page.getByRole('region', { name: 'Choose how you want to enter' });
    await expect(start.getByRole('link', { name: /I want a story/ })).toHaveAttribute(
      'href',
      '/essays/',
    );
    await expect(start.getByRole('link', { name: /I want a subject/ })).toHaveAttribute(
      'href',
      '/rooms/',
    );
    await expect(start.getByRole('link', { name: /I want a map or place/ })).toHaveAttribute(
      'href',
      '/atlas/',
    );
  });
});

test.describe('flow: citations', () => {
  test('exports essay and versioned dataset citations', async ({ page }) => {
    await page.goto('/essays/cities-remember/');
    const essayCitation = page.getByRole('region', { name: 'Cite this essay' });
    await essayCitation.getByRole('tab', { name: 'RIS' }).click();
    await expect(essayCitation.locator('[data-cite-out]')).toContainText('TY  - ELEC');

    await page.goto('/atlas/');
    const datasets = page.getByRole('region', { name: 'Cite the Atlas data' });
    const firstDataset = datasets.locator('details').first();
    await firstDataset.locator('summary').click();
    await firstDataset.getByRole('tab', { name: 'RIS' }).click();
    await expect(firstDataset.locator('[data-cite-out]')).toContainText('TY  - DATA');
    await expect(firstDataset.locator('[data-cite-out]')).toContainText('ET  - ');
  });
});

test.describe('flow: room-grouped gallery', () => {
  test('groups essay cards under their canonical room headings', async ({ page }) => {
    await page.goto('/essays/');

    const groups = page.locator('[data-room-group]');
    expect(await groups.count()).toBeGreaterThan(0);

    const firstGroup = groups.first();
    await expect(firstGroup.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(firstGroup.locator('.card').first()).toBeVisible();
    await expect(firstGroup.locator('.room-count')).toHaveText(/\d+ essays?/);
  });
});

test.describe('flow: gallery faceted filtering', () => {
  test('an era facet narrows the grid and Reset restores it', async ({ page }) => {
    await page.goto('/essays/');

    const count = page.locator('#count');
    // Filtering runs on load; the live count reads "N of M essays".
    await expect(count).toHaveText(/\d+ of \d+ essays/);
    const initial = (await count.textContent()) ?? '';
    const total = Number(initial.match(/of (\d+) essays/)?.[1] ?? '0');
    expect(total).toBeGreaterThan(0);

    // Pick the first real era option (index 0 is the "All eras" placeholder).
    const era = page.locator('#era');
    const firstEra = await era.locator('option').nth(1).getAttribute('value');
    expect(firstEra, 'gallery should expose at least one era facet').toBeTruthy();
    await era.selectOption(firstEra!);

    // The count reflects the narrowed set (shown ≤ total) and stays well-formed.
    await expect(count).toHaveText(/\d+ of \d+ essays/);
    const shown = Number(((await count.textContent()) ?? '').match(/^(\d+) of/)?.[1] ?? '-1');
    expect(shown).toBeGreaterThanOrEqual(0);
    expect(shown).toBeLessThanOrEqual(total);

    // Reset clears the facet and restores the full set.
    await page.locator('#reset').click();
    await expect(era).toHaveValue('');
    await expect(count).toHaveText(new RegExp(`^${total} of ${total} essays`));
  });
});

test.describe('flow: gallery search', () => {
  test('typing a card title filters the grid to a match', async ({ page }) => {
    await page.goto('/essays/');

    const firstCard = page.locator('#grid .card').first();
    const title = (await firstCard.getAttribute('data-title')) ?? '';
    expect(title.length).toBeGreaterThan(0);
    // A distinctive leading token from the first card's title.
    const token = title.split(/\s+/)[0];

    const search = page.getByRole('searchbox', { name: 'Search essays by title' });
    await search.fill(token);

    // At least the source card stays visible, and the count never exceeds total.
    await expect(page.locator('#count')).toHaveText(/\d+ of \d+ essays/);
    await expect(firstCard).toBeVisible();
  });
});

test.describe('flow: site search', () => {
  // KAN-64: search is mounted in the header, so it has to survive Astro's
  // view-transition swaps. It used to die on the first client-side navigation -
  // the header was replaced by unbound markup and the hoisted script never
  // re-ran - which made the button dead on every page but the entry one.
  test('the header search opens and returns hits after navigating away from home', async ({
    page,
  }) => {
    await page.goto('/');

    const header = page.getByRole('banner');
    await openPrimaryNav(page);
    await header
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Rooms' })
      .click();
    await page.waitForURL(/\/rooms\/?$/);

    await header.getByRole('button', { name: 'Search' }).click();
    const dialog = page.getByRole('dialog', { name: 'Site search' });
    await expect(dialog).toBeVisible();

    const results = dialog.locator('[data-ss-results] li');
    await expect(results.first()).toBeVisible();
    await expect(dialog.locator('[data-ss-status]')).toHaveText(/\d+ results?/);

    // Typing narrows the same index rather than starting from an empty state.
    await dialog.getByRole('searchbox', { name: 'Search' }).fill('venice');
    await expect(dialog.locator('[data-ss-status]')).toHaveText(/\d+ results?/);
    await expect(results.first()).toBeVisible();
  });
});

test.describe('flow: atlas context and timeline sync', () => {
  test('essay and time selections stay aligned across map controls and timeline', async ({
    page,
  }) => {
    await page.goto('/atlas/');

    const essay = page.getByRole('combobox', { name: 'Filter by essay' });
    const first = essay.locator('option').nth(1);
    const slug = (await first.getAttribute('value')) ?? '';
    const title = (await first.textContent()) ?? '';
    expect(slug).toBeTruthy();
    await essay.selectOption(slug);

    await expect(page.locator('.am-context-title')).toHaveText(title);
    await expect(page).toHaveURL(new RegExp(`[?&]essay=${slug}(?:&|$)`));
    await expect(page.locator(`[data-atlas-track][data-essay="${slug}"]`)).toHaveClass(
      /is-selected/,
    );

    const year = page.getByRole('slider', { name: 'Reveal through' });
    const minimum = (await year.getAttribute('min')) ?? '-6000';
    await year.fill(minimum);
    await expect(page).toHaveURL(new RegExp(`[?&]year=${minimum}(?:&|$)`));
    await expect(page.locator('[data-atlas-track][data-revealed="false"]').first()).toBeAttached();
  });

  test('copies a durable view URL and restores its controls', async ({ page }) => {
    await page.goto('/atlas/');

    const essay = page.getByRole('combobox', { name: 'Filter by essay' });
    const slug = (await essay.locator('option').nth(1).getAttribute('value'))!;
    await essay.selectOption(slug);
    await page.getByRole('searchbox', { name: 'Search the corpus' }).fill('map');
    await page.getByRole('slider', { name: 'Reveal through' }).fill('1450');
    await page.getByRole('checkbox', { name: 'Ancient & medieval place-names' }).check();
    await page.getByRole('button', { name: 'Copy this view' }).click();

    // Playwright can hear of an in-page address change after the click returns,
    // so wait for the address rather than read it once.
    await expect
      .poll(() => Object.fromEntries(new URL(page.url()).searchParams))
      .toMatchObject({ essay: slug, q: 'map', year: '1450', toponyms: '1' });
    await expect(page.locator('.am-share-status')).not.toBeEmpty();

    await page.reload();
    await expect(page.getByRole('combobox', { name: 'Filter by essay' })).toHaveValue(slug);
    await expect(page.getByRole('searchbox', { name: 'Search the corpus' })).toHaveValue('map');
    await expect(page.getByRole('slider', { name: 'Reveal through' })).toHaveValue('1450');
    await expect(
      page.getByRole('checkbox', { name: 'Ancient & medieval place-names' }),
    ).toBeChecked();
  });
});

test.describe('flow: VMN standalone network', () => {
  test('commodity and waypoint interactions highlight authored routes', async ({ page }) => {
    await page.goto('/embeds/vmn-network/');

    await expect(page.locator('[data-edge]')).toHaveCount(38);
    await page.locator('[data-commodity="spices"]').click();
    await expect(page.locator('.vn-status')).toHaveText('3 routes carry spices.');
    await expect(page.locator('[data-edge].is-active').first()).toBeVisible();
    expect(await page.locator('[data-edge].is-dim').count()).toBeGreaterThan(0);

    await page.locator('[data-node="venice"]').focus();
    await expect(page.locator('.vn-status')).toContainText('Venice');
    await expect(page.locator('[data-edge].is-active').first()).toBeVisible();
  });
});

// Staged release gate (KAN-263). invisible-maps-trade is scheduled rather than
// unscheduled: it carries releaseAt '2026-10-01', so /essays/invisible-maps-trade/
// is not built before that date and these assertions would hit a 404.
//
// The skip is derived from the same frontmatter the build reads rather than
// hand-toggled, so on the first build after the release date this suite arms
// itself - no commit, nothing to remember. That is the point of a calendar.
// `validate-indexing.mjs` owns the complementary half: that a held essay leaves
// no route, sitemap entry, embed payload or inbound link anywhere in dist/.
test.describe('flow: Invisible Maps of Trade publication', () => {
  test.skip(
    !isReleased('invisible-maps-trade'),
    'held by the staged release gate until its releaseAt date',
  );

  test('essay interactions and series index are connected', async ({ page }) => {
    // The button is some 10,000px below the slider on a phone. While the page
    // scrolls there smoothly, a press and its release can land on different
    // elements, and WebKit then gives the button no click.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/essays/invisible-maps-trade/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Invisible Maps of Trade' }),
    ).toBeVisible();

    const comparison = page.getByRole('slider', {
      name: 'Reveal slider between Carta Pisana · c. 1290 and Anonymous portolan · c. 1320–50',
    });
    await expect(comparison).toHaveAttribute('aria-valuenow', '50');
    await comparison.focus();
    await page.keyboard.press('ArrowRight');
    await expect(comparison).toHaveAttribute('aria-valuenow', '52');

    await expect(page.locator('[data-vmn-network]')).toBeVisible();
    await page.getByRole('button', { name: /spices/i }).click();
    await expect(page.locator('[data-vmn-network] .vn-status')).toHaveText(
      '3 routes carry spices.',
    );

    await page.getByRole('link', { name: 'Part of the Invisible Maps series' }).click();
    await page.waitForURL(/\/series\/invisible-maps\/?$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Invisible Maps' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Invisible Maps of Trade/i }).first(),
    ).toBeVisible();
  });
});

test.describe('flow: Maps That Age interactive build', () => {
  test('comparison and plate-state filters expose the documented evidence', async ({ page }) => {
    await page.goto('/essays/maps-that-age/');

    await expect(page.getByRole('heading', { level: 1, name: 'Maps That Age' })).toBeVisible();

    const comparison = page.getByRole('slider', {
      name: 'Reveal slider between First plate · 1579 impression and Replacement plate · 1587',
    });
    await comparison.focus();
    await page.keyboard.press('End');
    await expect(comparison).toHaveAttribute('aria-valuenow', '100');

    const explorer = page.locator('[data-plate-state-explorer]');
    await explorer.getByRole('button', { name: 'Plate 2', exact: true }).click();
    await expect(explorer.locator('.pse-status')).toHaveText(
      'Showing 2 documented moments for plate 2.',
    );
    await expect(explorer.locator('[data-state]:visible')).toHaveCount(2);
    await expect(
      explorer.getByRole('link', { name: 'Open catalogue record' }).first(),
    ).toBeVisible();

    await expect(page.locator('[data-cartometry-chart]')).toBeVisible();
    await expect(page.getByRole('link', { name: 'CSV' })).toHaveAttribute(
      'href',
      '/data/cartometry/maps-that-age.csv',
    );
    await expect(
      page.getByRole('navigation', { name: 'Reading path through The Archive' }),
    ).toBeVisible();
  });
});

test.describe('flow: Invisible Maps of Religion interactive build', () => {
  test('grammar filters and comparison remain operable across viewports', async ({ page }) => {
    await page.goto('/essays/invisible-maps-religion/');

    await expect(
      page.getByRole('heading', { level: 1, name: 'Invisible Maps of Religion' }),
    ).toBeVisible();

    const explorer = page.locator('[data-sacred-orientation]');
    await explorer.getByRole('button', { name: 'Pilgrimage route' }).click();
    await expect(explorer.locator('.soe-status')).toHaveText(
      'Showing 1 maps using the route grammar.',
    );
    await expect(explorer.locator('[data-map]:visible')).toHaveCount(1);
    await expect(explorer.getByRole('link', { name: 'Open catalogue record' })).toHaveAttribute(
      'href',
      '/collection/religion-matthew-paris/',
    );

    const comparison = page.getByRole('slider', {
      name: 'Reveal slider between Centred world · Hereford and Sequential route · Matthew Paris',
    });
    await comparison.focus();
    await page.keyboard.press('ArrowRight');
    await expect(comparison).toHaveAttribute('aria-valuenow', '52');

    await expect(
      page.getByRole('navigation', { name: 'Reading path through The Theatre' }),
    ).toBeVisible();
  });
});

test.describe('flow: Cities Remember publication', () => {
  test('fragment evidence and exploratory overlay remain explicit and operable', async ({
    page,
  }) => {
    await page.goto('/essays/cities-remember/');

    await expect(page.getByRole('heading', { level: 1, name: 'Cities Remember' })).toBeVisible();

    const ledger = page.locator('[data-fragment-ledger]');
    await ledger.getByRole('button', { name: 'Proposed location' }).click();
    await expect(ledger.locator('.fl-status')).toHaveText(
      'Showing 2 fragments classified as proposed location.',
    );
    await expect(ledger.locator('[data-fragment]:visible')).toHaveCount(2);

    const comparison = page.getByRole('slider', {
      name: 'Reveal slider between Nuremberg · 1493 civic portrait and Rome · Nolli sheet, 1748',
    });
    await comparison.focus();
    await page.keyboard.press('Home');
    await expect(comparison).toHaveAttribute('aria-valuenow', '0');

    const opacity = page.getByRole('slider', { name: 'Historical layer amount' });
    await opacity.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.cmo-status')).toHaveText('Historical layer at 60% opacity.');
    await expect(
      page.getByRole('link', { name: 'Download the Allmaps-compatible Web Annotation' }),
    ).toHaveAttribute('href', '/annotations/cities-remember-nolli.json');

    // The overlay shows a display-sized rung so the route stays inside its
    // transfer budget, but the four control points are stated in the canonical
    // plate's pixel space - so the reader has to be able to fetch that exact
    // file. Assert both halves: resampled by default, canonical on request.
    const historic = page.locator('.cmo-historic');
    await expect(historic).toHaveAttribute('src', /\/display\/nolli-sheet-01-\d+\.jpg$/);
    await page.getByRole('button', { name: /^Full plate/ }).click();
    await expect(page.getByRole('button', { name: 'Full plate · 1920 × 1185' })).toBeVisible();
    await expect(historic).toHaveAttribute('src', '/images/cities-remember/nolli-sheet-01.jpg');
    await expect(historic).not.toHaveAttribute('srcset', /./);
    // A surviving <source> would keep the picture serving an AVIF rung and the
    // reader would never actually receive the file they asked for.
    await expect(page.locator('.cmo-stage picture:has(.cmo-historic) source')).toHaveCount(0);

    await expect(
      page.getByRole('navigation', { name: 'Reading path through The City' }),
    ).toBeVisible();
    const roomPath = page.getByRole('navigation', { name: 'Reading path through The City' });
    await expect(roomPath.getByRole('link', { name: /The City/ })).toHaveAttribute(
      'href',
      '/rooms/city/',
    );
    // Position, not room size: the denominator moves with the staged release
    // schedule (KAN-263) as the rest of The City is published.
    await expect(roomPath).toContainText(/1 of \d+/);

    for (const [name, href] of [
      ['The City', '/rooms/city/'],
      ['The Archive', '/rooms/archive/'],
      ['The Theatre', '/rooms/theatre/'],
    ] as const) {
      await expect(page.getByRole('link', { name, exact: true }).first()).toHaveAttribute(
        'href',
        href,
      );
    }
  });
});

test.describe('flow: adaptive timeline reflow', () => {
  // Every published essay that renders an AdaptiveTimeline. The component
  // once centred each label on its node, so the last node's label hung half its
  // width past the right edge of the track and the page scrolled sideways -
  // 27px on dacia, 63px on maps-that-age - while the first node's label was
  // cut off on the left, where no scroll could reach it (KAN-432). Labels are
  // now anchored by where their node sits on the band. This runs on the mobile
  // viewports too, which is where it failed.
  const TIMELINE_ESSAYS = [
    'dacia',
    'invisible-maps-religion',
    'invisible-maps-trade',
    'maps-that-age',
    'projection-and-perspective',
    'the-shape-of-a-civilization',
    'venice-sicily',
  ];

  for (const slug of TIMELINE_ESSAYS) {
    test(`/essays/${slug}/ reflows without a horizontal scroll (WCAG 1.4.10)`, async ({ page }) => {
      await page.goto(`/essays/${slug}/`);

      const track = page.locator('.atl-track').first();
      await expect(track).toBeVisible();

      const pageOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(pageOverflow).toBeLessThanOrEqual(1);

      // Contained, not clipped: every label and tick label sits inside the
      // track it belongs to, and its text sits inside the label box.
      const escapees = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('.atl-track')) {
          const t = el.getBoundingClientRect();
          for (const label of el.querySelectorAll('.atl-label, .atl-tick-label')) {
            const l = label.getBoundingClientRect();
            // The narrow list layout hides the scale ticks; nothing to contain.
            if (l.width === 0 && l.height === 0) continue;
            const text = (label.textContent ?? '').trim();
            if (l.left < t.left - 1 || l.right > t.right + 1) out.push(`outside track: ${text}`);
            for (const kid of label.children) {
              const k = kid.getBoundingClientRect();
              if (k.left < l.left - 1 || k.right > l.right + 1) out.push(`clipped: ${text}`);
            }
          }
        }
        return out;
      });
      expect(escapees).toEqual([]);

      // Legible, not stacked: no two labels in a timeline cover each other.
      // Labels used to alternate one row above / one below the axis, so three
      // close events (1700 / 1716 / 1771 on dacia) printed over each other.
      const collisions = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('.atl-track')) {
          const labels = [...el.querySelectorAll('.atl-label')].map((l) => ({
            r: l.getBoundingClientRect(),
            t: (l.textContent ?? '').trim(),
          }));
          for (let i = 0; i < labels.length; i++) {
            for (let j = i + 1; j < labels.length; j++) {
              const a = labels[i]!.r;
              const b = labels[j]!.r;
              const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
              const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
              if (x > 1 && y > 1) out.push(`${labels[i]!.t} / ${labels[j]!.t}`);
            }
          }
        }
        return out;
      });
      expect(collisions).toEqual([]);

      // No stem runs through another event's label on its way to its own.
      const crossings = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('.atl-track')) {
          const nodes = [...el.querySelectorAll('.atl-node')];
          for (const a of nodes) {
            const s = a.querySelector('.atl-stem')!.getBoundingClientRect();
            if (s.height === 0) continue;
            for (const b of nodes) {
              if (a === b) continue;
              const l = b.querySelector('.atl-label')!.getBoundingClientRect();
              if (s.right > l.left && s.left < l.right && s.bottom > l.top && s.top < l.bottom)
                out.push(`${a.textContent?.trim()} / ${b.textContent?.trim()}`);
            }
          }
        }
        return out;
      });
      expect(crossings).toEqual([]);

      // Every event is a link, and an in-page one has somewhere to land.
      const dead = await page.evaluate(() =>
        [...document.querySelectorAll('.atl-node')]
          .filter((n) => {
            const href = n.getAttribute('href');
            return !href || (href[0] === '#' && !document.getElementById(href.slice(1)));
          })
          .map((n) => n.textContent?.trim()),
      );
      expect(dead).toEqual([]);
    });
  }
});

test.describe('flow: phone chrome', () => {
  test('on a phone the header is one row and the menu opens and closes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/essays/venice-sicily/');

    const header = page.locator('.site-header');
    const toggle = page.getByRole('banner').getByRole('button', { name: 'Menu' });
    const essays = page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Essays' });

    await expect(toggle).toBeVisible();
    await expect(essays).toBeHidden();
    const closedHeight = (await header.boundingBox())!.height;
    // One row: brand mark, Menu, Search. It was three rows (~116px) before.
    expect(closedHeight).toBeLessThan(80);
    // The essay bar sits on one row too.
    expect((await page.locator('.essay-bar').boundingBox())!.height).toBeLessThan(60);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(essays).toBeVisible();
    // The list opens over the page, so the pinned offsets do not jump.
    expect((await header.boundingBox())!.height).toBeCloseTo(closedHeight, 0);

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(essays).toBeHidden();
  });

  test('the Trench core has a way back up once it scrolls away', async ({ page }) => {
    test.skip(!isReleased('dacia'), 'dacia is not in this build');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/essays/dacia/');

    const graphic = page.locator('.scrolly-graphic').first();
    const back = page.getByRole('button', { name: 'Back to the core' });
    await expect(back).toBeHidden();

    // Scroll into the strata, well past the core. Instant: global.css is smooth.
    await page.locator('#stratum-ptolemy').evaluate((el) => {
      const top = el.getBoundingClientRect().top + window.scrollY - 200;
      window.scrollTo({ top, behavior: 'instant' });
    });
    await expect(back).toBeVisible();

    await back.click();
    await expect(async () => {
      const box = await graphic.boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeLessThan(844 / 2);
    }).toPass();
    await expect(back).toBeHidden();
  });

  test('the Lapidarium timeline has a way back up from the stelae', async ({ page }) => {
    test.skip(!isReleased('dacia'), 'dacia is not in this build');
    await page.goto('/essays/dacia/');

    const track = page.locator('#museum .atl-track').first();
    const back = page.getByRole('button', { name: 'Back to the timeline' });
    await expect(back).toBeHidden();

    // Follow a stone down to its stela, as a reader would.
    await page.locator('#museum a.atl-node[href="#stela-russia"] .atl-dot').click();
    await expect(back).toBeVisible();

    await back.click();
    await expect(async () => {
      const box = await track.boundingBox();
      const vh = page.viewportSize()!.height;
      expect(box!.y).toBeGreaterThanOrEqual(0);
      expect(box!.y).toBeLessThan(vh / 2);
    }).toPass();
    await expect(back).toBeHidden();

    // Outside the Lapidarium (the Trench, below) it does not show.
    await page.locator('#trench').evaluate((el) =>
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY,
        behavior: 'instant',
      }),
    );
    await expect(back).toBeHidden();
  });
});

test.describe('flow: timeline events that leave the timeline', () => {
  test('a followed event offers a way back, whichever way the jump went', async ({ page }) => {
    await page.goto('/essays/venice-sicily/');
    const back = page.getByRole('button', { name: 'Back to the timeline' });
    const sicily = page.locator('.atl').nth(1);
    await expect(back).toHaveCount(0);
    // A picture that holds no space pushes the target away once it loads.
    await expect(page.locator('article.native-essay img:not([width][height])')).toHaveCount(0);

    for (const [href, arrow] of [
      ['#map-spannocchi', '↓'],
      ['#note-negro', '↑'],
    ] as const) {
      await sicily.locator(`a.atl-node[href="${href}"] .atl-name`).click();
      await expect(page.locator(href)).toBeInViewport();
      await expect(back).toHaveCount(1);
      await expect(back).toContainText(arrow);
      await back.click();
      await expect(sicily.locator('.atl-track')).toBeInViewport();
      await expect(back).toHaveCount(0);
    }
  });
});

test.describe('flow: high-resolution scan', () => {
  const SERVICE = 'https://tile.loc.gov/image-services/iiif/test';
  const PIXEL = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  const open = async (page: Page, up: boolean) => {
    // Stubbed, so the suite does not depend on the library's or Commons' servers.
    await page.route('https://commons.wikimedia.org/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: PIXEL }),
    );
    await page.route('https://tile.loc.gov/**', (route) => {
      if (!up) return route.fulfill({ status: 403, body: 'refused' });
      if (!route.request().url().endsWith('/info.json')) {
        return route.fulfill({ contentType: 'image/png', body: PIXEL });
      }
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        json: {
          '@context': 'http://iiif.io/api/image/2/context.json',
          '@id': SERVICE,
          protocol: 'http://iiif.io/api/image',
          width: 1024,
          height: 768,
          tiles: [{ width: 512, scaleFactors: [1, 2] }],
          profile: ['http://iiif.io/api/image/2/level2.json'],
        },
      });
    });
    await page.goto('/collection/trade-loc-portolan/');
    await page.getByRole('button', { name: 'Explore in high resolution' }).click();
  };

  test('opens in place of the static image, with zoom buttons', async ({ page }) => {
    await open(page, true);
    await expect(page.locator('[data-dzv-viewer]')).toBeVisible();
    await expect(page.locator('.dzv-img')).toBeHidden();
    await expect(page.locator('[data-dzv-open]')).toBeHidden();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await expect(page.locator('[data-dzv-viewer]')).toBeVisible();
  });

  test('puts the static image back when the scan does not load', async ({ page }) => {
    await open(page, false);
    await expect(
      page.getByRole('button', { name: 'High-resolution viewer unavailable' }),
    ).toBeVisible();
    await expect(page.locator('.dzv-img')).toBeVisible();
    await expect(page.locator('[data-dzv-viewer]')).toBeHidden();
  });
});
