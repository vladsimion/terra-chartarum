#!/usr/bin/env python3
"""Validate the Danube lands research tables (KAN-554, KAN-558, KAN-559, KAN-595, KAN-596).

Five held datasets ported from the archived terra-chartarum-next, with the
rules its build enforced on them:

  residence-intervals   one prince at one princely seat, bounded by charters
  vlach-mentions        passages that place the Vlachs, or Romance speech
  hydronym-*            dated forms of river names, and scholars' derivations
  corridors             schematic lines joining named places, not road courses
  editions, edition-*   printed books: where made, where kept, who printed them

`docs/danube-lands/README.md` explains the model. The rules exist so that a row
can never say more than the evidence filed against it.

Standard library only, so the gate runs on a bare python3. Every path resolves
through DATA and CND_PLACES, which the tests repoint at private copies.
"""

from __future__ import annotations

import calendar
import csv
import json
import re
import sys
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DATA = REPO / "data" / "danube-lands"
# Places the Corpus Nominum Daciae already holds are referenced, never copied.
CND_PLACES = REPO / "data" / "dacia" / "places.csv"

# file -> (id column, id pattern, columns that may never be blank)
TABLES = {
    "sources": ("source_id", r"src-[a-z0-9]+(?:-[a-z0-9]+)*", ("origin_id", "short_title", "title", "year")),
    "places": ("place_id", r"plc-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names", "place_type", "location_status")),
    "princes": ("prince_id", r"prs-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names")),
    "printers": ("printer_id", r"prs-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names")),
    "editions": ("edition_id", r"bibliography_entry-\d{6}", ("title", "short_title", "language", "date", "survival")),
    "edition-places": ("link_id", r"ep-\d{4}", ("edition_id", "place_id", "role", "basis", "confidence", "evidence")),
    "edition-people": ("link_id", r"eh-\d{4}", ("edition_id", "printer_id", "role", "basis", "confidence", "evidence")),
    "evidence": ("evidence_id", r"evidence-\d{6}", ("target_id", "source_id", "evidence_type", "date", "locator", "locator_state", "confidence", "title")),
    "residence-intervals": ("interval_id", r"ri-\d{4}", ("place_id", "prince_id", "valid_from", "valid_to", "confidence", "reconstruction")),
    "vlach-mentions": ("mention_id", r"vm-\d{4}", ("kind", "place_id", "valid_from", "valid_to", "confidence", "contested")),
    "hydronym-forms": ("form_id", r"hf-\d{4}", ("river_id", "source_id", "form", "form_language", "valid_from", "valid_to", "locator", "locator_state", "confidence", "contested")),
    "hydronym-derivations": ("derivation_id", r"hd-\d{4}", ("river_id", "path")),
}

# The scale these rows were graded on. It is not the shared high/medium/low, and
# docs/handbook/README.md says not to convert between them: the criteria differ.
CONFIDENCE = ("secure", "probable", "possible", "conjectural", "unsupported", "unknown")
VOCABULARIES = {
    "confidence": set(CONFIDENCE),
    "evidence_type": {"archival", "textual"},
    "locator_state": {"pending", "verified"},
    "proposed_by": {"ai", "human"},
    "kind": {"ethnonym", "speech"},
    "path": {"direct", "via_slavic", "via_hungarian", "other"},
    "place_type": {"settlement", "locality", "region", "river"},
    "location_status": {"located", "unlocated"},
    "reconstruction": {"yes", "no"},
    "contested": {"yes", "no"},
    "role": {"produced_at", "held_at", "printer"},
    "basis": {"stated", "attributed"},
    "survival": {"surviving", "none_known", "unknown"},
}

# The part of EDTF these tables use: a year, month or day, optionally approximate.
EDTF = re.compile(r"^(-?\d{4})(?:-(\d{2})(?:-(\d{2}))?)?~?$")
CENTURY = 100

Row = dict[str, str]
Point = tuple[int, int, int]


