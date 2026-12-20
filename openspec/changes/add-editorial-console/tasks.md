# Tasks

Four steps, each usable on its own (D33). Every task is test-first: write the
failing test, then the change.

## 1. Groundwork in the site

- [ ] 1.1 Move the 59 maps from `src/lib/corpus.ts` to `data/maps/<id>.yaml`,
      keeping comments; `getCorpus()` reads the files with the existing schema.
      Verify with a test that the YAML produces records equal to the former
      array, run before the array is deleted.
- [ ] 1.2 Add `releaseAt` to map records (all set to a past date) and filter
      held maps out of rooms, the collection, the Atlas, search, RSS and the
      sitemap. Verify the public collection still lists 59 maps.
- [ ] 1.3 Add `withdrawn: {on, reason}` to essays and maps; build the withdrawn
      page at `/essays/<slug>/` and `/collection/<id>/` (`noindex`, date, reason,
      room links); exclude withdrawn records from every listing. Verify with a
      fixture essay and a fixture map.
- [ ] 1.4 Refuse, in validation, a held or withdrawn map linked from a live
      essay via `essaySlug`, `relatedEssaySlugs` or a `/collection/<id>/` link;
      the message names the essays.
- [ ] 1.5 Refuse two live headline essays (or maps) in one primary room.
- [ ] 1.6 Remove `room` and `secondaryRooms` from manifests; `editorial:validate`
      refuses them there.
- [ ] 1.7 Give every essay a manifest, including the planned essays of the wave
      backlogs and the fourteen concepts of the Additional Essay Programme page
      (at stage `concept`); `editorial:validate` refuses an essay without one.
- [ ] 1.8 Add `data/programmes/<code>.yaml` with its schema and rules
      (`restart_condition` when parked; `dossier` and `jira_epic` from
      `registered`); enter the thirteen programmes of D25, each state confirmed
      by the editor; add optional `programme` to essay front matter.
- [ ] 1.9 Retire `docs/generated/corpus-status.md`,
      `docs/generated/collection-completeness.md`, `reports:write` and
      `reports:check`, and update `README.md`, `docs/roadmap.md` and
      `docs/site-handbook.md`. Verify that changing only one essay's
      `releaseAt` passes `npm run build`.
- [ ] 1.10 Add the daily scheduled build: a GitHub Actions cron that calls a
      Cloudflare Pages deploy hook stored as a repository secret.
- [ ] 1.11 In Confluence, replace the state column of the programme index and
      each dossier's Status line with a pointer to the programme record.

## 2. A read-only console

- [ ] 2.1 Scaffold `admin/` as a separate static Astro build that generates its
      index from the repository with the site's own loaders; assert that no
      console file reaches the public `dist`.
- [ ] 2.2 Create the Cloudflare Pages project for `admin/` and a Cloudflare
      Access application in front of it (free plan, the editor only).
- [ ] 2.3 Index pages for essays, maps, rooms and the bibliography, as cards at
      360 px.
- [ ] 2.4 The dashboard (D27) and the needs-attention list (D28).
- [ ] 2.5 Programme pages with their essays, stages and release states.
- [ ] 2.6 Record history from the git log at build time.

## 3. Ticks, release dates and proposals

- [ ] 3.1 Token settings: paste a fine-grained token, store it in the browser,
      show its expiry; commit through the GitHub contents API.
- [ ] 3.2 A field editor that changes only the targeted front-matter or YAML
      lines. Verify on all 22 essays that the body is unchanged byte for byte
      and that comments survive.
- [ ] 3.3 Release date, hold, withdraw (with reason) and restore for essays
      and maps, with plain commit messages.
- [ ] 3.4 The safety checks of D14 and D15 before committing.
- [ ] 3.5 Relation editing (D16), with the headline swap in one commit (D17).
- [ ] 3.6 Show each commit's check result after a change.
- [ ] 3.7 Create the private repository `terra-chartarum-proposals` and its
      labels; the proposal form on essays and maps; open proposals on the
      record and the dashboard; statuses (D34–D37).

## 4. Stages and programme states

- [ ] 4.1 Change an essay's `stage` from the console; `editorial:validate`
      remains the backstop.
- [ ] 4.2 Change a programme's `state`, asking for a restart condition when
      parking.
