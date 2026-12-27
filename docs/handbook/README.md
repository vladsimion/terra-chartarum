# Editorial handbook

How Terra Chartarum reasons about evidence: the principles, the analytical
framework, the working vocabulary, and the decisions behind them. They were
written for `terra-chartarum-next`, the successor build that is now frozen, and
brought here so that this repository holds them (KAN-572).

**This is guidance.** No validator enforces these rules, and no essay
fails a build for departing from them. For day-to-day use, start with the
[checklist](checklist.md).

## What to publish on

An essay needs three things before it is published (KAN-568):

1. **Image rights** are settled for every image shown.
2. **Key claims are cited.**
3. **Nothing is invented.**

Any other verification still open is stated on the page as debt. It does not hold
the essay back. Where a document in this folder asks for more, treat that as the
better practice to aim for, not as a condition.

## Contents

| Document                                                                           | Use it for                                                                       |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [Checklist](checklist.md)                                                          | One pass over an essay, drawn from everything below                              |
| [Constitution](constitution.md)                                                    | The eleven principles                                                            |
| [Framework](framework.md)                                                          | The 13 dimensions, evidence tiers, confidence scale, bias audit, continuity      |
| [Glossary](glossary.md)                                                            | What each working term means                                                     |
| [0003 Shared contracts](decisions/0003-shared-contracts.md)                        | Stages, confidence, locators, rooms                                              |
| [0020 One analytical framework](decisions/0020-one-analytical-framework.md)        | Why there is a single framework                                                  |
| [0025 Proportionate tiers](decisions/0025-proportionate-editorial-tiers.md)        | How much apparatus an essay should carry                                         |
| [0028 Key claims](decisions/0028-key-claims.md)                                    | Which claims must be cited and rated                                             |
| [0033 Continuity](decisions/0033-senses-of-continuity-and-the-guiding-question.md) | The nine senses of continuity, and the guiding question                          |
| [Trench A register](reviews/trench-a-revision-register.md)                         | Two rounds of external review of _Terra Sigillata_, with a verdict on each point |