def span(value: str) -> tuple[Point, Point] | None:
    """The first and last day an EDTF value covers, or None when it is not one.

    Astronomical years: -0439 is 440 BC. Points are plain tuples because
    datetime.date has no years before 1.
    """
    match = EDTF.match(value)
    if not match:
        return None
    year, month, day = int(match[1]), match[2], match[3]
    if month is None:
        return (year, 1, 1), (year, 12, 31)
    if not 1 <= int(month) <= 12:
        return None
    # The Julian and Gregorian calendars differ on century leap years; a charter
    # dated 29 February 1500 is real, so every fourth year is allowed one.
    last = 29 if int(month) == 2 and year % 4 == 0 else calendar.monthrange(2001, int(month))[1]
    if day is None:
        return (year, int(month), 1), (year, int(month), last)
    if not 1 <= int(day) <= last:
        return None
    return (year, int(month), int(day)), (year, int(month), int(day))


def at_most(confidence: str, cap: str) -> bool:
    return CONFIDENCE.index(confidence) >= CONFIDENCE.index(cap)


def load(errors: list[str]) -> dict[str, dict[str, Row]]:
    """Every table by id, holding only rows sound enough for the later rules."""
    tables: dict[str, dict[str, Row]] = {}
    for name, (key, pattern, required) in TABLES.items():
        rows: dict[str, Row] = {}
        tables[name] = rows
        path = DATA / f"{name}.csv"
        if not path.exists():
            errors.append(f"{name}: {path.name} is missing")
            continue
        with path.open(encoding="utf-8", newline="") as handle:
            reader = csv.DictReader(handle)
            absent = [column for column in (key, *required) if column not in (reader.fieldnames or [])]
            if absent:
                errors.append(f"{name}: missing column(s) {', '.join(absent)}")
                continue
            for line, raw in enumerate(reader, start=1):
                # An unquoted comma shifts every later cell in the row.
                if None in raw or None in raw.values():
                    errors.append(f"{name}[row {line}]: the row does not have one cell per column")
                    continue
                row = {column: value.strip() for column, value in raw.items()}
                label = f"{name}[{row[key] or f'row {line}'}]"
                if not re.fullmatch(pattern, row[key]):
                    errors.append(f"{label}: {key} does not match {pattern}")
                    continue
                if row[key] in rows:
                    errors.append(f"{label}: duplicate {key}")
                    continue
                before = len(errors)
                for column in required:
                    if not row[column]:
                        errors.append(f"{label}: {column} is required")
                for column, allowed in VOCABULARIES.items():
                    if row.get(column) and row[column] not in allowed:
                        errors.append(f"{label}: {column} '{row[column]}' is not in the vocabulary")
                for column in ("date", "valid_from", "valid_to"):
                    if row.get(column) and span(row[column]) is None:
                        errors.append(f"{label}: {column} '{row[column]}' is not an EDTF date")
                if len(errors) == before:
                    rows[row[key]] = row
    return tables


def cnd_places() -> dict[str, Row]:
    with CND_PLACES.open(encoding="utf-8", newline="") as handle:
        return {row["place_id"]: row for row in csv.DictReader(handle)}


def check_places(errors: list[str], places: dict[str, Row], cnd: dict[str, Row]) -> None:
    for place_id, row in places.items():
        label = f"places[{place_id}]"
        if place_id in cnd:
            errors.append(f"{label}: already in data/dacia/places.csv; reference it, do not copy it")
        coordinates = [row["ref_lon"], row["ref_lat"], row["ref_geometry_provenance"]]
        if row["location_status"] == "unlocated":
            if any(coordinates):
                errors.append(f"{label}: an unlocated place has no coordinates or provenance")
            continue
        try:
            lon, lat = float(row["ref_lon"]), float(row["ref_lat"])
        except ValueError:
            errors.append(f"{label}: a located place needs ref_lon and ref_lat")
            continue
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            errors.append(f"{label}: coordinates are out of range")
        if not row["ref_geometry_provenance"]:
            errors.append(f"{label}: a located place needs ref_geometry_provenance")


def check_locators(errors: list[str], name: str, rows: dict[str, Row]) -> None:
    """`verified` means a named person read the page, so it has to say who and when."""
    for row_id, row in rows.items():
        if row["locator_state"] != "verified":
            continue
        try:
            date.fromisoformat(row["review_date"])
            dated = True
        except ValueError:
            dated = False
        if not row["reviewer"] or not dated:
            errors.append(f"{name}[{row_id}]: a verified locator needs a reviewer and an ISO review_date")


