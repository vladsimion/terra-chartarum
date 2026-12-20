# Spec Delta

## Purpose

Defines research programmes as records in the repository, the single home of a
programme's state, so that state can be tracked and changed from the console.

## ADDED Requirements

### Requirement: One record per programme holds its state

Each research programme SHALL be a record `data/programmes/<code>.yaml` with
`code`, `title`, `state`, `dossier` (Confluence URL), `jira_epic`, and optional
`note`. `state` SHALL be one of `concept`, `registered`, `active`, `parked`,
`completed`, `retired`. A `parked` programme SHALL carry `restart_condition`.

#### Scenario: Parking without a restart condition

- **WHEN** a programme's state is set to `parked` with no `restart_condition`
- **THEN** validation fails

#### Scenario: Registered requires a dossier and an epic

- **WHEN** a programme is `registered` or later and lacks `dossier` or `jira_epic`
- **THEN** validation fails

### Requirement: Essays may name their programme

An essay MAY carry `programme: <code>` in its front matter. When present, it
SHALL name exactly one existing programme record.

#### Scenario: Unknown programme code

- **WHEN** an essay names a programme code with no record
- **THEN** validation fails and names the essay

### Requirement: Every essay, planned or written, has a manifest

Every essay in `src/content/essays/` and every planned essay in the wave
backlogs or the Additional Essay Programme SHALL have a manifest with a
`stage`. A new idea SHALL start as an essay at stage `concept`.

#### Scenario: A planned essay with no manifest

- **WHEN** an essay or a planned essay has no manifest
- **THEN** `editorial:validate` fails and names it
