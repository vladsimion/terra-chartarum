#!/usr/bin/env python3
"""Validate the Danube lands research tables (KAN-554, KAN-558, KAN-559, KAN-595, KAN-596, KAN-600).

Five held datasets ported from the archived terra-chartarum-next, with the
rules its build enforced on them, and one gathered since:

  residence-intervals   one prince at one princely seat, bounded by charters
  vlach-mentions        passages that place the Vlachs, or Romance speech
  hydronym-*            dated forms of river names, and scholars' derivations
  editions              where early printed books were made, and by whom
  corridors             schematic routes, each an ordered list of places
  settlement-records    candidate sites copied from the national archaeological record
  settlement-catalogue  sites copied from a printed catalogue, one row per site and phase

`docs/danube-lands/README.md` explains the model. The rules exist so that a row
can never say more than the evidence filed against it.

Standard library only, so the gate runs on a bare python3. Every path resolves
through DATA and CND_PLACES, which the tests repoint at private copies.
"""

from __future__ import annotations

import calendar
import csv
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
    "sources": ("source_id", r"src-[a-z0-9]+(?:-[a-z0-9]+)*", ("short_title", "title", "year")),
    "places": ("place_id", r"plc-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names", "place_type", "location_status")),
    "princes": ("prince_id", r"prs-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names")),
    "printers": ("printer_id", r"prs-[a-z0-9]+(?:-[a-z0-9]+)*", ("reference_name", "names")),
    "evidence": ("evidence_id", r"evidence-\d{6}", ("target_id", "source_id", "evidence_type", "locator", "locator_state", "confidence", "title")),
    "residence-intervals": ("interval_id", r"ri-\d{4}", ("place_id", "prince_id", "valid_from", "valid_to", "confidence", "reconstruction")),
    "vlach-mentions": ("mention_id", r"vm-\d{4}", ("kind", "place_id", "valid_from", "valid_to", "confidence", "contested")),
    "hydronym-forms": ("form_id", r"hf-\d{4}", ("river_id", "source_id", "form", "form_language", "valid_from", "valid_to", "locator", "locator_state", "confidence", "contested")),
    "hydronym-derivations": ("derivation_id", r"hd-\d{4}", ("river_id", "path")),
    "editions": ("edition_id", r"ed-[a-z0-9]+(?:-[a-z0-9]+)*", ("title", "language", "date", "survival", "produced_at", "produced_basis", "produced_confidence", "produced_evidence")),
    "corridors": ("corridor_id", r"cor-[a-z0-9]+(?:-[a-z0-9]+)*", ("name", "stops", "valid_from", "valid_to", "geometry_provenance", "geometry_confidence", "review_status", "citation")),
    "settlement-records": ("record_id", r"ran-\d+\.\d+", ("source_id", "title", "county", "region", "site_kind", "periods_source", "filed_275_620", "link", "read_on", "review_status")),
    "settlement-catalogue": ("record_id", r"[a-z]{3}-[a-z0-9]+", ("source_id", "locality", "county", "region", "method", "date_basis", "page", "read_on", "review_status")),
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
    "filed_275_620": {"yes", "no"},
    # Groups of modern counties, for sorting. They are not historical regions.
    "region": {"transylvania", "north-west", "banat-arad", "oltenia"},
    "survival": {"surviving", "none_known", "unknown"},
    # `stated`: the book itself says so. `attributed`: scholarship assigns it.
    "produced_basis": {"stated", "attributed"},
    "printer_basis": {"stated", "attributed"},
    "produced_confidence": set(CONFIDENCE),
    "printer_confidence": set(CONFIDENCE),
    # The only provenance a line through named stops can have. A traced or surveyed
    # course needs its own geometry, which this table does not hold.
    "geometry_provenance": {"generalized_editorial"},
    # The archived layer's own scale for how far to trust the drawn line.
    "geometry_confidence": {"high", "medium", "low"},
    "review_status": {"candidate", "reviewed"},
    # How a site is known. `not_stated` covers wording that does not say.
    "method": {"excavation", "fieldwalking", "chance", "not_stated"},
    "method_basis": {"stated", "inferred"},
    # `catalogue`: the years the whole catalogue covers. `entry`: the site's own
    # wording. `none`: the entry itself casts doubt on the date.
    "date_basis": {"catalogue", "entry", "none"},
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


def check_editions(
    errors: list[str], rows: dict[str, Row], printers: dict[str, Row],
    places: dict[str, Row], evidence: dict[str, list[Row]],
) -> None:
    for row_id, row in rows.items():
        label = f"editions[{row_id}]"
        if places.get(row["produced_at"], {}).get("location_status") != "located":
            errors.append(f"{label}: produced_at '{row['produced_at']}' is not a located place")

        printer = [row[c] for c in ("printer_id", "printer_basis", "printer_confidence", "printer_evidence")]
        if any(printer) and not all(printer):
            errors.append(f"{label}: a printer needs a basis, a confidence and evidence")
        elif row["printer_id"] and row["printer_id"] not in printers:
            errors.append(f"{label}: unknown printer_id '{row['printer_id']}'")

        filed = {e["evidence_id"]: e for e in evidence.get(row_id, [])}
        for claim in ("produced", "printer"):
            cited = [part for part in row[f"{claim}_evidence"].split("|") if part]
            for stray in sorted(set(cited) - set(filed)):
                errors.append(f"{label}: {claim}_evidence '{stray}' is not evidence for this edition")
            verified = any(filed[e]["locator_state"] == "verified" for e in cited if e in filed)
            if row[f"{claim}_confidence"] == "secure" and not verified:
                errors.append(f"{label}: secure {claim} needs a verified locator")


