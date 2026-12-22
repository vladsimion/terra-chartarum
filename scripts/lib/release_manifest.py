"""The shared release-manifest generator and checker (KAN-508).

Four dataset releases each hashed their inputs and outputs with their own copy
of the same code, and none recorded credits, rights, review dates or known
limits. This module writes and checks the part every release manifest shares.
`docs/terra-chartarum/release-manifest.md` is the contract in prose.

Everything here is derived from the release's own tables, so a manifest cannot
claim a review or a clearance that no row records. There is no build date: the
same inputs must produce the same bytes.

Standard library only: programme validators run on a bare python3.
"""

from __future__ import annotations

import hashlib
import json
from collections import Counter
from collections.abc import Iterable, Mapping, Sequence
from pathlib import Path

COMPILER = "Terra Chartarum"
REVIEW_COLUMNS = ("review_state", "review_status")

# What every release manifest must carry. An empty `knownLimits` or `rights` is a
# statement and is allowed; a missing one is not.
REQUIRED = (
    "schemaVersion", "release", "licence", "counts", "credits", "rights",
    "reviews", "knownLimits", "inputs", "outputs",
)

Rows = Sequence[Mapping[str, str]]


def sha256_bytes(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


def canonical_json(payload: object) -> bytes:
    """Sorted keys, fixed indent, trailing newline. Byte-stable."""
    return (json.dumps(payload, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode("utf-8")


def known_limits(rows: Rows, id_column: str, closed: str) -> list[dict[str, str]]:
    """The rows of a gap or debt register that are still live, as manifest entries."""
    return [
        {"id": row[id_column], "statement": row["statement"]}
        for row in sorted(rows, key=lambda r: r[id_column])
        if row["status"] != closed
    ]


def _works(rows: Rows) -> list[dict[str, str | None]]:
    """Who made each source or object and where it is held. The id is the table's first column."""
    works = []
    for row in rows:
        id_column = next(iter(row))
        works.append(
            {"id": row[id_column], **{key: row[key] or None for key in ("title", "creator", "repository")}}
        )
    return sorted(works, key=lambda work: work["id"])


def _reviews(tables: Mapping[str, Rows]) -> dict[str, object]:
    reviews: dict[str, object] = {}
    for name, rows in tables.items():
        column = next((c for c in REVIEW_COLUMNS if rows and c in rows[0]), None)
        if column is None:
            continue
        dates = sorted(row["review_date"] for row in rows if row.get("review_date"))
        reviews[name] = {
            "byState": dict(Counter(row[column] for row in rows)),
            "firstReviewed": dates[0] if dates else None,
            "lastReviewed": dates[-1] if dates else None,
        }
    return reviews


def build(
    *,
    root: Path,
    schema_version: int,
    release: str,
    licence: str,
    tables: Mapping[str, Rows],
    rights: Mapping[str, str],
    limits: list[dict[str, str]],
    inputs: Iterable[Path],
    outputs: Mapping[Path, bytes],
    programme: Mapping[str, object],
) -> bytes:
    """Return the manifest's bytes.

    `rights` maps each source or object table to its rights column; those tables
    also supply the credited works, and need `title`, `creator` and `repository`. `programme` holds the fields only this
    programme records, and may not redefine a shared one.
    """
    if clash := sorted(set(programme) & set(REQUIRED)):
        raise ValueError(f"programme fields redefine shared ones: {', '.join(clash)}")
    return canonical_json({
        **programme,
        "schemaVersion": schema_version,
        "release": release,
        "licence": licence,
        "counts": {name: len(rows) for name, rows in tables.items()},
        "credits": {
            "compiledBy": COMPILER,
            "works": [work for name in rights for work in _works(tables[name])],
        },
        "rights": {
            name: dict(Counter(row[column] for row in tables[name])) for name, column in rights.items()
        },
        "reviews": _reviews(tables),
        "knownLimits": limits,
        "inputs": {
            path.relative_to(root).as_posix(): sha256_bytes(path.read_bytes()) for path in inputs
        },
        "outputs": {
            path.relative_to(root).as_posix(): {"sha256": sha256_bytes(payload), "bytes": len(payload)}
            for path, payload in outputs.items()
        },
    })


def check(
    errors: list[str], path: Path, *, root: Path, rebuild: str, label: str = "release"
) -> dict[str, object] | None:
    """Compare a manifest with the files on disk; return it for the programme's own rules.

    This catches a table edited but never rebuilt. Without it every other rule
    would pass against inputs the published assets no longer describe.
    """
    if not path.exists():
        errors.append(f"{label}: {path.name} is missing; run `{rebuild}`")
        return None
    manifest = json.loads(path.read_text(encoding="utf-8"))

    for field in REQUIRED:
        if field not in manifest:
            errors.append(f"{label}: the manifest does not record {field}; run `{rebuild}`")
    for field in ("licence", "inputs", "outputs"):
        if field in manifest and not manifest[field]:
            errors.append(f"{label}: the manifest's {field} is empty")

    for name, recorded in sorted(manifest.get("inputs", {}).items()):
        source = root / name
        if not source.exists():
            errors.append(f"{label}: input {name} is in the manifest but not on disk")
        elif sha256_bytes(source.read_bytes()) != recorded:
            errors.append(f"{label}: {name} has changed since the last build; run `{rebuild}`")

    for name, recorded in sorted(manifest.get("outputs", {}).items()):
        output = root / name
        if not output.exists():
            errors.append(f"{label}: output {name} is missing; run `{rebuild}`")
            continue
        payload = output.read_bytes()
        if sha256_bytes(payload) != recorded["sha256"] or len(payload) != recorded["bytes"]:
            errors.append(f"{label}: {name} does not match its recorded hash; run `{rebuild}`")
    return manifest
