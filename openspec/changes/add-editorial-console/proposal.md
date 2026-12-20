# Proposal

## Why

Since 18 December 2026 this edition is the live Terra Chartarum again
(#208). Running it means editing files by hand. An essay is released by
editing its `releaseAt` and also regenerating the checked-in reports in
`docs/generated/`, or the build fails `reports:check`. A map cannot be hidden at all, because the
59 map records live in `src/lib/corpus.ts` and have no release state. Stages
exist only for the essays that have a manifest. A research programme's state is
written in three places that already disagree: the Confluence programme index,
each dossier's Status line, and Jira with Volume IX. Nowhere shows at a glance
what exists, what is in progress, what is live and what needs attention.

The editor wants one private place to control the flow of research and
release, see what is in place, change the relations between records, and take
an essay or a map off the live site by ticking a box, without touching code.
Constraints: no second platform where content lives, nothing duplicated, no
cost.

Decided in a grill on 20 December 2026: 38 questions, all answered. The
record is `design.md`.

## What Changes

- **Release control on the site.** Maps get `releaseAt` and essays and maps
  get `withdrawn: {on, reason}`. A withdrawn record leaves every listing and
  its address shows a withdrawn page. A daily scheduled build returns, through
  a Cloudflare deploy hook. The checked-in reports in `docs/generated/` and
  `reports:check` are retired. Each room has at most one headline (`roomAnchor`). An essay's
  rooms live only in its front matter.
- **Map records as data.** The 59 maps move from `src/lib/corpus.ts` to one
  YAML file each, with their comments kept. The public site does not change.
- **Programmes as records.** One record per research programme in
  `data/programmes/`, the single home of its state. Essays may name their
  programme. Thirteen programmes are entered at the start. The fourteen
  concepts in the Additional Essay Programme page go in as essays at stage
  `concept`.
- **The editorial console.** A separate, private static build in this
  repository, served as its own free Cloudflare project behind Cloudflare
  Access and designed for a phone. It reads the repository and writes only by
  committing small record edits to `main`. It provides an index, a dashboard,
  a needs-attention list, release dates and ticks with safety checks, the
  editing of relations, stage and programme-state changes, and each record's
  history from git.
- **Change proposals.** A proposed change to an essay's or a map's text, to a
  room's texts, to navigation or a site page, or a new essay idea, is filed as
  an issue in a new private repository. Claude reviews proposals on request,
  and an accepted proposal becomes a KAN ticket (a new essay becomes a manifest
  at stage `concept`).
- **The eight areas, extended.** A calendar with optional manifest deadlines;
  a private preview of the whole site with held essays; a six-tab workspace per
  essay; an integrity page; a read-only knowledge graph of the existing links,
  with saved queries and a download for R; and two roles, editor and
  contributor, enforced by GitHub permissions.

## Non-goals

- No database, no Worker script and no runtime API. Both the site and the
  console stay static.
- The console never edits essay bodies (MDX text), section-level room tags or
  links inside essay text.
- No user database: the editor and contributor roles come from GitHub
  permissions.
- No per-room release: a record is live or it is not, and its rooms say where
  it appears.
- Cartographers, Atlas layers, the series page and the Dacia programme page
  are not editable (cartographers and layers are shown read-only).
- Not yet: place, source, collection and dataset records; citation and
  verification checks; typed links with confidence and evidence. Deferred until
  a programme needs them.
- The successor build (terra-chartarum-next) is not changed.

## Impact

- Data: `src/lib/corpus.ts` map array → `data/maps/<id>.yaml`. New
  `data/programmes/<code>.yaml`. New front-matter fields `withdrawn` and
  `programme`. A manifest for every essay. `room` and `secondaryRooms` removed
  from manifests.
- Build: `reports:check`, `docs/generated/corpus-status.md` and
  `docs/generated/collection-completeness.md` removed. Room
  headline uniqueness and the withdrawal and release rules added to
  validation. A daily scheduled build.
- Pages: a withdrawn page for essays and maps. Withdrawn records excluded from
  rooms, the collection, the Atlas, search, RSS and the sitemap.
- New: the `admin/` console build and its Cloudflare project, a private
  preview project, a Cloudflare Access application covering both, a
  fine-grained GitHub token per person, the private repository
  `terra-chartarum-proposals`, and a ruleset on `main`. A manifest may carry
  `due`.
- Cost: none. GitHub, Cloudflare Pages and Cloudflare Access are used on their
  free plans.
- Tracking: KAN-575 (epic), with one task per build step: KAN-576 (groundwork),
  KAN-577 (read-only console), KAN-578 (ticks, dates, proposals), KAN-579
  (stages and programme states), KAN-580 (calendar, preview, workspace,
  integrity, graph), KAN-581 (roles, wider proposals).