def check_order(errors: list[str], name: str, rows: dict[str, Row]) -> None:
    for row_id, row in rows.items():
        if span(row["valid_from"])[0] > span(row["valid_to"])[1]:
            errors.append(f"{name}[{row_id}]: valid_to is before valid_from")


def check_intervals(
    errors: list[str], rows: dict[str, Row], princes: dict[str, Row],
    places: dict[str, Row], evidence: dict[str, list[Row]],
) -> None:
    for row_id, row in rows.items():
        label = f"residence-intervals[{row_id}]"
        if row["prince_id"] not in princes:
            errors.append(f"{label}: unknown prince_id '{row['prince_id']}'")
        if places.get(row["place_id"], {}).get("location_status") != "located":
            errors.append(f"{label}: place_id '{row['place_id']}' is not a located place")

        filed = evidence.get(row_id, [])
        charters = sorted((e for e in filed if e["evidence_type"] == "archival"), key=lambda e: span(e["date"])[0])
        if not charters:
            errors.append(f"{label}: needs at least one charter (archival evidence) dated at the seat")
        elif row["reconstruction"] == "no":
            for column, charter in (("valid_from", charters[0]), ("valid_to", charters[-1])):
                if row[column] != charter["date"]:
                    errors.append(
                        f"{label}: {column} is {row[column]} but the bounding charter "
                        f"({charter['evidence_id']}) is dated {charter['date']}"
                    )
        # Charters share one chancery, so they are not independent of each other.
        if row["confidence"] == "secure":
            if len(charters) == len(filed):
                errors.append(f"{label}: charters alone allow at most probable")
            if row["valid_from"] == row["valid_to"]:
                errors.append(f"{label}: an interval of one day allows at most probable")


def check_mentions(errors: list[str], rows: dict[str, Row], places: dict[str, Row], evidence: dict[str, list[Row]]) -> None:
    for row_id, row in rows.items():
        label = f"vlach-mentions[{row_id}]"
        if row["place_id"] not in places:
            errors.append(f"{label}: unknown place_id '{row['place_id']}'")
        if bool(row["form"]) != bool(row["form_language"]):
            errors.append(f"{label}: form and form_language go together")

        passages = [e for e in evidence.get(row_id, []) if e["evidence_type"] == "textual"]
        if not passages:
            errors.append(f"{label}: needs at least one passage (textual evidence)")
            continue
        derived = {part for part in row["derived_evidence"].split("|") if part}
        for stray in sorted(derived - {e["evidence_id"] for e in passages}):
            errors.append(f"{label}: derived_evidence '{stray}' is not a passage of this mention")

        if row["contested"] == "yes" and not at_most(row["confidence"], "possible"):
            errors.append(f"{label}: a contested mention allows at most possible")
        reported = span(row["valid_to"])[1]
        late = all(span(e["date"])[0] > (reported[0] + CENTURY, *reported[1:]) for e in passages)
        if late and not at_most(row["confidence"], "possible"):
            errors.append(f"{label}: sources all written over a century later allow at most possible")
        if row["confidence"] == "secure":
            independent = {e["source_id"] for e in passages if e["evidence_id"] not in derived}
            if len(independent) < 2:
                errors.append(f"{label}: secure needs passages from two independent sources")
            if not any(e["locator_state"] == "verified" for e in passages):
                errors.append(f"{label}: secure needs a verified locator")


