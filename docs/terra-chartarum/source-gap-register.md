# Source-gap register contract

A source gap is something a programme needed to find, read, identify or clear and
has not. KAN-507 makes the register worked out in
[`data/antarctica/source-gaps.csv`](../../data/antarctica/source-gaps.csv) the
shared pattern. A programme that needs to track missing sources adds a register
in this shape. It does not design another one.

The rule lives in
[`scripts/lib/source_gaps.py`](../../scripts/lib/source_gaps.py), and each
programme's own validator calls it.

## Columns

One CSV per programme, at `data/<programme>/source-gaps.csv`, starting with these
nine columns in this order. A programme may append its own columns after them,
such as a repository or a shelfmark.

| Column           | Holds                                                                                                                       | Set by    |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | --------- |
| `gap_id`         | Stable slug with the programme's prefix, such as `ant-gap-`. Never reused.                                                  | Programme |
| `act`            | The section of the work the gap affects. The name comes from Antarctica; another programme supplies its own section values. | Programme |
| `cluster`        | Optional grouping, free text.                                                                                               | Programme |
| `kind`           | What sort of thing is missing. See below.                                                                                   | Shared    |
| `blocks`         | What cannot proceed: Jira keys and claim ids, separated by a vertical bar. At least one.                                    | Shared    |
| `statement`      | What is not known, as a plain sentence.                                                                                     | Shared    |
| `why_it_matters` | What the work would get wrong if the gap were ignored.                                                                      | Shared    |
| `next_action`    | What would close it. On a closed row, how it was closed and what limits remain.                                             | Shared    |
| `status`         | `open`, `in_progress` or `closed`.                                                                                          | Shared    |

## Kinds

| Kind                  | Use when                                                                              |
| --------------------- | ------------------------------------------------------------------------------------- |
| `object_identity`     | It is not established which object, plate or document is meant.                       |
| `edition_state`       | The object is known, but not which edition, issue, state or impression.               |
| `missing_copy`        | The object is known, but no copy that can be consulted has been found.                |
| `archival_loss`       | The record is known or believed to be destroyed or dispersed. Searching may not help. |
| `retrieval_failure`   | The source is located, but could not be opened.                                       |
| `locator`             | The source is held, but the page, folio or entry is not.                              |
| `translation`         | The text is held, but has not been read in its language.                              |
| `scholarly_authority` | The specialist work that would control the claim has not been consulted.              |
| `rights`              | The object is known, but its terms of use are not.                                    |

`missing_copy` and `archival_loss` were added by KAN-507 for Coronelli and the
échelles. No row uses them yet. Adding a kind is an editorial decision: change
`KINDS` and this table together.

## Closing a gap

Keep the row. A closed gap is a finding, and its `next_action` says what settled
it. A gap can also be closed by declaration, when the work decides to proceed
without the source; the row then states what the claim no longer rests on.

An `archival_loss` closes that way or not at all. No core claim may depend on the
lost record alone.

## Who uses it

| Programme                                | State  | Where its gaps go                                                                                                                                   |
| ---------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| TERRA INCOGNITA                          | Active | `data/antarctica/source-gaps.csv`, prefix `ant-gap-`                                                                                                |
| The Pole as Compilation (KAN-443)        | Parked | The same file, `cluster` `coronelli`. It reuses the KAN-422 corpus and may not keep a parallel authority, so a missing copy is a row there.         |
| Privileges at the Water's Edge (KAN-441) | Parked | Its own `data/echelles/source-gaps.csv`, prefix `edl-gap-`, created when KAN-463 restarts. The loss of the early consular archive is its first row. |

## Adding a register

1. Add the directory and prefix to `REGISTERS` in `scripts/lib/source_gaps.py`.
2. Create `data/<programme>/source-gaps.csv` with the nine columns.
3. Call `validate_register` from the programme's `validate.py`, passing its
   section vocabulary and claim ids. `validate_gaps` in
   `scripts/antarctica/validate.py` is the example.

CI runs `python3 -m pytest scripts/lib -q`, which fails if a CSV with "gap" in its
name appears under `data/` outside a registered programme. Compiled copies under
`release/` are ignored.
