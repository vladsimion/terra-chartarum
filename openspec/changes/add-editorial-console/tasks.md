# Tasks

Four steps, each usable on its own (D33). Every task is test-first: write the
failing test, then the change.

## 1. Groundwork in the site

- [x] 1.1 Move the 59 maps from `src/lib/corpus.ts` to `data/maps/<id>.yaml`,
      keeping comments; `getCorpus()` reads the files with the existing schema.
      Verify with a test that the YAML produces records equal to the former
      array, run before the array is deleted.
- [x] 1.2 Add `releaseAt` to map records (all set to a past date) and filter
      held maps out of rooms, the collection, the Atlas, search, RSS and the
      sitemap. Verify the public collection still lists 59 maps.
- [x] 1.3 Add `withdrawn: {on, reason}` to essays and maps; build the withdrawn
      page at `/essays/<slug>/` and `/collection/<id>/` (`noindex`, date, reason,
      room links); exclude withdrawn records from every listing. Verify with a
      fixture essay and a fixture map.
- [x] 1.4 Refuse, in validation, a held or withdrawn map linked from a live
      essay via `essaySlug`, `relatedEssaySlugs` or a `/collection/<id>/` link;
      the message names the essays.
- [x] 1.5 Refuse two live headline essays (or maps) in one primary room.
- [x] 1.6 Remove `room` and `secondaryRooms` from manifests; `editorial:validate`
      refuses them there.
- [x] 1.7 Give every essay a manifest, including the planned essays of the wave
      backlogs and the fourteen concepts of the Additional Essay Programme page
      (at stage `concept`); `editorial:validate` refuses an essay without one.
- [x] 1.8 Add `data/programmes/<code>.yaml` with its schema and rules
      (`restart_condition` when parked; `dossier` and `jira_epic` from
      `registered`); enter the thirteen programmes of D25, each state confirmed
      by the editor; add optional `programme` to essay front matter.
- [x] 1.9 Retire `docs/generated/corpus-status.md`,
      `docs/generated/collection-completeness.md`, `reports:write` and
      `reports:check`, and update `README.md`, `docs/roadmap.md` and
      `docs/site-handbook.md`. Verify that changing only one essay's
      `releaseAt` passes `npm run build`.
- [x] 1.10 Add the daily scheduled build: a GitHub Actions cron that calls a
      Cloudflare Pages deploy hook stored as a repository secret.
- [x] 1.11 In Confluence, replace the state column of the programme index and
      each dossier's Status line with a pointer to the programme record.

## 2. A read-only console

- [x] 2.1 Scaffold `admin/` as a separate static Astro build that generates its
      index from the repository with the site's own loaders; assert that no
      console file reaches the public `dist`.
- [x] 2.2 Create the Cloudflare Pages project for `admin/` and a Cloudflare
      Access application in front of it (free plan, the editor only).
- [x] 2.3 Index pages for essays, maps, rooms and the bibliography, as cards at
      360 px.
- [x] 2.4 The dashboard (D27) and the needs-attention list (D28).
- [x] 2.5 Programme pages with their essays, stages and release states.
- [x] 2.6 Record history from the git log at build time.

## 3. Ticks, release dates and proposals

- [x] 3.1 Token settings: paste a fine-grained token, store it in the browser,
      show its expiry; commit through the GitHub Git data API (one commit for
      several files, which the contents API cannot make).
- [x] 3.2 A field editor that changes only the targeted front-matter or YAML
      lines. Verify on all 22 essays that the body is unchanged byte for byte
      and that comments survive.
- [x] 3.3 Release date, hold, withdraw (with reason) and restore for essays
      and maps, with plain commit messages.
- [x] 3.4 The safety checks of D14 and D15 before committing.
- [x] 3.5 Relation editing (D16), with the headline swap in one commit (D17).
- [x] 3.6 Show each commit's check result after a change.
- [x] 3.7 Create the private repository `terra-chartarum-proposals` and its
      labels; the proposal form on essays and maps; open proposals on the
      record and the dashboard; statuses (D34–D37).

## 4. Stages and programme states

- [x] 4.1 Change an essay's `stage` from the console; `editorial:validate`
      remains the backstop.
- [x] 4.2 Change a programme's `state`, asking for a restart condition when
      parking.

## 5. Calendar, preview, workspace, integrity and graph

- [x] 5.1 Add optional `due: {on, label}` to manifests; the calendar page by
      month; overdue items on the needs-attention list.
- [x] 5.2 Create the private preview Cloudflare Pages project (`SHOW_UNRELEASED=1`,
      `X-Robots-Tag: noindex`) under the console's Access application; verify
      signed out that it refuses access, and that a branch preview still returns
      404 for a held essay.
- [x] 5.3 The six-tab essay workspace.
- [x] 5.4 The integrity page: console-derived checks and per-validator results
      of the last build with log links.
- [x] 5.5 Derive the graph at build time (nodes and edges from existing
      fields); neighbour views on every record; saved queries; CSV and JSON
      download. Verify with a test that every edge points at an existing node.
- [x] 5.6 Reorder essays within a room through their `order` field, in one
      commit.
- [x] 5.7 Index cartographers and layers read-only and include them in the
      graph.

## 6. Roles and wider proposals

- [x] 6.1 Read the role from the token's repository permissions; hide editor
      controls from contributors.
- [ ] 6.2 Add a ruleset on `main` allowing only the editor to push; verify a
      contributor's push is refused.
      (The ruleset is active since 22 December 2026. The refusal is not yet
      verified: it needs a second GitHub account.)
- [x] 6.3 Document adding a contributor (Cloudflare Access email, proposals
      repository invitation).
- [x] 6.4 Proposal targets for rooms, navigation and site pages.
- [x] 6.5 The "new essay" proposal kind; accepting one creates a manifest at
      stage `concept`.
- [x] 6.6 Add an essay concept or a programme without a proposal (D51), and put an
      essay in a programme.
- [x] 6.7 Start a planned essay's page, held (D52).
