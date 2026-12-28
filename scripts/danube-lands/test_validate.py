#!/usr/bin/env python3
"""Rule tests for the Danube lands tables (KAN-554, KAN-558, KAN-559, KAN-595, KAN-596).

Each test breaks one rule in a private copy of the committed tables and asserts
that the validator names it. Run with `npm run danube:test`.
"""

from __future__ import annotations

import csv
import importlib.util
import shutil
from pathlib import Path

import pytest

# Loaded by path: every programme's validator is called validate.py, so a plain
# import would collide when pytest runs more than one of them.
_spec = importlib.util.spec_from_file_location("danube_lands_validate", Path(__file__).with_name("validate.py"))
validate = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(validate)


@pytest.fixture()
def data(tmp_path, monkeypatch):
    root = tmp_path / "danube-lands"
    shutil.copytree(validate.DATA, root)
    monkeypatch.setattr(validate, "DATA", root)
    return root


def edit(data: Path, table: str, row_id: str, **changes: str) -> None:
    path = data / f"{table}.csv"
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        columns, rows = list(reader.fieldnames), list(reader)
    key = validate.TABLES[table][0]
    [row] = [row for row in rows if row[key] == row_id]
    assert set(changes) <= set(columns)
    row.update(changes)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, columns)
        writer.writeheader()
        writer.writerows(rows)


def errors() -> list[str]:
    return validate.validate_inputs()[0]


def test_committed_tables_pass():
    assert errors() == []


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("1452-09-23", ((1452, 9, 23), (1452, 9, 23))),
        ("1481-06", ((1481, 6, 1), (1481, 6, 30))),
        ("0587", ((587, 1, 1), (587, 12, 31))),
        ("-0439~", ((-439, 1, 1), (-439, 12, 31))),
        ("1500-02-29", ((1500, 2, 29), (1500, 2, 29))),
        ("1501-02-29", None),
        ("1452-13", None),
        ("c. 1452", None),
        ("", None),
    ],
)
def test_span(value, expected):
    assert validate.span(value) == expected


# (table, row, changes, the message the validator must give)
BROKEN = {
    "blank required field": ("residence-intervals", "ri-0001", {"confidence": ""}, "confidence is required"),
    "word outside the vocabulary": ("vlach-mentions", "vm-0002", {"kind": "people"}, "kind 'people' is not in the vocabulary"),
    "bad date": ("evidence", "evidence-000229", {"date": "1452-02-30"}, "is not an EDTF date"),
    "bad id": ("princes", "prs-bogdan-ii", {"prince_id": "Bogdan"}, "prince_id does not match"),
    "duplicate id": ("residence-intervals", "ri-0002", {"interval_id": "ri-0001"}, "duplicate interval_id"),
    "reversed dates": ("hydronym-forms", "hf-0001", {"valid_to": "0900"}, "valid_to is before valid_from"),
    "copied CND place": ("places", "plc-siret", {"place_id": "plc-suceava"}, "already in data/dacia/places.csv"),
    "pinned unlocated place": ("places", "plc-haemus", {"ref_lon": "25"}, "an unlocated place has no coordinates"),
    "located place without coordinates": ("places", "plc-siret", {"ref_lat": ""}, "needs ref_lon and ref_lat"),
    "located place without provenance": ("places", "plc-siret", {"ref_geometry_provenance": ""}, "needs ref_geometry_provenance"),
    "evidence for nothing": ("evidence", "evidence-000229", {"target_id": "ri-9999"}, "unknown target_id"),
    "evidence from nowhere": ("evidence", "evidence-000229", {"source_id": "src-none"}, "unknown source_id"),
    "verified by nobody": ("evidence", "evidence-000229", {"locator_state": "verified"}, "needs a reviewer"),
    "unknown prince": ("residence-intervals", "ri-0001", {"prince_id": "prs-none"}, "unknown prince_id"),
    "unlocated seat": ("residence-intervals", "ri-0001", {"place_id": "plc-haemus"}, "is not a located place"),
    "interval without a charter": ("evidence", "evidence-000229", {"evidence_type": "textual"}, "needs at least one charter"),
    "stretched interval": ("residence-intervals", "ri-0087", {"valid_to": "1453-01-01"}, "but the bounding charter"),
    "secure from charters": ("residence-intervals", "ri-0001", {"confidence": "secure"}, "charters alone allow at most probable"),
    "secure for a day": ("residence-intervals", "ri-0087", {"confidence": "secure"}, "an interval of one day"),
    "form without a language": ("vlach-mentions", "vm-0002", {"form": "Βλάχοι"}, "form and form_language go together"),
    "mention without a passage": ("evidence", "evidence-000039", {"evidence_type": "archival"}, "derived_evidence 'evidence-000039'"),
    "contested but probable": ("vlach-mentions", "vm-0001", {"confidence": "probable"}, "a contested mention allows"),
    "late source but probable": ("vlach-mentions", "vm-0003", {"valid_to": "0900", "valid_from": "0900", "confidence": "probable"}, "over a century later"),
    "secure from one source": ("vlach-mentions", "vm-0002", {"confidence": "secure"}, "two independent sources"),
    "form of a region": ("hydronym-forms", "hf-0001", {"river_id": "plc-haemus"}, "is not a river"),
    "contested form": ("hydronym-forms", "hf-0008", {"confidence": "probable"}, "a contested identification allows"),
    "secure form nobody read": ("hydronym-forms", "hf-0001", {"confidence": "secure", "locator_state": "pending", "reviewer": "", "review_date": ""}, "secure needs a verified locator"),
    "derivation without a scholar": ("evidence", "evidence-000140", {"evidence_type": "archival"}, "citing the scholar"),
    "unexplained path": ("hydronym-derivations", "hd-0001", {"path": "other", "note": ""}, "path other needs a note"),
    "undated evidence": ("evidence", "evidence-000229", {"date": ""}, "date is required"),
    "edition made nowhere": ("editions", "ed-catechism-sibiu-1544", {"produced_at": "plc-haemus"}, "is not a located place"),
    "edition without evidence": ("editions", "ed-catechism-sibiu-1544", {"produced_evidence": ""}, "produced_evidence is required"),
    "edition citing another's evidence": ("editions", "ed-catechism-sibiu-1544", {"produced_evidence": "evidence-000019"}, "is not evidence for this edition"),
    "printer without a basis": ("editions", "ed-liturghier-1508-macarie", {"printer_basis": ""}, "a printer needs a basis"),
    "unknown printer": ("editions", "ed-liturghier-1508-macarie", {"printer_id": "prs-none"}, "unknown printer_id"),
    "corridor of one stop": ("corridors", "cor-oituz", {"stops": "plc-brasov"}, "two or more places"),
    "corridor through one place twice": ("corridors", "cor-oituz", {"stops": "plc-brasov|plc-bacau|plc-brasov"}, "each named once"),
    "corridor through a region": ("corridors", "cor-oituz", {"stops": "plc-brasov|plc-haemus"}, "stop 'plc-haemus' is not a located place"),
    "corridor claimed as traced": ("corridors", "cor-oituz", {"geometry_provenance": "georeferenced_trace"}, "is not in the vocabulary"),
    "corridor drawn with confidence": ("corridors", "cor-oituz", {"geometry_confidence": "medium"}, "allows only low"),
}


