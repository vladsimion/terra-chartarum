# The editorial console

A private, static view of this repository for the editor (KAN-575). Its design
record is `openspec/changes/add-editorial-console/design.md`; the decisions
below are cited by number (D3, D27, …).

It shows what exists, what is live, what is in progress and what needs attention
(KAN-577), and changes release dates, rooms and links, one commit at a time
(KAN-578). Stages and programme states come in step 4 (KAN-579).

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

The last build result is asked for when a page opens: the check runs on the
latest commit of `main` and the latest daily build, from the GitHub API. It works
without a token, because the repository is public. If that fails, the card says
so.

## Changing a record

Each essay and map page has a **Change** section. It needs a token (below).

| Control                | What it commits                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Set release date       | `releaseAt`. A date up to today is live, a later one is scheduled. An essay's `targetRelease` is removed, because the build refuses it beside a real date. |
| Hold                   | `releaseAt: '2099-01-01'`. The address then returns 404.                                                                                                   |
| Withdraw               | `withdrawn: {on, reason}`, for a live record. The address keeps a notice with the reason, which is public.                                                 |
| Restore                | Removes `withdrawn` and sets a release date.                                                                                                               |
| Review rooms and links | Primary and secondary rooms and the headline; for maps also the essay, the related essays and the bibliography keys. Inline citations are left alone.      |

A button never writes. It shows the commit message, the lines that change in each
file and any refusal; **Commit to main** then makes one commit, and its checks
appear under it (D18). Things to know:

- **Refusals (D14, D17).** The console runs the build's own rules
  (`scripts/lib/release-rules.mjs`) on the records as they would be after the
  change, today and on every scheduled date. It therefore also refuses to schedule
  an essay whose map is held, which would otherwise fail the build on the
  morning of its release.
- **Links to an essay.** A held essay has no page, so the build fails if a live essay,
  a handbook page or the Dacia programme page links straight to it. The console
  refuses to hold or postpone such an essay and names the pages. Withdrawing it
  works, because a withdrawn essay keeps a page.
- **An essay's own maps (D15).** Taking a live essay out lists the live maps that
  no other live or scheduled essay uses, unticked. Ticked ones go in the same
  commit.
- **Headlines (D17).** Making a record the headline clears the old one of that
  room in the same commit.
- **Fresh records.** The page is as old as the last console build, so the controls
  first ask GitHub what changed since and re-read those records. If `main` moves
  during a review, nothing is committed and the change is planned again.
- **Only the named lines change.** `admin/src/lib/fields.ts` edits lines, then
  checks that the essay body is identical, that no other field changed and that no
  comment was lost. If any check fails, it refuses.
- **A stopped check.** CI cancels the run of an earlier commit when another reaches
  `main`; the console calls that "Stopped", not a failure.

Dates are UTC, as on the build machines.

## The token

Settings explains how to make one: a fine-grained token for this repository and
`terra-chartarum-proposals`, with _Contents_ and _Issues_ set to read and write,
expiring after 90 days. It is kept in that browser's local storage and sent only to
`api.github.com`; the content security policy in `admin/public/_headers` allows no
other destination and no inline script. GitHub does not let a web page read a
token's expiry date, so it is entered by hand, and the console warns from two weeks
before.

## Proposals

A proposal (D34-D37) is an issue in the private repository
`vladsimion/terra-chartarum-proposals`, labelled `essay:<slug>` or `map:<id>` and
`status:open`, `status:reviewed`, `status:accepted` or `status:declined`. Filing one
never touches this repository. Open proposals show on the record and on the
dashboard. Accepting one asks for its KAN ticket, which has to be created in Jira
first (a static page cannot reach Jira); the issue then links to the ticket and
closes. The console creates missing labels itself.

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

- `/index.json` holds the editable fields of every record and the commit they were
  read at. The browser starts from it (`admin/src/lib/snapshot.ts`), plans changes
  in `changes.ts` and commits through `github.ts`.

```bash
npm run console:dev       # http://localhost:4321, reading the working tree
npm run console:build     # -> admin/dist/
npm run test:e2e:console  # the console in a browser, against a fake GitHub
```

Changes made from `console:dev` are real commits. An unpushed checkout cannot make
any: GitHub does not know the commit it was built from.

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
