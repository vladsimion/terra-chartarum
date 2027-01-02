#!/usr/bin/env python3
"""Refresh the frontier site names and positions from UNESCO's open data.

    curl -o whc1718.json 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D1718&limit=1'
    python3 scripts/dacia/import_limes.py whc1718.json

UNESCO supplies each component part's reference, name and position. Which
frontier line a part belongs to, whether it stands on that line and its order
along it are this project's reading, kept in data/dacia/gis/limes-sites.csv and
left alone here. A part that has vanished from the source is a refusal.

The source is CC BY-SA 4.0, so the table and both layers built from it are too.
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

TABLE = Path(__file__).resolve().parents[2] / "data" / "dacia" / "gis" / "limes-sites.csv"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    record = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["results"][0]
    parts = record["components_list"]
    if isinstance(parts, str):
        parts = json.loads(parts)
    by_ref = {part["ref"]: part for part in parts}

    with TABLE.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    changed = 0
    for row in rows:
        part = by_ref.get(row["unesco_ref"])
        if part is None:
            raise SystemExit(f"{row['unesco_ref']} is no longer in the source")
        fresh = {
            "name": " ".join(part["name"].split()),
            "lon": str(round(part["longitude"], 5)),
            "lat": str(round(part["latitude"], 5)),
        }
        changed += any(row[key] != value for key, value in fresh.items())
        row.update(fresh)
    with TABLE.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, list(rows[0]), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    print(f"{TABLE.name}: {len(rows)} sites of {len(parts)}; {changed} changed")


if __name__ == "__main__":
    main()