The seven silence states are named in the constitution (principle III) and defined
in the [glossary](glossary.md#silence_state). Decision 0003 does not
list them.

These decisions explain rules behind the
research data, and were added on 23 December 2026:
[0021 place roles](decisions/0021-place-roles.md),
[0023 person records](decisions/0023-person-records.md),
[0024 research registers](decisions/0024-research-registers-and-computed-results.md),
[0029 residence intervals](decisions/0029-residence-intervals.md),
[0030 ethnonym mentions](decisions/0030-ethnonym-mentions.md),
[0031 hydronym forms](decisions/0031-hydronym-forms.md) and
[0032 revising a published essay](decisions/0032-revising-a-published-essay.md), with its
[how-to](revising-an-essay.md). The commands in the how-to do not exist here; the change
ledger it describes is still a good way to record a revision.

The decisions cite others that were not brought across, such as 0010 and 0026.
Read those in the
[frozen repository](https://github.com/vladsimion/terra-chartarum-next/tree/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr).

## Where this repository differs

When a document here disagrees with this repository's code or its own guides, the
repository wins. In particular, the constitution's statement that it supersedes
other practice applied to the successor build only.

| Subject          | In these documents                                                        | In this repository                                                                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Editorial tier   | A `tier` field, confirmed by the editor                                   | No field. Use the tiers to decide how much to do.                                                                                                                                     |
| Evidence records | One record per claim, with its own ID                                     | A short `claims` list with citations in `data/editorial/<slug>/manifest.json`, for essays with a full package. Otherwise the essay's `notes` field, or a `Notes` section in its text. |
| Confidence       | `secure`, `probable`, `possible`, `conjectural`, `unsupported`, `unknown` | Datasets keep their own values, such as `high`, `medium` and `low`. Do not convert them: the criteria differ.                                                                         |
| Dimensions       | Tagged on each claim                                                      | No field. The six meta-lens dimensions (Measure, Witness, Use, Cosmos, Power, Silence) are discovery metadata, a different thing.                                                     |
| Continuity       | An optional `continuity` field                                            | No field. Name the sense in the sentence.                                                                                                                                             |
| Stages           | Nine, ending in Cross-link                                                | Eight, ending in `publish`. See the [site handbook](../site-handbook.md#4-build-the-editorial-package).                                                                               |
| Release          | `held` or `released`                                                      | `releaseAt` alone decides.                                                                                                                                                            |
| Commands         | `registry precheck`, `essay:revision`, `/speckit-*`                       | None of these exist.                                                                                                                                                                  |

Two other documents have similar names. The [site handbook](../site-handbook.md)
explains how the site works. The Atlas Handbook, in `src/content/handbook/`, is
published for readers.

## The Trench A register in this repository

The register reviews _Terra Sigillata · Lapidarium Dacicum_. Here that essay is
`src/content/essays/dacia.mdx`, a separate copy that takes up the
successor's revisions one at a time. The register's `changed` therefore does not mean changed
here. These points were checked on 22 December 2026, and A3 on 27 December 2026:

| Item             | Register | Here                                                                                                                                                                                                                                                                                                                 |
| ---------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1               | rejected | Holds. The essay gives 1972 for Drobeta and 1974 for Cluj-Napoca. The decree is not yet cited.                                                                                                                                                                                                                       |
| A2               | open     | Text corrected in v1.8 and v1.9: the map letters DACIA north of the Danube (Bevan and Phillott, 1873, pp. 137, 157-158). The author judged the Hereford scores again in v1.9. Not yet compared with Westrem.                                                                                                         |
| A3               | open     | Text corrected in v1.10 (KAN-563): about 200 names, German foremost, with the Romanians under two labels (_The History of Cartography_, vol. 3, p. 1829). The author accepted the verdict and approved the wording on 27 December 2026. No score changed.                                                            |
| B1               | open     | Done in v1.7 (KAN-564): VACAT is unrepresented space with a named cause, and RASVRA only an erasure that is shown (ledger rows C001, C014, C015). On 22 December 2026 the author approved six causes, lowered Peutinger and the Charta to RASVRA 0, and left four causes and four citations open, as the essay says. |
| B2               | changed  | Done in v1.4 (KAN-565). The section comparisons print their scores from 0 to 5, on screen and to screen readers.                                                                                                                                                                                                     |
| B3               | open     | Done in v1.4 (KAN-565) with the wording approved on 17 December 2026: a 2.5 anchor for every Seal and Reading. The VACAT anchor was written for the new definition in B1.                                                                                                                                            |
| B4, B5, B6       | open     | Done in v1.6 (KAN-566): a worked example of the two instruments, what the signs borrow from the Leiden conventions, and why these thirteen maps.                                                                                                                                                                     |
| B7               | open     | Done in v1.6 (KAN-566): the thesis says "most maps", and names the exceptions (ledger row C011).                                                                                                                                                                                                                     |
| B8               | open     | Done in v1.7 (KAN-564): Ortelius scores RASVRA 0, and the absent present is a VACAT with cause `outside_frame` (ledger rows C010, C012).                                                                                                                                                                             |
| C1 to C6, C8, C9 | open     | Done in v1.6 (KAN-566): the reading path, from the abstract to the closing synthesis.                                                                                                                                                                                                                                |
| C7               | changed  | Does not arise. These strata are not marked up as headings here.                                                                                                                                                                                                                                                     |

The register here is a copy from before the last revision work. The author's later
approvals are in the [change ledger](reviews/trench-a-v2/change-ledger.md), copied from the
frozen repository's unmerged branch `claude/tender-sagan-mx9adp` (commit `4c5b3e2`). Check
that ledger before treating an item as undecided.

**Approved there and not applied here:** rows C005 and C006 (A7, the Charta's sheet count,
its Austrian survey and its coverage) and C007 to C009 (A10, WGS84, Stereo 70 and
Sentinel-2). The author approved the wording on 17 December 2026 with the sources unread,
so the essay keeps its older text until someone reads them (KAN-563). C013, the band for
1916 to 1989, is in the essay.

The [lead sheets](reviews/trench-a-v2/README.md) say, for each of A2 to A10, what to read and
what would close the item.

The remaining items have not been compared. The reviewers' factual claims are
leads: change the essay only once someone has read the source.

## Changing these documents

This folder is now the working copy, so edit it directly. Correct a rule in the one
document that defines it, and say why in the pull request. The amendment procedure
in the constitution (a decision record, a version number, an analysis pass) is not
required here.
