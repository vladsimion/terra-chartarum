"""Rule tests for the shared source-gap register (KAN-507)."""

from __future__ import annotations

import csv
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import source_gaps  # noqa: E402

DATA = Path(__file__).resolve().parents[2] / "data"

ROW = {
    "gap_id": "edl-gap-consular-archive",
    "act": "archive",
    "cluster": "",
    "kind": "archival_loss",
    "blocks": "KAN-463|edl-clm-example",
    "statement": "A fixture, not a finding.",
    "why_it_matters": "It exercises the rule for a second programme.",
    "next_action": "None.",
    "status": "open",
}


def check(tmp_path, *rows, columns=source_gaps.COLUMNS):
    path = tmp_path / source_gaps.FILENAME
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
    errors: list[str] = []
    count = source_gaps.validate_register(
        errors, path, prefix="edl-gap-", sections={"archive"}, blockable={"edl-clm-example"}
    )
    return errors, count


def test_a_second_programme_can_use_the_register(tmp_path):
    closed = {**ROW, "gap_id": "edl-gap-other", "kind": "missing_copy", "status": "closed"}
    assert check(tmp_path, ROW, closed) == ([], 1)


def test_a_programme_may_append_columns(tmp_path):
    columns = (*source_gaps.COLUMNS, "repository")
    assert check(tmp_path, {**ROW, "repository": "x"}, columns=columns) == ([], 1)


@pytest.mark.parametrize(
    "columns",
    [source_gaps.COLUMNS[:-1], ("repository", *source_gaps.COLUMNS)],
    ids=["dropped", "reordered"],
)
def test_the_shared_columns_are_fixed(tmp_path, columns):
    assert "the first columns must be" in check(tmp_path, ROW, columns=columns)[0][0]


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"gap_id": "ant-gap-borrowed"}, "must be a edl-gap- slug"),
        ({"act": "act_i"}, "act 'act_i' is not in the frozen vocabulary"),
        ({"kind": "lost"}, "kind 'lost' is not in the frozen vocabulary"),
        ({"status": "resolved"}, "status 'resolved' is not recognised"),
        ({"next_action": " "}, "next_action is required"),
        ({"blocks": ""}, "blocks is required"),
        ({"blocks": "KAN-"}, "is neither a Jira key nor a claim"),
        ({"blocks": "edl-clm-missing"}, "is neither a Jira key nor a claim"),
    ],
)
def test_a_broken_row_is_refused(tmp_path, change, message):
    errors, _ = check(tmp_path, {**ROW, **change})
    assert len(errors) == 1 and message in errors[0]


def test_a_duplicate_id_is_refused(tmp_path):
    assert "duplicate gap_id" in check(tmp_path, ROW, ROW)[0][0]


@pytest.mark.parametrize("line", ["edl-gap-a,archive", ",".join(["x"] * 10)], ids=["short", "long"])
def test_a_row_with_shifted_cells_is_refused(tmp_path, line):
    path = tmp_path / source_gaps.FILENAME
    path.write_text(",".join(source_gaps.COLUMNS) + "\n" + line + "\n", encoding="utf-8")
    errors: list[str] = []
    source_gaps.validate_register(errors, path, prefix="edl-gap-", sections=(), blockable=())
    assert len(errors) == 1 and "one cell per column" in errors[0]


def test_a_competing_register_is_noticed(tmp_path):
    for name in (
        "antarctica/source-gaps.csv",
        "antarctica/release/v1/source-gaps.csv",
        "antarctica/missing-copy-gaps.csv",
        "echelles/source-gaps.csv",
    ):
        path = tmp_path / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.touch()
    assert source_gaps.unregistered(tmp_path) == [
        "antarctica/missing-copy-gaps.csv",
        "echelles/source-gaps.csv",
    ]


def test_the_repository_has_no_competing_register():
    assert source_gaps.unregistered(DATA) == []
    for programme in source_gaps.REGISTERS:
        assert (DATA / programme / source_gaps.FILENAME).is_file()