def check_corridors(errors: list[str], rows: dict[str, Row], places: dict[str, Row]) -> None:
    for row_id, row in rows.items():
        label = f"corridors[{row_id}]"
        stops = row["stops"].split("|")
        if len(stops) < 2 or len(set(stops)) < len(stops):
            errors.append(f"{label}: stops needs two or more places, each named once")
        for stop in stops:
            if places.get(stop, {}).get("location_status") != "located":
                errors.append(f"{label}: stop '{stop}' is not a located place")
        if row["geometry_confidence"] != "low":
            errors.append(f"{label}: a line through named stops allows only low geometry_confidence")


def check_settlement_records(errors: list[str], rows: dict[str, Row], sources: dict[str, Row]) -> None:
    for row_id, row in rows.items():
        label = f"settlement-records[{row_id}]"
        if row["source_id"] not in sources:
            errors.append(f"{label}: unknown source_id '{row['source_id']}'")
        # Years come only from a century the record itself names.
        if len({bool(row[column]) for column in ("century_wording", "valid_from", "valid_to")}) > 1:
            errors.append(f"{label}: century_wording, valid_from and valid_to go together")
        elif row["valid_from"] and span(row["valid_from"])[0] > span(row["valid_to"])[1]:
            errors.append(f"{label}: valid_to is before valid_from")
        if row["filed_275_620"] == "no" and not row["early_medieval_wording"] and not row["century_wording"]:
            errors.append(f"{label}: nothing in the row places it between 271 and 1200")


def check_settlement_catalogue(errors: list[str], rows: dict[str, Row], sources: dict[str, Row]) -> None:
    for row_id, row in rows.items():
        label = f"settlement-catalogue[{row_id}]"
        if row["source_id"] not in sources:
            errors.append(f"{label}: unknown source_id '{row['source_id']}'")
        if (row["method"] == "not_stated") == bool(row["method_basis"]):
            errors.append(f"{label}: method_basis goes with a known method, and only then")
        if (row["date_basis"] == "catalogue") == bool(row["dating_wording"]):
            errors.append(f"{label}: dating_wording goes with a date the entry itself gives, and only then")
        if (row["date_basis"] == "none") == bool(row["valid_from"]):
            errors.append(f"{label}: valid_from is blank only when date_basis is none")
        if row["valid_to"] and not row["valid_from"]:
            errors.append(f"{label}: valid_to needs valid_from")
        elif row["valid_to"] and span(row["valid_from"])[0] > span(row["valid_to"])[1]:
            errors.append(f"{label}: valid_to is before valid_from")
        # Only a person can move a row past candidate.
        if len({row["review_status"] == "reviewed", bool(row["checked_by"]), bool(row["checked_on"])}) > 1:
            errors.append(f"{label}: a reviewed row names who checked it and when, and only then")


def validate_inputs() -> tuple[list[str], dict[str, dict[str, Row]]]:
    errors: list[str] = []
    tables = load(errors)
    # A broken row is left out of its table, so the joins below would report it
    # again as missing. Report the rows first, then the relations.
    if errors:
        return errors, tables

    cnd = cnd_places()
    places = {**cnd, **tables["places"]}
    targets = {
        row_id
        for name in ("residence-intervals", "vlach-mentions", "hydronym-derivations", "editions", "corridors")
        for row_id in tables[name]
    }
    by_target: dict[str, list[Row]] = {}
    for evidence_id, row in tables["evidence"].items():
        if row["target_id"] not in targets:
            errors.append(f"evidence[{evidence_id}]: unknown target_id '{row['target_id']}'")
        if row["source_id"] not in tables["sources"]:
            errors.append(f"evidence[{evidence_id}]: unknown source_id '{row['source_id']}'")
        # The rules below compare these dates. An edition carries its own.
        if not row["date"] and row["target_id"] not in tables["editions"]:
            errors.append(f"evidence[{evidence_id}]: date is required")
            continue
        by_target.setdefault(row["target_id"], []).append(row)

    check_places(errors, tables["places"], cnd)
    for name in ("evidence", "hydronym-forms"):
        check_locators(errors, name, tables[name])
    for name in ("residence-intervals", "vlach-mentions", "hydronym-forms", "corridors"):
        check_order(errors, name, tables[name])
    check_intervals(errors, tables["residence-intervals"], tables["princes"], places, by_target)
    check_mentions(errors, tables["vlach-mentions"], places, by_target)
    check_hydronyms(
        errors, tables["hydronym-forms"], tables["hydronym-derivations"], tables["sources"], places, by_target
    )
    check_editions(errors, tables["editions"], tables["printers"], places, by_target)
    check_corridors(errors, tables["corridors"], places)
    check_settlement_records(errors, tables["settlement-records"], tables["sources"])
    check_settlement_catalogue(errors, tables["settlement-catalogue"], tables["sources"])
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
