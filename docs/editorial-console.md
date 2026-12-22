# The editorial console

A private, static view of this repository for the editor (KAN-575). Its design
record is `openspec/changes/add-editorial-console/design.md`; the decisions
below are cited by number (D3, D27, …).

Step 2 (KAN-577) is the read-only console. It shows what exists, what is live,
what is in progress and what needs attention. It does not change anything yet:
ticks, release dates and proposals come in step 3 (KAN-578).

## What it shows

| Page          | Contents                                                                                                                                                                                                        |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard `/` | Essays and maps live, scheduled, held and withdrawn; releases in the next eight weeks; essays by stage; programmes by state; live essays and maps per room; the last build of `main` (D27).                     |
| Attention     | A failed build; scheduled essays below `publish`; held essays with no date; maps with open uncertainties or no rights statement; rooms with no headline; parked programmes with their restart conditions (D28). |
| Essays        | Every essay with a manifest, written or planned, filterable by state and stage. Each essay's page shows its release state, stage, rooms, programme, maps, files and history.                                    |
| Maps          | The map records, filterable by state, room, rights and uncertainty. Each map's page shows its release state, rooms, essays, open questions, bibliography and history.                                           |
| Rooms         | The seven rooms with their essays and maps, primary and secondary, in every state.                                                                                                                              |
| Programmes    | The programme records with their essays, stages and release states (D21–D25).                                                                                                                                   |
| Bibliography  | The registry, read-only, with the maps that cite each work.                                                                                                                                                     |

Every state is as of the console's build date, shown under the title. A record
whose date arrives between builds shows the new state after the next build.

The last build result is the one thing the console asks for when a page opens:
it reads the check runs on the latest commit of `main` and the latest daily
build from the GitHub API, without a token, because the repository is public.
If that fails, the card says so.

## How it is built

- `admin/` is a separate Astro project with its own pages, layout and
  `astro.config.mjs`. It writes to `admin/dist/`; the public site's source root
  is `src/` and its output `dist/`, so the two never share pages.
- The index is built from the repository at each console build, with the site's
  own loaders (`admin/src/lib/load.ts`): front matter through
  `scripts/lib/essay-release.mjs`, manifests and stages through
  `scripts/lib/manifests.mjs`, programmes through `scripts/lib/programmes.mjs`,
  maps through `src/lib/corpus.ts` (the site's schema), rooms from
  `src/data/rooms.ts` and the bibliography from `src/lib/bibliography.ts`. The
  console keeps no record of its own.
- Record history comes from one `git log` over `src/content/essays`,
  `data/editorial`, `data/maps` and `data/programmes` (D31). A shallow clone
  shows only the commits it has, and the pages say so.
- `npm run build` runs `console:isolation:validate` after `astro build`: it
  fails if any public file carries the console's page marker or sits under
  `admin/`.
- Every page is `noindex`; `admin/public/_headers` adds `X-Robots-Tag: noindex`
  and refuses framing, and `admin/public/robots.txt` disallows everything.

```bash
npm run console:dev     # http://localhost:4321, reading the working tree
npm run console:build   # -> admin/dist/
```

## Deploying it (task 2.2)

Done on 22 December 2026. The console is at <https://admin.terra-chartarum.org>
(also `terra-chartarum-console.pages.dev`), Cloudflare Pages project
`terra-chartarum-console`. The Access application "Terra Chartarum editorial
console" covers both addresses and every deployment address
(`*.terra-chartarum-console.pages.dev`) with one policy, "Editor only". The
Zero Trust team is `dawn-brook-c0c3.cloudflareaccess.com`. A signed-out request
to each address was redirected to the Access sign-in.

The steps, to repeat or rebuild it. They happen in Cloudflare; the repository
cannot do them.

1. **Pages project.** In Cloudflare, create a new Pages project from this
   repository, named for example `terra-chartarum-console`, with:
   - production branch: `main`;
   - build command: `git fetch --unshallow || true; npm run console:build`
     (Cloudflare clones shallow; the fetch gives the history pages every commit);
   - build output directory: `admin/dist`;
   - root directory: the repository root (leave empty).

   Node comes from `.node-version`, as for the site.

2. **No public previews.** Under Settings → Builds → Branch control, turn
   preview deployments off. A preview would otherwise be served at a public
   `*.pages.dev` address.

3. **Custom domain.** Add `admin.terra-chartarum.org` to the project.

4. **Cloudflare Access (Zero Trust, free plan).** Add a self-hosted application
   covering `admin.terra-chartarum.org` and the project's
   `terra-chartarum-console.pages.dev` address, with one Allow policy that
   includes the editor's email only. Contributors are added here later (D47).

5. **Check it.** Open both addresses in a private window. Each should show the
   Cloudflare Access sign-in, never the dashboard.
