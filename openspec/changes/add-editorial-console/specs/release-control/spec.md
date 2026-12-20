# Spec Delta

## Purpose

Defines how an essay or a map becomes live, scheduled, held or withdrawn on the
public site, so that one field edit in a record is enough to change its public
state.

## ADDED Requirements

### Requirement: Release date is the switch for essays and maps

Every essay and every map SHALL carry `releaseAt` (`YYYY-MM-DD`). A record SHALL
be public when `releaseAt` is on or before the build date and it is not
withdrawn. `2099-01-01` SHALL mean held.

#### Scenario: A map is held

- **WHEN** a map's `releaseAt` is `2099-01-01`
- **THEN** the map appears in no room, collection, Atlas, search, RSS or
  sitemap output, and `/collection/<id>/` is not built

#### Scenario: Existing maps keep their visibility

- **WHEN** the map records gain `releaseAt`
- **THEN** every existing map carries a date on or before the change, and the
  public collection lists the same 59 maps as before

### Requirement: Scheduled releases go live on their date without a manual push

A daily scheduled build SHALL run through a Cloudflare Pages deploy hook, so a
record whose `releaseAt` arrives goes live that day.

#### Scenario: A scheduled essay reaches its date

- **WHEN** an essay's `releaseAt` is tomorrow and no one pushes to `main`
- **THEN** the next day's scheduled build publishes it

### Requirement: A withdrawn record leaves a withdrawn page at its address

An essay or a map MAY carry `withdrawn: {on, reason}`. A withdrawn record SHALL
be excluded from rooms, the collection, the Atlas, search, RSS and the sitemap.
Its address SHALL serve a page stating that it was withdrawn, on what date and
why, marked `noindex`, with links to the rooms.

#### Scenario: An essay is withdrawn

- **WHEN** a live essay gains `withdrawn: {on: 2027-01-10, reason: "rights query"}`
- **THEN** `/essays/<slug>/` shows the withdrawn page with that date and reason,
  and the essay is absent from its rooms, search, RSS and the sitemap

#### Scenario: A withdrawn record is restored

- **WHEN** `withdrawn` is removed and `releaseAt` is set to today
- **THEN** the record is public again at the same address

### Requirement: A map used by a live essay cannot be taken out

The build SHALL fail when a held or withdrawn map is linked from a live essay
through `essaySlug`, `relatedEssaySlugs` or a `/collection/<id>/` link in the
essay text, and SHALL name the essays.

#### Scenario: Withdrawing a linked map

- **WHEN** a map is withdrawn while a live essay links to `/collection/<id>/`
- **THEN** validation fails and names the essay and the map

### Requirement: A room has at most one headline

At most one live essay SHALL carry `roomAnchor: true` for a given primary room,
and likewise at most one map.

#### Scenario: Two headline essays

- **WHEN** two live essays with the same primary room both carry `roomAnchor: true`
- **THEN** validation fails and names both essays

### Requirement: Essay rooms have one home

An essay's `room` and `secondaryRooms` SHALL be read only from its front matter.
Manifests SHALL NOT carry them.

#### Scenario: A manifest repeats a room

- **WHEN** a manifest contains `room` or `secondaryRooms`
- **THEN** `editorial:validate` fails and points at the front matter

### Requirement: Release status is computed, never checked in

A change of release state SHALL need no edit beyond the record itself. No
checked-in report SHALL be compared with the release gate at build time. The
checked-in reports `docs/generated/corpus-status.md` and
`docs/generated/collection-completeness.md`, the `reports:write` and
`reports:check` scripts and their step in `npm run build` SHALL be removed; the
editorial console computes the same status from the files at each build.

#### Scenario: Releasing an essay by one field

- **WHEN** only an essay's `releaseAt` is changed to today
- **THEN** `npm run build` passes and the essay is live, with no other file changed
