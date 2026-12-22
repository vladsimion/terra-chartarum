"""The shared source-gap register: one shape and one rule for every programme (KAN-507).

A gap is something a programme needed to find, read, identify or clear and has
not. `data/antarctica/source-gaps.csv` worked the pattern out; this module is
that pattern lifted out of the Antarctic validator so the next programme calls
it instead of writing its own. `docs/terra-chartarum/source-gap-register.md` is
the contract in prose.

A programme owns its rows, its id prefix, its section vocabulary and the ids its
gaps may block. Everything else - columns, kinds, statuses, required prose - is
shared, and is defined here only.

Standard library only: programme validators run on a bare python3.
"""

from __future__ import annotations

import csv
import re
from collections.abc import Collection
from pathlib import Path

FILENAME = "source-gaps.csv"

# In file order. A programme may append its own columns after these, never
# rename, reorder or drop one.
COLUMNS = (
    "gap_id", "act", "cluster", "kind", "blocks",
    "statement", "why_it_matters", "next_action", "status",
)
REQUIRED = ("statement", "why_it_matters", "next_action", "blocks")

KINDS = {
    "object_identity", "rights", "locator", "edition_state", "translation",
    "retrieval_failure", "scholarly_authority", "missing_copy", "archival_loss",
}
STATUSES = {"open", "in_progress", "closed"}

# Every register in the repository, as directory under data/ -> gap_id prefix.
# Adopting the pattern starts with a line here.
REGISTERS = {"antarctica": "ant-gap-"}

SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
JIRA_KEY = re.compile(r"^KAN-\d+$")


def validate_register(
    errors: list[str], path: Path, *, prefix: str, sections: Collection[str], blockable: Collection[str]
) -> int:
    """Append every broken rule in the register at `path`; return how many gaps are `open`.

    `sections` is the programme's vocabulary for the `act` column. `blockable` is
    the set of record ids, normally claim ids, a gap may name besides a Jira key.
    """
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        header = tuple(reader.fieldnames or ())
        rows = list(reader)

    if header[: len(COLUMNS)] != COLUMNS:
        errors.append(f"source-gaps: the first columns must be {', '.join(COLUMNS)}")
        return 0

    seen: set[str] = set()
    open_gaps = 0
    for raw in rows:
        # An unquoted comma in the prose shifts every later cell. DictReader files
        # the overflow under None, and a short row's missing cells as None.
        malformed = None in raw or None in raw.values()
        row = {key: (raw[key] or "").strip() for key in COLUMNS}
        gap_id = row["gap_id"]
        label = f"source-gaps[{gap_id}]"
        if malformed:
            errors.append(f"{label}: the row does not have one cell per column")
            continue

        if not gap_id.startswith(prefix) or not SLUG.match(gap_id):
            errors.append(f"{label}: gap_id must be a {prefix} slug")
        if gap_id in seen:
            errors.append(f"{label}: duplicate gap_id")
        seen.add(gap_id)

        for field in REQUIRED:
            if not row[field]:
                errors.append(f"{label}: {field} is required")
        for field, vocabulary in (("act", sections), ("kind", KINDS)):
            if row[field] not in vocabulary:
                errors.append(f"{label}: {field} '{row[field]}' is not in the frozen vocabulary")
        if row["status"] not in STATUSES:
            errors.append(f"{label}: status '{row['status']}' is not recognised")
        if row["status"] == "open":
            open_gaps += 1

        for blocked in filter(None, (part.strip() for part in row["blocks"].split("|"))):
            if not (JIRA_KEY.match(blocked) or blocked in blockable):
                errors.append(f"{label}: blocks '{blocked}' is neither a Jira key nor a claim")
    return open_gaps


def unregistered(data: Path) -> list[str]:
    """Gap tables under `data` that sit outside the shared pattern.

    Compiled copies under `release/` are outputs of a register, not registers.
    """
    stray = []
    for path in sorted(data.rglob("*.csv")):
        relative = path.relative_to(data)
        if "gap" not in path.stem.lower() or "release" in relative.parts:
            continue
        if not (len(relative.parts) == 2 and path.name == FILENAME and relative.parts[0] in REGISTERS):
            stray.append(relative.as_posix())
    return stray