def check_hydronyms(
    errors: list[str], forms: dict[str, Row], derivations: dict[str, Row],
    sources: dict[str, Row], places: dict[str, Row], evidence: dict[str, list[Row]],
) -> None:
    for name, rows in (("hydronym-forms", forms), ("hydronym-derivations", derivations)):
        for row_id, row in rows.items():
            if places.get(row["river_id"], {}).get("place_type") != "river":
                errors.append(f"{name}[{row_id}]: river_id '{row['river_id']}' is not a river")
    for row_id, row in forms.items():
        label = f"hydronym-forms[{row_id}]"
        if row["source_id"] not in sources:
            errors.append(f"{label}: unknown source_id '{row['source_id']}'")
        if row["contested"] == "yes" and not at_most(row["confidence"], "possible"):
            errors.append(f"{label}: a contested identification allows at most possible")
        if row["confidence"] == "secure" and row["locator_state"] != "verified":
            errors.append(f"{label}: secure needs a verified locator")
    for row_id, row in derivations.items():
        label = f"hydronym-derivations[{row_id}]"
        if not any(e["evidence_type"] == "textual" for e in evidence.get(row_id, [])):
            errors.append(f"{label}: needs textual evidence citing the scholar who gives it")
        if row["path"] == "other" and not row["note"]:
            errors.append(f"{label}: path other needs a note")


def check_editions(errors: list[str], tables: dict[str, dict[str, Row]], places: dict[str, Row]) -> None:
    """A pin for a book has to say whether it was made there or is kept there."""
    editions, evidence = tables["editions"], tables["evidence"]
    produced: set[str] = set()
    for name, roles in (("edition-places", {"produced_at", "held_at"}), ("edition-people", {"printer"})):
        for link_id, row in tables[name].items():
            label = f"{name}[{link_id}]"
            if row["edition_id"] not in editions:
                errors.append(f"{label}: unknown edition_id '{row['edition_id']}'")
                continue
            if row["role"] not in roles:
                errors.append(f"{label}: role '{row['role']}' does not belong in this table")
            cited = [evidence.get(part) for part in row["evidence"].split("|")]
            if any(e is None or e["target_id"] != row["edition_id"] for e in cited):
                errors.append(f"{label}: evidence must be filed against {row['edition_id']}")
            elif row["confidence"] == "secure" and not any(e["locator_state"] == "verified" for e in cited):
                errors.append(f"{label}: secure needs a verified locator")

    for link_id, row in tables["edition-people"].items():
        if row["printer_id"] not in tables["printers"]:
            errors.append(f"edition-people[{link_id}]: unknown printer_id '{row['printer_id']}'")
    for link_id, row in tables["edition-places"].items():
        label = f"edition-places[{link_id}]"
        if places.get(row["place_id"], {}).get("location_status") != "located":
            errors.append(f"{label}: place_id '{row['place_id']}' is not a located place")
        if row["role"] == "produced_at":
            if row["edition_id"] in produced:
                errors.append(f"{label}: an edition has one produced_at; older attributions go in the notes")
            produced.add(row["edition_id"])
            if row["holder"] or row["shelfmark"]:
                errors.append(f"{label}: holder and shelfmark belong to held_at")
        elif row["role"] == "held_at":
            if not row["holder"] or not row["valid_from"]:
                errors.append(f"{label}: held_at needs a holder and a valid_from")
            if not row["valid_to"] and editions.get(row["edition_id"], {}).get("survival") == "none_known":
                errors.append(f"{label}: no copy is known to survive, so none can be held now")
        if row["valid_from"] and row["valid_to"] and span(row["valid_from"])[0] > span(row["valid_to"])[1]:
            errors.append(f"{label}: valid_to is before valid_from")


def load_corridors(errors: list[str]) -> dict[str, dict]:
    path = DATA / "corridors.geojson"
    try:
        features = json.loads(path.read_text(encoding="utf-8"))["features"]
    except (OSError, ValueError, KeyError, TypeError):
        errors.append(f"corridors: {path.name} is missing or is not a GeoJSON FeatureCollection")
        return {}
    corridors: dict[str, dict] = {}
    for line, feature in enumerate(features, start=1):
        properties = feature.get("properties") or {}
        corridor_id = str(properties.get("id", ""))
        label = f"corridors[{corridor_id or f'feature {line}'}]"
        if not re.fullmatch(r"cor-[a-z0-9]+(?:-[a-z0-9]+)*", corridor_id):
            errors.append(f"{label}: id does not match cor-<name>")
            continue
        if corridor_id in corridors:
            errors.append(f"{label}: duplicate id")
            continue
        blank = [name for name in ("name", "via", "note", "citation") if not properties.get(name)]
        if blank:
            errors.append(f"{label}: {', '.join(blank)} required")
        geometry = feature.get("geometry") or {}
        if geometry.get("type") != "LineString":
            errors.append(f"{label}: geometry must be a LineString")
        if blank or geometry.get("type") != "LineString":
            continue
        corridors[corridor_id] = feature
    return corridors