@pytest.mark.parametrize(("table", "row_id", "changes", "message"), BROKEN.values(), ids=BROKEN.keys())
def test_broken_rule_is_reported(data, table, row_id, changes, message):
    edit(data, table, row_id, **changes)
    assert any(message in error for error in errors()), errors()


def test_shifted_row_is_reported(data):
    path = data / "hydronym-derivations.csv"
    path.write_text(path.read_text(encoding="utf-8") + "hd-0099,plc-mures,direct,one,two,three\n", encoding="utf-8")
    assert any("one cell per column" in error for error in errors())


def test_reconstruction_may_pass_its_charters(data):
    edit(data, "residence-intervals", "ri-0087", valid_to="1453-01-01", reconstruction="yes")
    assert errors() == []


@pytest.mark.parametrize("claim", ["produced", "printer"])
def test_secure_edition_needs_a_page_someone_read(data, claim):
    # Set the locators here: the committed ones change as people read the pages.
    edition = "ed-liturghier-1508-macarie"
    cited = validate.validate_inputs()[1]["editions"][edition][f"{claim}_evidence"].split("|")
    unread = {"locator_state": "pending", "reviewer": "", "review_date": ""}
    for evidence_id in cited:
        edit(data, "evidence", evidence_id, **unread)
    edit(data, "editions", edition, **{f"{claim}_confidence": "secure"})
    assert any(f"secure {claim} needs a verified locator" in error for error in errors()), errors()

    edit(data, "evidence", cited[0], locator_state="verified", reviewer="A Reader", review_date="2027-01-10")
    assert errors() == []


def test_verified_locator_with_a_reader_passes(data):
    edit(data, "evidence", "evidence-000229", locator_state="verified", reviewer="A Reader", review_date="2027-01-10")
    assert errors() == []


def test_settlement_years_need_the_records_own_century(data):
    edit(data, "settlement-records", "ran-1026.05", valid_from="0301", valid_to="0400")
    assert any("century_wording, valid_from and valid_to go together" in error for error in errors())


def test_settlement_record_must_fall_in_the_period(data):
    edit(data, "settlement-records", "ran-1026.05", filed_275_620="no")
    assert any("nothing in the row places it between 271 and 1200" in error for error in errors())


def test_settlement_record_names_a_known_source(data):
    edit(data, "settlement-records", "ran-1026.05", source_id="src-nobody")
    assert any("unknown source_id 'src-nobody'" in error for error in errors())


@pytest.mark.parametrize(
    ("row_id", "changes", "message"),
    [
        ("rus-001", {"source_id": "src-nobody"}, "unknown source_id 'src-nobody'"),
        ("rus-007", {"method_basis": "stated"}, "method_basis goes with a known method"),
        ("rus-030", {"dating_wording": ""}, "dating_wording goes with a date the entry itself gives"),
        ("rus-041", {"valid_from": "0501"}, "valid_from is blank only when date_basis is none"),
        ("rus-001", {"valid_to": "0400"}, "valid_to is before valid_from"),
        ("rus-001", {"review_status": "reviewed"}, "names who checked it and when"),
    ],
)
def test_settlement_catalogue_rules(data, row_id, changes, message):
    edit(data, "settlement-catalogue", row_id, **changes)
    assert any(message in error for error in errors())
