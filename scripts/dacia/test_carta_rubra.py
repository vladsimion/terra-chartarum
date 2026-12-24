"""Tests for the four mapping methods (KAN-355). No pyarrow needed."""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import carta_rubra  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
REFERENCE = REPO / "data" / "dacia" / "reference"
CONFIG = json.loads((REFERENCE / "carta-rubra-methods.json").read_text(encoding="utf-8"))

SMALL = [
    dict(unit_id="crc-a", unit_name="A", frontier_split="no", settlement_class="rural",
         area_km2="100", population="1000", romanian="600", hungarian="400", german="0", other="0"),
    dict(unit_id="crc-a", unit_name="A", frontier_split="no", settlement_class="urban",
         area_km2="100", population="1000", romanian="100", hungarian="900", german="0", other="0"),
]


def method(name: str) -> dict:
    return next(entry for entry in CONFIG["methods"] if entry["id"] == name)


@pytest.mark.parametrize(("name", "romanian", "hungarian", "blank"), [
    ("plurality_fill", 0, 100, 0),
    ("proportional_fill", 35, 65, 0),
    ("condensed_density", 7, 13, 80),
    ("town_circles", 100, 900, 0),
])
def test_each_method_by_hand(name, romanian, hungarian, blank):
    unit = carta_rubra.units(SMALL)[0]
    ink = carta_rubra.ink(method(name), unit)
    assert ink["romanian"] == pytest.approx(romanian)
    assert ink["hungarian"] == pytest.approx(hungarian)
    assert ink["blank"] == pytest.approx(blank)


def test_a_key_too_fine_for_the_land_is_refused():
    unit = carta_rubra.units(SMALL)[0]
    with pytest.raises(ValueError, match="more land than the unit has"):
        carta_rubra.ink({**method("condensed_density"), "peoplePerKm2": 10}, unit)


def test_committed_projection_matches_the_sources():
    with (REFERENCE / "carta-rubra-census-1910.csv").open(encoding="utf-8", newline="") as handle:
        built = carta_rubra.package(CONFIG, list(csv.DictReader(handle)))
    path = REPO / "src" / "data" / "dacia" / "generated" / "carta-rubra-methods.json"
    committed = json.loads(path.read_text(encoding="utf-8"))
    for key, value in built.items():
        assert committed[key] == json.loads(json.dumps(value)), key


def test_nothing_is_placed_inside_a_county():
    text = json.dumps(json.loads((
        REPO / "src/data/dacia/generated/carta-rubra-methods.json"
    ).read_text(encoding="utf-8")))
    assert '"coordinates"' not in text
    assert '"geometry"' not in text
