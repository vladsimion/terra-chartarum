#!/usr/bin/env python3
"""Extract the Roman Dacia road segments from the Itiner-e static dataset.

    python3 scripts/dacia/import_itinere.py <itinere_roads.geojson>

The 78 MB source is not kept in the repository. Download it from
https://zenodo.org/records/17122148 (version 1.3, CC BY 4.0); this script checks
it against the checksum Zenodo publishes, then copies out only the segments that
`via_segment_ids` in data/dacia/gis/roman-dacia.csv names.

Two things about the source matter here. It publishes no stable segment id in the
GeoJSON, so a segment is named by its zero-based position in the file - which is
why the checksum is a refusal and not a warning. And its coordinates are World
Mercator metres (EPSG:3395), not degrees, so they are converted to WGS 84.

Standard library only, and timestamp-free: the same input gives the same bytes.
"""

from __future__ import annotations

import csv
import hashlib
import json
import math
import sys
from pathlib import Path

GIS = Path(__file__).resolve().parents[2] / "data" / "dacia" / "gis"
SOURCE_MD5 = "1316a6aa975b5e3db2e3c9e90fb3714b"
COMPILED_ON = "2027-01-02"

# WGS 84 ellipsoid.
SEMI_MAJOR = 6378137.0
FLATTENING = 1 / 298.257223563
ECCENTRICITY = math.sqrt(FLATTENING * (2 - FLATTENING))


def to_wgs84(x: float, y: float) -> list[float]:
    """Inverse ellipsoidal Mercator (EPSG:3395), rounded to about a metre."""
    t = math.exp(-y / SEMI_MAJOR)
    phi = math.pi / 2 - 2 * math.atan(t)
    for _ in range(8):
        s = ECCENTRICITY * math.sin(phi)
        phi = math.pi / 2 - 2 * math.atan(t * ((1 - s) / (1 + s)) ** (ECCENTRICITY / 2))
    return [round(math.degrees(x / SEMI_MAJOR), 5), round(math.degrees(phi), 5)]


def segment(index: int, feature: dict) -> dict:
    geometry = feature["geometry"]
    lines = geometry["coordinates"]
    if geometry["type"] == "LineString":
        lines = [lines]
    if len(lines) != 1:
        raise SystemExit(f"segment {index} has {len(lines)} parts; expected one")
    coordinates: list[list[float]] = []
    for x, y, *_ in lines[0]:
        position = to_wgs84(x, y)
        if not coordinates or coordinates[-1] != position:
            coordinates.append(position)
    source = feature["properties"]
    return {
        "type": "Feature",
        "id": f"itn-{index}",
        "geometry": {"type": "LineString", "coordinates": coordinates},
        "properties": {
            "name": source["Name"],
            "road_type": source["Type"],
            "certainty": source["Segment_s"].lower(),
            "bibliography": source["Bibliograp"],
            "itinerary": source["Itinerary"] or "",
            "digitised_by": source["Citation"],
            "length_m": round(source["Shape_Leng"]),
        },
    }


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    raw = Path(sys.argv[1]).read_bytes()
    digest = hashlib.md5(raw, usedforsecurity=False).hexdigest()
    if digest != SOURCE_MD5:
        raise SystemExit(f"not Itiner-e static version 1.3: md5 {digest}, expected {SOURCE_MD5}")
    features = json.loads(raw)["features"]

    wanted: set[int] = set()
    with (GIS / "roman-dacia.csv").open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            for name in filter(None, row["via_segment_ids"].split("|")):
                wanted.add(int(name.removeprefix("itn-")))

    payload = {
        "type": "FeatureCollection",
        "name": "roman-dacia-roads",
        "metadata": {
            "schemaVersion": 1,
            "version": "roman-dacia-roads-1.0",
            "ticket": "KAN-341",
            "compiledOn": COMPILED_ON,
            "crs": "EPSG:4326",
            "geometryProvenance": "scholarly_reconstruction",
            "surveyedGeometry": False,
            "justification": (
                "Road courses as digitised by the Itiner-e project. Most segments are "
                "conjectured: they follow a line its authors judged plausible between known "
                "remains, milestones and stations, not a road surveyed on the ground."
            ),
            "source": {
                "title": (
                    "A High-Resolution Dataset of Roads of the Roman Empire: "
                    "Itiner-e static version 2024"
                ),
                "version": "1.3",
                "doi": "10.5281/zenodo.17122148",
                "url": "https://zenodo.org/records/17122148",
                "article": "10.1038/s41597-025-06140-z",
                "licence": "CC-BY-4.0",
                "file": "itinere_roads.geojson",
                "md5": SOURCE_MD5,
                "changes": (
                    "Segments for six roads extracted; reprojected from EPSG:3395 to "
                    "EPSG:4326; coordinates rounded to five decimal places; attributes renamed."
                ),
            },
        },
        "features": [segment(index, features[index]) for index in sorted(wanted)],
    }
    out = GIS / "roman-dacia-roads.geojson"
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{out.name}: {len(wanted)} segments")


if __name__ == "__main__":
    main()