def check_corridors(
    errors: list[str], corridors: dict[str, dict], places: dict[str, Row], evidence: dict[str, list[Row]]
) -> None:
    """A corridor says that a connection ran this way, never where a road went."""
    located = {row["reference_name"]: row for row in places.values() if row["location_status"] == "located"}
    for corridor_id, feature in corridors.items():
        label = f"corridors[{corridor_id}]"
        properties, line = feature["properties"], feature["geometry"]["coordinates"]
        if properties.get("geometry_provenance") != "generalized_editorial":
            errors.append(f"{label}: geometry_provenance must be generalized_editorial")
        start, end = properties.get("valid_from"), properties.get("valid_to")
        if not (isinstance(start, int) and isinstance(end, int) and start <= end):
            errors.append(f"{label}: valid_from and valid_to must be years in order")
        if corridor_id not in evidence:
            for column, only in (("confidence", "low"), ("review_status", "candidate")):
                if properties.get(column) != only:
                    errors.append(f"{label}: without evidence, {column} must be {only}")
        # One point per named waypoint, so the line cannot pass for a traced road.
        waypoints = [name.strip() for name in properties["via"].split("|")]
        if len(waypoints) != len(line) or len(line) < 2:
            errors.append(f"{label}: {len(line)} points for {len(waypoints)} waypoints in via")
            continue
        for name, point in zip(waypoints, line):
            place = located.get(name)
            if place and list(point) != [float(place["ref_lon"]), float(place["ref_lat"])]:
                errors.append(f"{label}: {name} is not where {place['place_id']} places it")


def validate_inputs() -> tuple[list[str], dict[str, dict]]:
    errors: list[str] = []
    tables: dict[str, dict] = load(errors)
    tables["corridors"] = load_corridors(errors)
    # A broken row is left out of its table, so the joins below would report it
    # again as missing. Report the rows first, then the relations.
    if errors:
        return errors, tables

    cnd = cnd_places()
    places = {**cnd, **tables["places"]}
    targets = {
        row_id
        for name in ("residence-intervals", "vlach-mentions", "hydronym-derivations", "corridors", "editions")
        for row_id in tables[name]
    }
    by_target: dict[str, list[Row]] = {}
    for evidence_id, row in tables["evidence"].items():
        by_target.setdefault(row["target_id"], []).append(row)
        if row["target_id"] not in targets:
            errors.append(f"evidence[{evidence_id}]: unknown target_id '{row['target_id']}'")
        if row["source_id"] not in tables["sources"]:
            errors.append(f"evidence[{evidence_id}]: unknown source_id '{row['source_id']}'")

    check_places(errors, tables["places"], cnd)
    for name in ("evidence", "hydronym-forms"):
        check_locators(errors, name, tables[name])
    for name in ("residence-intervals", "vlach-mentions", "hydronym-forms"):
        check_order(errors, name, tables[name])
    check_intervals(errors, tables["residence-intervals"], tables["princes"], places, by_target)
    check_mentions(errors, tables["vlach-mentions"], places, by_target)
    check_hydronyms(
        errors, tables["hydronym-forms"], tables["hydronym-derivations"], tables["sources"], places, by_target
    )
    check_editions(errors, tables, places)
    check_corridors(errors, tables["corridors"], places, by_target)
    return errors, tables


def main() -> int:
    errors, tables = validate_inputs()
    if errors:
        for error in errors:
            print(f"ERROR {error}", file=sys.stderr)
        print(f"\nDanube lands validation failed: {len(errors)} error(s).", file=sys.stderr)
        return 1
    located = [*tables["evidence"].values(), *tables["hydronym-forms"].values()]
    pending = sum(row["locator_state"] == "pending" for row in located)
    print(
        "Danube lands validation passed: "
        + ", ".join(f"{len(rows)} {name}" for name, rows in tables.items())
        + f"; {pending} of {len(located)} locators still to be read by a person."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
