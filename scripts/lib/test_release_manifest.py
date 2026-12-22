"""Rule tests for the shared release-manifest generator (KAN-508)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import release_manifest  # noqa: E402

REPO = Path(__file__).resolve().parents[2]

SOURCES = [
    {"source_id": "b", "title": "Map B", "creator": "", "repository": "Library B", "rights": "in_copyright",
     "review_state": "reviewed", "review_date": "2026-05-02"},
    {"source_id": "a", "title": "Map A", "creator": "", "repository": "Library A", "rights": "public_domain",
     "review_state": "reviewed", "review_date": "2026-01-09"},
    {"source_id": "c", "title": "Map C", "creator": "Maker", "repository": "", "rights": "public_domain",
     "review_state": "raw", "review_date": ""},
]
REGISTER = [
    {"gap_id": "g2", "statement": "Still unread.", "status": "in_progress"},
    {"gap_id": "g1", "statement": "Not found.", "status": "open"},
    {"gap_id": "g3", "statement": "Settled.", "status": "closed"},
]


def write(root: Path, **changes) -> Path:
    """A release of one input and one output, written to disk under `root`."""
    (root / "in.csv").write_bytes(b"input")
    (root / "out.csv").write_bytes(b"output")
    arguments = {
        "root": root,
        "schema_version": 1,
        "release": "demo-0.1",
        "licence": "CC BY 4.0",
        "tables": {"sources": SOURCES, "links": [{"link_id": "x"}], "empty": []},
        "rights": {"sources": "rights"},
        "limits": release_manifest.known_limits(REGISTER, "gap_id", "closed"),
        "inputs": [root / "in.csv"],
        "outputs": {root / "out.csv": b"output"},
        "programme": {"kind": "demo"},
        **changes,
    }
    path = root / "manifest.json"
    path.write_bytes(release_manifest.build(**arguments))
    return path


def errors(path: Path) -> list[str]:
    found: list[str] = []
    release_manifest.check(found, path, root=path.parent, rebuild="make demo")
    return found


def test_the_shared_fields_come_from_the_tables(tmp_path):
    path = write(tmp_path)
    manifest = json.loads(path.read_bytes())
    assert errors(path) == []
    assert manifest["kind"] == "demo"
    assert manifest["counts"] == {"sources": 3, "links": 1, "empty": 0}
    assert [work["id"] for work in manifest["credits"]["works"]] == ["a", "b", "c"]
    assert manifest["credits"]["works"][2] == {
        "id": "c", "title": "Map C", "creator": "Maker", "repository": None,
    }
    assert manifest["rights"] == {"sources": {"in_copyright": 1, "public_domain": 2}}
    assert manifest["reviews"] == {
        "sources": {
            "byState": {"raw": 1, "reviewed": 2},
            "firstReviewed": "2026-01-09",
            "lastReviewed": "2026-05-02",
        }
    }
    assert [limit["id"] for limit in manifest["knownLimits"]] == ["g1", "g2"]


def test_no_review_is_recorded_as_no_date(tmp_path):
    manifest = json.loads(write(tmp_path, tables={"sources": SOURCES[2:]}).read_bytes())
    assert manifest["reviews"]["sources"]["lastReviewed"] is None


def test_identical_inputs_give_identical_bytes(tmp_path):
    assert write(tmp_path).read_bytes() == write(tmp_path).read_bytes()


def test_a_programme_may_not_redefine_a_shared_field(tmp_path):
    with pytest.raises(ValueError, match="rights"):
        write(tmp_path, programme={"rights": "all clear"})


@pytest.mark.parametrize(
    ("name", "message"),
    [("in.csv", "in.csv has changed since"), ("out.csv", "out.csv does not match")],
)
def test_an_edited_file_is_noticed(tmp_path, name, message):
    path = write(tmp_path)
    (tmp_path / name).write_bytes(b"edited")
    found = errors(path)
    assert len(found) == 1 and message in found[0] and "make demo" in found[0]


@pytest.mark.parametrize("name", ["in.csv", "out.csv", "manifest.json"])
def test_a_missing_file_is_noticed(tmp_path, name):
    path = write(tmp_path)
    (tmp_path / name).unlink()
    assert len(errors(path)) == 1


@pytest.mark.parametrize("field", release_manifest.REQUIRED)
def test_every_shared_field_is_required(tmp_path, field):
    path = write(tmp_path)
    manifest = json.loads(path.read_bytes())
    del manifest[field]
    path.write_bytes(release_manifest.canonical_json(manifest))
    assert any(f"does not record {field}" in error for error in errors(path))


def test_a_release_without_known_limits_says_so(tmp_path):
    assert errors(write(tmp_path, limits=[])) == []


@pytest.mark.parametrize(
    "path", sorted((REPO / "data").glob("*/release/*/manifest.json")), ids=lambda p: p.parent.name
)
def test_every_committed_dataset_release_uses_the_contract(path):
    found: list[str] = []
    release_manifest.check(found, path, root=REPO, rebuild="make")
    assert found == []
