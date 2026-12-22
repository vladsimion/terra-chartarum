# Release manifest contract

A dataset release carries one `manifest.json` that says what it holds, what it
was built from, whom to credit and what it cannot yet support. KAN-508 gives
every programme one generator for it,
[`scripts/lib/release_manifest.py`](../../scripts/lib/release_manifest.py).

## Shared fields

Every field comes from the release's own tables. A manifest cannot claim a
review or a clearance that no row records.

| Field           | Records                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion` | The version of the programme's data shape.                                                                                    |
| `release`       | The release's version, such as `ant-pilot-0.1`.                                                                               |
| `licence`       | The licence of the compiled records.                                                                                          |
| `counts`        | Rows in each table.                                                                                                           |
| `credits`       | The compiler, and each source or object with its title, creator and holding note.                                             |
| `rights`        | How many sources or objects sit at each rights status.                                                                        |
| `reviews`       | For each table with a review column, how many rows sit at each state, and the first and last review dates. No date is `null`. |
| `knownLimits`   | The live rows of the programme's gap or debt register.                                                                        |
| `inputs`        | SHA-256 of every file the release declares as an input.                                                                       |
| `outputs`       | SHA-256 and size of every file the build wrote.                                                                               |

An empty `knownLimits` states that no limit is on record. Leaving the field out
fails validation.

There is no build date. The same inputs must give the same bytes, and a date
would move every hash on every build.

A programme adds its own fields beside these, such as `openSourceGaps` or
`blockers`. It may not redefine a shared one.

## Who uses it

| Release         | Known limits come from                                          | Rebuild           |
| --------------- | --------------------------------------------------------------- | ----------------- |
| `ant-pilot-0.1` | `data/antarctica/source-gaps.csv`, every row not closed         | `make antarctica` |
| `cru-pilot-0.1` | `data/crusades/reference/verification-debt.csv`, every open row | `make crusades`   |
| `cnd-0.1`       | `data/dacia/reference/verification-debt.csv`, every open row    | `make dacia`      |
| `cnd-1.0-rc1`   | The same table, trenches A and C only, which are what it ships  | `make dacia`      |

Other manifests do a different job and stay as they are: the Hanseatic and
`public/geo` manifests, whose release ids are derived from their content and read
by the site; the pinned base data under `data/vmn`; the frozen Dacia ledgers; and
the essay manifests under `data/editorial`.

The Tabula, Coronelli and échelles programmes are parked. Each uses this
generator when it reaches its release gate.

## Adding a release

1. In the programme's `build.py`, call `release_manifest.build` with its tables,
   rights columns, known limits, inputs and outputs.
2. In its `validate.py`, call `release_manifest.check`, then apply the
   programme's own rules to the manifest it returns.
3. Write it to `data/<programme>/release/<version>/manifest.json`. CI checks every
   manifest at that path against this contract.

Rebuild after editing a table. The validator names any file that no longer
matches its manifest. Dacia's Parquet files also depend on the `pyarrow` version:
the committed ones were written by 26.0.1, and another version changes their
bytes without changing their content.
