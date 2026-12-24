import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { partitionEssays } from './lib/essay-release.mjs';
import { partitionMaps } from './lib/map-records.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = resolve(ROOT, 'dist');
const ORIGIN = 'https://terra-chartarum.org';
const errors = [];

function check(condition, message) {
  if (!condition) errors.push(message);
}

/** Every .html file under dist/, recursively. */
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = resolve(dir, entry);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return path.endsWith('.html') ? [path] : [];
  });
}

check(existsSync(DIST), 'dist/ is missing; run the production build first');

if (existsSync(DIST)) {
  // Only released essays are expected in the index; held ones are asserted
  // absent further down. Both halves matter - the first proves the site is
  // complete, the second proves the embargo held.
  const { released, held } = partitionEssays();
  const essaySlugs = released.map((essay) => essay.slug).sort();
  const heldSlugs = held.map((essay) => essay.slug).sort();
  const searchIndexPath = resolve(DIST, 'search-index.json');
  check(existsSync(searchIndexPath), 'search-index.json was not generated');

  if (existsSync(searchIndexPath)) {
    const searchDocs = JSON.parse(readFileSync(searchIndexPath, 'utf8'));
    const indexedEssays = searchDocs
      .filter((document) => document.type === 'essay')
      .map((document) => document.id)
      .sort();
    check(
      JSON.stringify(indexedEssays) === JSON.stringify(essaySlugs),
      'search index essay ids differ from the published content collection',
    );

    // Each released essay's route and rooms, as its front matter gives them now:
    // both can be changed from the editorial console (KAN-578).
    for (const essay of released) {
      const found = searchDocs.find(
        (document) => document.type === 'essay' && document.id === essay.slug,
      );
      check(found?.url === `/essays/${essay.slug}/`, `'${essay.slug}' has no indexed route`);
      check(
        JSON.stringify(found?.rooms) === JSON.stringify([essay.room, ...essay.secondaryRooms]),
        `'${essay.slug}' search facets do not list its rooms`,
      );
    }
  }

  const sitemap = readdirSync(DIST)
    .filter((file) => /^sitemap.*\.xml$/.test(file))
    .map((file) => readFileSync(resolve(DIST, file), 'utf8'))
    .join('\n');
  for (const slug of essaySlugs) {
    check(
      sitemap.includes(`${ORIGIN}/essays/${slug}/`),
      `sitemap is missing the essay route '${slug}'`,
    );
  }

  // Staged release (KAN-263): a held essay must leave no trace in the build -
  // no route, no sitemap entry, no legacy embed payload, and no live essay
  // linking into its 404. Use EssayLink.astro for prose cross-references.
  check(
    process.env.SHOW_UNRELEASED === '1' || !existsSync(resolve(DIST, 'previews')),
    'a held figure was built into dist/previews/ (src/pages/previews/[figure].astro)',
  );
  const builtHtml = htmlFiles(DIST).map((path) => ({ path, html: readFileSync(path, 'utf8') }));
  for (const slug of heldSlugs) {
    check(
      !existsSync(resolve(DIST, `essays/${slug}/index.html`)),
      `held essay '${slug}' was built into dist/essays/`,
    );
    check(
      !sitemap.includes(`${ORIGIN}/essays/${slug}/`),
      `held essay '${slug}' appears in the sitemap`,
    );
    check(
      !existsSync(resolve(DIST, `embed/${slug}`)),
      `held essay '${slug}' still ships its legacy embed payload at /embed/${slug}/`,
    );
    const linked = builtHtml
      .filter(({ html }) => html.includes(`/essays/${slug}/`))
      .map(({ path }) => path.slice(DIST.length + 1));
    check(
      linked.length === 0,
      `held essay '${slug}' is linked from ${linked.slice(0, 3).join(', ')}`,
    );
  }

  /*
   * And it must not be offered under its own title. The checks above follow the
   * route: they catch an `/essays/<slug>/` href and a built page. They do not
   * catch a page that prints the title without linking to the essay, which is
   * how the Crusades collection came to ship in the Atlas under a held essay's
   * name (#203) - the catalogue named it, so nothing here saw a route to find.
   *
   * Scoped to links and buttons, because that is the difference that matters: a
   * link or a control is an offer, and offering a reader a held essay is the
   * defect. Prose and headings are statements, and a page is allowed to state
   * that an essay is planned - `programmes/corpus-chartarum-daciae/` names a
   * planned trench after one, which is the author's published roadmap rather
   * than a leak. Widening this to all rendered text would make that call here,
   * silently, which is not this script's to make.
   */
  const CONTROL = /<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g;
  const controlText = (html) =>
    [...html.matchAll(CONTROL)].map(([, , body]) => body.replace(/<[^>]*>/g, ' '));
  const controls = builtHtml.map(({ path, html }) => ({
    relative: path.slice(DIST.length + 1),
    texts: controlText(html),
  }));
  for (const essay of held) {
    const offering = controls
      .filter(({ texts }) => texts.some((text) => text.includes(essay.title)))
      .map(({ relative }) => relative);
    check(
      offering.length === 0,
      `held essay '${essay.slug}' is offered as '${essay.title}' by a link or button in ` +
        `${offering.slice(0, 3).join(', ')}${offering.length > 3 ? ` (+${offering.length - 3} more)` : ''}`,
    );
  }

  // Withdrawal (KAN-576): a withdrawn essay or map keeps one page at its
  // address - marked noindex, giving the date and reason - and leaves every
  // listing: search, the sitemap and the collection.
  const { withdrawn: withdrawnEssays } = partitionEssays();
  const maps = partitionMaps();
  const searchDocs = existsSync(searchIndexPath)
    ? JSON.parse(readFileSync(searchIndexPath, 'utf8'))
    : [];
  const withdrawnPages = [
    ...withdrawnEssays.map((essay) => ({
      label: `withdrawn essay '${essay.slug}'`,
      route: `essays/${essay.slug}/`,
      type: 'essay',
      id: essay.slug,
      on: essay.withdrawn.on,
    })),
    ...maps.withdrawn.map((map) => ({
      label: `withdrawn map '${map.id}'`,
      route: `collection/${map.id}/`,
      type: 'map',
      id: map.id,
      on: map.withdrawn.on,
    })),
  ];
  for (const page of withdrawnPages) {
    const file = resolve(DIST, page.route, 'index.html');
    check(existsSync(file), `${page.label} has no withdrawn page at /${page.route}`);
    if (existsSync(file)) {
      const html = readFileSync(file, 'utf8');
      check(/<meta name="robots" content="noindex/.test(html), `${page.label} is not noindex`);
      check(
        html.includes('data-withdrawn='),
        `${page.label} serves the record, not its withdrawn page`,
      );
      check(html.includes(`datetime="${page.on}"`), `${page.label} does not state its date`);
    }
    check(!sitemap.includes(`${ORIGIN}/${page.route}`), `${page.label} appears in the sitemap`);
    check(
      !searchDocs.some((doc) => doc.type === page.type && doc.id === page.id),
      `${page.label} is in the search index`,
    );
  }
  check(
    !existsSync(resolve(DIST, 'embed')) ||
      withdrawnEssays.every((essay) => !existsSync(resolve(DIST, `embed/${essay.slug}`))),
    'a withdrawn essay still ships its legacy embed payload',
  );

  // A held map leaves no trace either: no record page, no sitemap entry, no
  // search entry (D13).
  for (const map of maps.held) {
    check(
      !existsSync(resolve(DIST, `collection/${map.id}/index.html`)),
      `held map '${map.id}' was built into dist/collection/`,
    );
    check(
      !sitemap.includes(`${ORIGIN}/collection/${map.id}/`),
      `held map '${map.id}' appears in the sitemap`,
    );
    check(
      !searchDocs.some((doc) => doc.type === 'map' && doc.id === map.id),
      `held map '${map.id}' is in the search index`,
    );
  }

  const citiesHtmlPath = resolve(DIST, 'essays/cities-remember/index.html');
  const citiesReleased = essaySlugs.includes('cities-remember');
  check(!citiesReleased || existsSync(citiesHtmlPath), 'Cities Remember HTML was not generated');
  if (citiesReleased && existsSync(citiesHtmlPath)) {
    const html = readFileSync(citiesHtmlPath, 'utf8');
    check(
      html.includes(`<link rel="canonical" href="${ORIGIN}/essays/cities-remember/">`),
      'Cities Remember canonical URL does not match production',
    );
    check(
      html.includes(`${ORIGIN}/og/cities-remember.png`),
      'Cities Remember social image URL does not match production',
    );
    check(!/<meta[^>]+noindex/i.test(html), 'Cities Remember is marked noindex');
  }

  const robots = readFileSync(resolve(DIST, 'robots.txt'), 'utf8');
  check(
    robots.includes(`Sitemap: ${ORIGIN}/sitemap-index.xml`),
    'robots.txt does not advertise the production sitemap',
  );

  // --- SEO surface -----------------------------------------------------------
  //
  // The pages under dist/embed/ are raw legacy HTML documents, not Astro
  // routes: they carry no shared head, so the whole-site assertions below skip
  // them and they get their own check further down.
  const isEmbed = (path) => path.slice(DIST.length + 1).startsWith('embed/');
  const portalPages = builtHtml.filter(({ path }) => !isEmbed(path));

  const attr = (html, pattern) => html.match(pattern)?.[1] ?? null;
  const canonicalOf = (html) => attr(html, /<link rel="canonical" href="([^"]+)"/);
  const ogUrlOf = (html) => attr(html, /<meta property="og:url" content="([^"]+)"/);
  const descriptionOf = (html) => attr(html, /<meta name="description" content="([^"]*)"/);

  // A page whose og:url disagrees with its canonical tells crawlers and social
  // scrapers two different things about where it lives.
  for (const { path, html } of portalPages) {
    const relative = path.slice(DIST.length + 1);
    const canonical = canonicalOf(html);
    check(canonical !== null, `${relative} has no canonical URL`);
    check(
      canonical === null || ogUrlOf(html) === canonical,
      `${relative} og:url does not match its canonical URL`,
    );
  }

  // Descriptions are what a search result actually shows. A missing one lets
  // the engine invent a snippet; a shared one makes two pages look identical.
  const descriptions = new Map();
  for (const { path, html } of portalPages) {
    const relative = path.slice(DIST.length + 1);
    const description = descriptionOf(html);
    check(Boolean(description), `${relative} has an empty or missing meta description`);
    if (!description) continue;
    const seen = descriptions.get(description);
    check(
      seen === undefined,
      `${relative} reuses the meta description of ${seen} - each page needs its own`,
    );
    descriptions.set(description, relative);
  }

  // Structured data must be machine-readable to be worth emitting at all.
  const jsonLdBlocks = (html) => [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ];
  for (const { path, html } of portalPages) {
    const relative = path.slice(DIST.length + 1);
    for (const [, body] of jsonLdBlocks(html)) {
      try {
        JSON.parse(body);
      } catch (error) {
        check(false, `${relative} emits JSON-LD that does not parse: ${error.message}`);
      }
    }
  }

  // Essays are articles, not generic website pages, and their JSON-LD has to
  // agree with the frontmatter it was built from.
  for (const essay of released) {
    const path = resolve(DIST, `essays/${essay.slug}/index.html`);
    if (!existsSync(path)) continue;
    const html = readFileSync(path, 'utf8');
    check(
      html.includes('<meta property="og:type" content="article">'),
      `essay '${essay.slug}' is not marked og:type=article`,
    );
    check(
      /<meta property="article:published_time" content="\d{4}-\d{2}-\d{2}"/.test(html),
      `essay '${essay.slug}' has no article:published_time`,
    );

    const article = jsonLdBlocks(html)
      .flatMap(([, body]) => {
        try {
          const parsed = JSON.parse(body);
          return Array.isArray(parsed) ? parsed : [parsed];
        } catch {
          return [];
        }
      })
      .find((node) => node['@type'] === 'Article');
    check(article !== undefined, `essay '${essay.slug}' emits no Article JSON-LD`);
    if (article && essay.updatedAt) {
      check(
        article.dateModified === essay.updatedAt,
        `essay '${essay.slug}' JSON-LD dateModified '${article.dateModified}' != frontmatter updatedAt '${essay.updatedAt}'`,
      );
    }
  }

  // Google uses <lastmod> to decide what to recrawl; an essay without one looks
  // frozen even after it is revised.
  for (const essay of released) {
    if (!essay.updatedAt) continue;
    const entry = sitemap.match(
      new RegExp(`<loc>${ORIGIN}/essays/${essay.slug}/</loc>\\s*<lastmod>([^<]+)</lastmod>`),
    );
    check(entry !== null, `sitemap entry for essay '${essay.slug}' has no <lastmod>`);
  }

  // The legacy embeds duplicate essay prose word for word. They stay crawlable
  // on purpose - a URL blocked in robots.txt is never fetched, so its noindex
  // is never seen and the duplicate can linger in the index anyway.
  for (const { path, html } of builtHtml.filter(({ path }) => isEmbed(path))) {
    const relative = path.slice(DIST.length + 1);
    const slug = relative.split('/')[1];
    check(
      /<meta name="robots" content="noindex,follow">/.test(html),
      `${relative} duplicates essay prose but is not noindex`,
    );
    check(
      html.includes(`<link rel="canonical" href="${ORIGIN}/essays/${slug}/">`),
      `${relative} does not point its canonical at /essays/${slug}/`,
    );
  }
  check(
    !/^\s*Disallow:\s*\/embed\//m.test(robots),
    'robots.txt blocks /embed/, which hides the noindex those pages rely on',
  );
}

if (errors.length) {
  console.error(`Indexing QA failed (${errors.length}):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log('Indexing QA passed: search, sitemap, canonical and robots are aligned.');
