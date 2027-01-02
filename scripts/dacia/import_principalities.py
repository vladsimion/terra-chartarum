#!/usr/bin/env python3
"""Cut the principality outlines from open data (KAN-342).

    python3 scripts/dacia/import_principalities.py FOLDER

FOLDER holds four downloads. They are not committed:

  ohm.json          OpenHistoricalMap, from overpass-api.openhistoricalmap.org:
                    [out:json];relation(id:RELATIONS)->.r;.r out geom;way(r.r);out tags;
                    with the ids in RELATIONS below
  rivers.geojson    Natural Earth ne_10m_rivers_lake_centerlines
  europe.geojson    Natural Earth ne_10m_rivers_europe
  coast.geojson     Natural Earth ne_10m_coastline

Needs shapely. Nothing in the normal build imports this file.

Every border is built once, as a section, and the territories are the faces
between sections. Two neighbours therefore share one line exactly, with no
overlap and no gap.

OpenHistoricalMap is public domain by default, but it carries some features
copied from elsewhere. Three kinds of way are refused here, whatever their tags:
rivers and streams (they look like OpenStreetMap's, which is ODbL), ways that
name a modern-border dataset as their source, and ways tagged with any licence
other than CC0. Rivers and coast come from Natural Earth instead.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from shapely import union_all
from shapely.geometry import LineString, MultiLineString, Point, box, mapping, shape
from shapely.geometry.polygon import orient
from shapely.ops import polygonize, substring, unary_union

OUT = Path(__file__).resolve().parents[2] / "data" / "dacia" / "gis" / "principalities.geojson"

WALLACHIA, MOLDAVIA, MOLDAVIA_1856, BESSARABIA, BUKOVINA, TRANSYLVANIA = (
    2929117, 2694163, 2746689, 2694153, 2746380, 2983126,
)
RELATIONS = (WALLACHIA, MOLDAVIA, MOLDAVIA_1856, BESSARABIA, BUKOVINA, TRANSYLVANIA)
SOUTH_BESSARABIA_WAYS = {198638554, 198592674}
MODERN_SOURCES = ("LSIB", "Large Scale International Boundaries", "EU shapefile")
# About 1 km: finer than any claim this layer makes.
TOLERANCE = 0.01
# Lines are noded on the grid they are published on, so rounding cannot cross them.
GRID = 0.0001

# Hand-drawn: the Upper Trajan Wall from the Yalpug to the Botna, then down the
# Botna by Căinari and Căușeni to the Dniester. Only the river end is sourced.
BUDJAK_NORTH = [(28.68, 46.45), (28.85, 46.52), (29.06, 46.69), (29.41, 46.64), (29.62, 46.80)]

# A point inside each face, to say which territory it is.
UNITS = {
    "wallachia-east": (26.0, 44.5),
    "oltenia": (23.8, 44.6),
    "moldavia-west": (27.2, 46.9),
    "bukovina": (25.7, 47.9),
    "bessarabia-north": (28.3, 47.6),
    "bessarabia-tigheci": (28.45, 46.2),
    "budjak-north": (29.5, 46.3),
    "budjak-south": (29.1, 45.6),
    "transylvania": (24.5, 46.5),
}
SOUTH = {"bessarabia-tigheci", "budjak-south"}
BUDJAK = {"budjak-north", "budjak-south"}
BESSARABIA_ALL = {name for name in UNITS if name.startswith(("bessarabia", "budjak"))}
NORTH = BESSARABIA_ALL - SOUTH

PHASES = {
    "pp-wallachia-1526": {"wallachia-east", "oltenia"},
    "pp-wallachia-1718": {"wallachia-east"},
    "pp-wallachia-1739": {"wallachia-east", "oltenia"},
    "pp-oltenia-1718": {"oltenia"},
    "pp-moldavia-1526": {"moldavia-west", "bukovina"} | BESSARABIA_ALL,
    "pp-moldavia-1538": {"moldavia-west", "bukovina"} | (BESSARABIA_ALL - BUDJAK),
    "pp-moldavia-1775": {"moldavia-west"} | (BESSARABIA_ALL - BUDJAK),
    "pp-moldavia-1812": {"moldavia-west"},
    "pp-moldavia-1856": {"moldavia-west"} | SOUTH,
    "pp-budjak-1538": BUDJAK,
    "pp-bukovina-1775": {"bukovina"},
    "pp-bessarabia-1812": BESSARABIA_ALL,
    "pp-bessarabia-1856": NORTH,
    "pp-transylvania-1526": {"transylvania"},
    "pp-transylvania-1541": {"transylvania"},
    "pp-transylvania-1699": {"transylvania"},
}


def distance(a, b) -> float:
    """Kilometres, near enough at this latitude."""
    return math.hypot((a[0] - b[0]) * 77, (a[1] - b[1]) * 111)


def chain(pieces: list[list[tuple]], start: tuple, label: str) -> list[tuple]:
    """Order pieces end to end from `start`, joining any gap with a straight line."""
    left = [list(piece) for piece in pieces]
    out = [start]
    while left:
        best = min(
            ((distance(out[-1], piece[end]), i, end) for i, piece in enumerate(left) for end in (0, -1)),
        )
        gap, i, end = best
        piece = left.pop(i)
        if gap > 2:
            print(f"  {label}: {gap:.0f} km joined straight near {out[-1][0]:.2f}, {out[-1][1]:.2f}")
        out += piece if end == 0 else piece[::-1]
    return out[1:]


def lines(path: Path, name: str | None, window: tuple) -> list[list[tuple]]:
    """Natural Earth lines with this name, clipped to a window."""
    area, out = box(*window), []
    for feature in json.loads(path.read_text(encoding="utf-8"))["features"]:
        if not feature["geometry"] or (name and feature["properties"].get("name") != name):
            continue
        cut = shape(feature["geometry"]).intersection(area)
        parts = cut.geoms if hasattr(cut, "geoms") else [cut]
        out += [list(part.coords) for part in parts if part.geom_type == "LineString" and part.length]
    return out


def between(line: LineString, a: tuple, b: tuple) -> LineString:
    return substring(line, *sorted((line.project(Point(a)), line.project(Point(b)))))


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    folder = Path(sys.argv[1])
    elements = json.loads((folder / "ohm.json").read_text(encoding="utf-8"))["elements"]
    tags = {e["id"]: e.get("tags", {}) for e in elements if e["type"] == "way"}
    ways, members = {}, {}
    for relation in elements:
        if relation["type"] != "relation" or relation["id"] not in RELATIONS:
            continue
        kept = members.setdefault(relation["id"], set())
        for member in relation["members"]:
            tag = tags.get(member["ref"], {})
            modern = tag.get("featurecla") == "Admin-1 boundary" or any(
                name in tag.get("source", "") for name in MODERN_SOURCES
            )
            if member["type"] != "way" or "waterway" in tag or modern:
                continue
            if tag.get("license", "CC0") not in {"CC0", "CC0-1.0"}:
                continue
            ways[member["ref"]] = [(p["lon"], p["lat"]) for p in member["geometry"]]
            kept.add(member["ref"])
    if set(members) != set(RELATIONS):
        raise SystemExit("ohm.json does not hold every relation")
    w, m, b, u, t = (members[i] for i in (WALLACHIA, MOLDAVIA, BESSARABIA, BUKOVINA, TRANSYLVANIA))

    def section(ids: set, start: tuple, label: str) -> LineString:
        return LineString(chain([ways[i] for i in sorted(ids)], start, label))

    rivers, europe = folder / "rivers.geojson", folder / "europe.geojson"
    danube = LineString(chain(lines(rivers, "Danube", (22.2, 43.5, 28.8, 45.6)), (22.2, 44.7), "Danube"))
    chilia = LineString(chain(lines(rivers, "Bratul Chillia", (28.6, 45, 29.9, 45.6)), (28.7, 45.3), "Chilia"))
    prut = LineString(chain(lines(rivers, "Prut", (26.2, 45.4, 28.4, 48.4)), (26.3, 48.2), "Prut"))
    dniester = LineString(chain(lines(rivers, "Dniester", (25.9, 46, 30.6, 48.8)), (25.9, 48.6), "Dniester"))
    olt = LineString(chain(lines(rivers, "Olt", (24.1, 43.6, 24.7, 45.7)), (24.3, 45.6), "Olt"))
    yalpug = next(
        part for part in lines(europe, None, (28.5, 45.69, 28.75, 46.7)) if part[0][1] > 46.5 or part[-1][1] > 46.5
    )
    yalpug = yalpug if yalpug[0][1] > yalpug[-1][1] else yalpug[::-1]
    coast = unary_union([LineString(c) for c in lines(folder / "coast.geojson", None, (29.4, 45.1, 31, 46.6))])

    sections = {
        "danube": danube,
        "chilia": chilia,
        "prut": prut,
        "dniester": dniester,
        "olt": olt,
        "coast": coast,
        # The rest of this set is the braided Danube at Brăila, which comes from Natural Earth.
        "wallachia-banat": section(
            {i for i in w - m - t if ways[i][0][0] < 23}, (22.47, 44.71), "Wallachia-Banat"
        ),
        "wallachia-transylvania": section(w & t, (22.68, 45.25), "Wallachia-Transylvania"),
        "wallachia-moldavia": section(w & m, (26.42, 45.77), "Wallachia-Moldavia"),
        "moldavia-transylvania": section((m & t) - w - u, (26.42, 45.77), "Moldavia-Transylvania"),
        "moldavia-bukovina": section(m & u, (25.20, 47.20), "Moldavia-Bukovina"),
        "moldavia-bessarabia": section((m & b) - u, (26.27, 48.21), "Moldavia-Bessarabia"),
        "bukovina-bessarabia": section(u & b, (26.27, 48.21), "Bukovina-Bessarabia"),
        # OpenHistoricalMap follows streams over the last 13 km to the Máramaros
        # corner; those are refused above, so the corner is reached straight.
        "bukovina-transylvania": LineString([
            *section(u & t, (25.20, 47.20), "Bukovina-Transylvania").coords, (25.05, 47.56),
        ]),
        "bukovina-north": section(u - m - b - t, (26.06, 48.57), "Bukovina north and west"),
        "transylvania-west": section(t - w - m - u, (22.68, 45.25), "Transylvania west"),
        "south-bessarabia": section(SOUTH_BESSARABIA_WAYS, (30.20, 45.81), "Southern Bessarabia"),
        "budjak": LineString([(28.70, 45.30), (28.61, 45.50), *[
            p for p in reversed(yalpug) if p[1] < 46.44
        ], *BUDJAK_NORTH]),
    }

    # Simplify first and join ends second, so neighbours still share one line.
    sections = {name: line.simplify(TOLERANCE) for name, line in sections.items()}
    joined, network = [], unary_union(list(sections.values()))
    for name, line in sections.items():
        others = unary_union([other for key, other in sections.items() if key != name])
        parts = line.geoms if isinstance(line, MultiLineString) else [line]
        for part in parts:
            for end in (part.coords[0], part.coords[-1]):
                near = others.interpolate(others.project(Point(end))) if others.geom_type == "LineString" else min(
                    (g.interpolate(g.project(Point(end))) for g in others.geoms),
                    key=lambda p: distance(p.coords[0], end),
                )
                gap = distance(near.coords[0], end)
                if 0 < gap < 16:
                    # Overshoot a little, so the joint is a crossing and not a near miss.
                    x, y = near.coords[0]
                    joined.append(LineString([end, (x + (x - end[0]) * 1e-3, y + (y - end[1]) * 1e-3)]))
    faces = list(polygonize(union_all([network, *joined], grid_size=GRID)))

    units = {name: [] for name in UNITS}
    for name, point in UNITS.items():
        holding = [face for face in faces if face.contains(Point(point))]
        if len(holding) != 1:
            raise SystemExit(f"{name}: {len(holding)} faces hold its point")
        units[name] = holding[0]
    largest = {face.wkb for face in units.values()}
    if len(largest) != len(units):
        shared = [n for n in units if sum(units[n].equals(other) for other in units.values()) > 1]
        raise SystemExit(f"{shared} fell into one face: a border section does not close")
    for face in faces:
        if face.wkb not in largest:
            # A sliver where two sections run side by side joins its longest neighbour.
            touching = max(units, key=lambda n: face.boundary.intersection(units[n].boundary).length)
            size = face.area * 77 * 111
            if face.boundary.intersection(units[touching].boundary).length and size < 400:
                units[touching] = union_all([units[touching], face], grid_size=GRID)
            elif size >= 20:
                print(f"  left out a face of {size:.0f} sq km near {face.representative_point().wkt}")

    features = []
    for phase, names in sorted(PHASES.items()):
        outline = union_all([units[name] for name in names], grid_size=GRID)
        if outline.geom_type != "Polygon":
            outline = max(outline.geoms, key=lambda g: g.area)
        ring = [[round(x, 4), round(y, 4)] for x, y in orient(outline).exterior.coords]
        if not shape({"type": "Polygon", "coordinates": [ring]}).is_valid:
            raise SystemExit(f"{phase}: the outline crosses itself")
        print(f"  {phase}: {outline.area * 77 * 111:,.0f} sq km, {len(ring)} points")
        features.append({
            "type": "Feature",
            "id": phase,
            "properties": {"units": sorted(names)},
            "geometry": mapping(shape({"type": "Polygon", "coordinates": [ring]})),
        })
    previous = json.loads(OUT.read_text(encoding="utf-8"))
    previous["features"] = features
    OUT.write_text(json.dumps(previous, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{OUT.name}: {len(features)} phases")


if __name__ == "__main__":
    main()
