#!/usr/bin/env python3
"""Regression tests for the Corpus Chartarum Daciae validation rules (KAN-329–333).

The rules here exist to stop research-in-progress being published as settled
fact, and to stop the programme's own bookkeeping drifting away from the data
it describes. Both kinds only ever fire on records nobody has written yet, so
both rot silently. Each test takes the committed tables, breaks exactly one
rule, and asserts that `validate_inputs()` refuses the result.

`validate_inputs()` resolves every path through the module-level DATA constant,
so each test works on a private copy of data/dacia with that constant repointed
at it.

Run with `make dacia-test` (or `.venv/bin/python -m pytest scripts/dacia`).
"""

from __future__ import annotations

import csv
import json
import shutil
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate  # noqa: E402
from validate import TABLES, validate_inputs  # noqa: E402


@pytest.fixture()
def dataset(tmp_path, monkeypatch):
    """A private copy of data/dacia that a test may safely break."""
    root = tmp_path / "dacia"
    shutil.copytree(validate.REPO / "data" / "dacia", root)
    monkeypatch.setattr(validate, "DATA", root)
    return root


def read(dataset: Path, key: str) -> tuple[list[str], list[dict[str, str]]]:
    with (dataset / TABLES[key]).open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        return list(reader.fieldnames or []), list(reader)


def write(dataset: Path, key: str, fieldnames: list[str], rows: list[dict[str, str]]) -> None:
    with (dataset / TABLES[key]).open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def edit(dataset: Path, key: str, mutate) -> None:
    """Apply `mutate` to the parsed rows and write them back."""
    fieldnames, rows = read(dataset, key)
    result = mutate(rows)
    write(dataset, key, fieldnames, rows if result is None else result)


def edit_json(dataset: Path, relative_path: str, mutate) -> None:
    path = dataset / relative_path
    payload = json.loads(path.read_text(encoding="utf-8"))
    mutate(payload)
    path.write_text(json.dumps(payload, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def find(rows: list[dict[str, str]], column: str, value: str) -> dict[str, str]:
    for row in rows:
        if row[column] == value:
            return row
    raise AssertionError(f"no row with {column}={value}")


def refuses(fragment: str) -> list[str]:
    errors = validate_inputs()
    assert any(fragment in error for error in errors), (
        f"expected an error containing {fragment!r}, got: {errors}"
    )
    return errors


def test_committed_tables_are_valid(dataset):
    assert validate_inputs() == []


# --- identifiers and referential integrity (KAN-329, KAN-332) ---------------


def test_duplicate_place_id_is_rejected(dataset):
    edit(dataset, "places", lambda rows: rows + [dict(rows[0])])
    refuses("duplicate place_id")


def test_unresolved_attestation_place_is_rejected(dataset):
    def mutate(rows):
        rows[0]["place_id"] = "plc-does-not-exist"

    edit(dataset, "attestations", mutate)
    refuses("place_id 'plc-does-not-exist' does not resolve")


def test_place_name_cannot_stand_in_for_an_id(dataset):
    """No human-readable name is a join key: a name in an FK column fails."""

    def mutate(rows):
        rows[0]["source_id"] = "Ptolemy, Geographia"

    edit(dataset, "attestations", mutate)
    refuses("does not resolve")


def test_reserved_prefix_whose_table_exists_must_be_promoted(dataset):
    def mutate(rows):
        find(rows, "prefix", "frn")["authority_table"] = "data/dacia/places.csv"

    edit(dataset, "entity_prefixes", mutate)
    refuses("promote the prefix to live")


# --- controlled vocabularies (KAN-330) --------------------------------------


def test_invalid_vocabulary_value_is_rejected(dataset):
    def mutate(rows):
        rows[0]["confidence"] = "fairly_sure"

    edit(dataset, "attestations", mutate)
    refuses("is not an approved confidence term")


def test_missing_required_term_is_rejected(dataset):
    edit(
        dataset,
        "vocabularies",
        lambda rows: [r for r in rows if not (r["vocabulary"] == "attestation_class" and r["term"] == "source_silent")],
    )
    refuses("attestation_class is missing")


def test_deprecated_term_must_name_its_replacement(dataset):
    def mutate(rows):
        row = find(rows, "term", "medium")
        row["status"] = "deprecated"
        row["use_instead_of"] = ""

    edit(dataset, "vocabularies", mutate)
    refuses("deprecated term must name its replacement")


def test_review_state_ranks_must_be_contiguous(dataset):
    def mutate(rows):
        for row in rows:
            if row["vocabulary"] == "review_state" and row["term"] == "reviewed":
                row["rank"] = "9"

    edit(dataset, "vocabularies", mutate)
    refuses("ranks must be contiguous")


def test_every_attestation_class_needs_an_example(dataset):
    edit(
        dataset,
        "vocabulary_examples",
        lambda rows: [r for r in rows if r["term"] != "mapped_unlabelled"],
    )
    refuses("attestation_class 'mapped_unlabelled' has no example record")


def test_illustrative_example_cannot_cite_a_real_record(dataset):
    def mutate(rows):
        find(rows, "example_id", "ex-att-textual-only")["place_id"] = "plc-apulum"

    edit(dataset, "vocabulary_examples", mutate)
    refuses("illustrative example must not cite real records")


# --- the promotion ladder (KAN-330, KAN-332) --------------------------------


def test_llm_assisted_cannot_pass_normalized_unreviewed(dataset):
    def mutate(rows):
        rows[0]["review_state"] = "approved"

    edit(dataset, "places", mutate)
    refuses("llm_assisted cannot pass normalized without a named reviewer")


def test_reviewed_record_requires_a_named_reviewer(dataset):
    def mutate(rows):
        row = rows[0]
        row["review_state"] = "reviewed"
        row["normalization_method"] = "manual"

    edit(dataset, "places", mutate)
    refuses("requires a named reviewer")


def test_reviewed_attestation_requires_a_real_locator(dataset):
    def mutate(rows):
        row = rows[1]
        row["review_state"] = "reviewed"
        row["normalization_method"] = "manual"
        row["reviewer"] = "V. Simion"
        row["review_date"] = "2026-08-09"

    edit(dataset, "attestations", mutate)
    refuses("requires a real locator")


def test_pending_field_cannot_survive_promotion(dataset):
    def mutate(rows):
        row = find(rows, "attestation_id", "att-0001")
        row["review_state"] = "normalized"

    edit(dataset, "attestations", mutate)
    refuses("name_original is still pending above raw")


def test_normalized_import_requires_a_real_locator(dataset):
    def mutate(rows):
        row = find(rows, "attestation_id", "att-0050")
        row["locator_type"] = "none"
        row["locator"] = ""

    edit(dataset, "attestations", mutate)
    refuses("normalized import requires a real locator")


def test_v1_qa_spot_check_covers_every_imported_region(dataset):
    def mutate(audit):
        audit["spotChecks"] = [
            check for check in audit["spotChecks"] if check["attestationId"] != "att-0054"
        ]

    edit_json(dataset, validate.V1_QA_AUDIT, mutate)
    refuses("region-stratified spot check drifted (missing: banat")


def test_v1_qa_spot_check_resolves_to_the_cited_authority(dataset):
    def mutate(audit):
        audit["spotChecks"][0]["authorityUrl"] = "https://example.invalid/not-the-source"

    edit_json(dataset, validate.V1_QA_AUDIT, mutate)
    refuses("authorityUrl must equal the attestation locator")


def test_v1_qa_spot_check_freezes_the_observed_authority_values(dataset):
    def mutate(audit):
        audit["spotChecks"][0]["observedRepresentativePoint"][0] += 1

    edit_json(dataset, validate.V1_QA_AUDIT, mutate)
    refuses("observed authority point no longer matches the import")


def test_v1_qa_exclusions_enumerate_every_sensitive_record(dataset):
    def mutate(audit):
        audit["sensitiveRecords"]["sourceSilentAttestationIds"].remove("att-0003")

    edit_json(dataset, validate.V1_QA_AUDIT, mutate)
    refuses("sourceSilentAttestationIds does not enumerate the current sensitive records")


def test_publishable_attestation_may_not_reference_open_debt(dataset):
    # The citation is written here, not borrowed from a live row: a live debt can
    # be resolved, and the rule must still be tested when it is.
    def mutate(rows):
        row = find(rows, "attestation_id", "att-0005")
        row["review_state"] = "approved"
        row["note"] = "See vd-test-open."

    def open_debt(rows):
        row = find(rows, "debt_id", "vd-vicina-site")
        rows.append({**row, "debt_id": "vd-test-open", "status": "open"})

    edit(dataset, "verification_debt", open_debt)
    edit(dataset, "attestations", mutate)
    refuses("publishable att-0005 references open verification debt")


# --- what an attestation may and may not carry (KAN-332) --------------------


def test_silence_cannot_carry_a_reading(dataset):
    def mutate(rows):
        find(rows, "attestation_id", "att-0003")["name_original"] = "Sarmizegetusa"

    edit(dataset, "attestations", mutate)
    refuses("records a silence and cannot carry name_original")


def test_silence_cannot_carry_source_coordinates(dataset):
    def mutate(rows):
        row = find(rows, "attestation_id", "att-0004")
        row["source_lon"] = "22.78"
        row["source_lat"] = "45.51"

    edit(dataset, "attestations", mutate)
    refuses("a silence cannot carry source coordinates")


def test_named_class_requires_an_original_reading(dataset):
    def mutate(rows):
        find(rows, "attestation_id", "att-0002")["name_original"] = ""

    edit(dataset, "attestations", mutate)
    refuses("requires name_original")


def test_transliteration_cannot_replace_the_original(dataset):
    def mutate(rows):
        row = find(rows, "attestation_id", "att-0002")
        row["name_original"] = ""
        row["name_transliterated"] = "Sarmategte"

    edit(dataset, "attestations", mutate)
    refuses("transliteration cannot stand in for name_original")


def test_half_a_coordinate_pair_is_rejected(dataset):
    def mutate(rows):
        find(rows, "attestation_id", "att-0002")["source_lon"] = "22.78"

    edit(dataset, "attestations", mutate)
    refuses("must give both longitude and latitude")


def test_duplicate_claim_is_rejected(dataset):
    def mutate(rows):
        twin = dict(find(rows, "attestation_id", "att-0002"))
        twin["attestation_id"] = "att-9999"
        return rows + [twin]

    edit(dataset, "attestations", mutate)
    refuses("duplicate claim")


# --- place and source authorities (KAN-332) ---------------------------------


def test_transposed_coordinates_are_rejected(dataset):
    def mutate(rows):
        row = rows[0]
        row["ref_lon"], row["ref_lat"] = row["ref_lat"], row["ref_lon"]

    edit(dataset, "places", mutate)
    refuses("falls outside the Dacia bounding box")


def test_unverified_external_identifier_is_rejected(dataset):
    def mutate(rows):
        find(rows, "place_id", "plc-apulum")["pleiades_id"] = "999999"

    edit(dataset, "places", mutate)
    refuses("recorded but not verified")


def test_source_without_scope_is_rejected(dataset):
    """Scope is what separates extra_muros from source_silent."""

    def mutate(rows):
        rows[0]["scope"] = ""

    edit(dataset, "sources", mutate)
    refuses("scope is required")


def test_disputed_date_requires_a_recorded_decision(dataset):
    def mutate(rows):
        find(rows, "source_id", "src-tabula-peutingeriana")["note"] = ""

    edit(dataset, "sources", mutate)
    refuses("disputed date requires a recorded editorial decision")


def test_exact_year_cannot_span_two_years(dataset):
    def mutate(rows):
        find(rows, "source_id", "src-vesconte-portolan")["year_to"] = "1320"

    edit(dataset, "sources", mutate)
    refuses("exact_year requires a single year")


# --- gates and campaigns (KAN-331) ------------------------------------------


def test_release_cannot_pass_while_a_blocking_gate_is_open(dataset):
    """Finished prose is not a release."""

    def mutate(rows):
        for row in rows:
            if row["trench_id"] == "ccd-a" and row["gate_id"] == "release":
                row["status"] = "passed"

    edit(dataset, "trench_gates", mutate)
    refuses("claims release while")


def test_incomplete_gate_matrix_is_rejected(dataset):
    edit(
        dataset,
        "trench_gates",
        lambda rows: [r for r in rows if not (r["trench_id"] == "ccd-c" and r["gate_id"] == "rights")],
    )
    refuses("ccd-c has no rights gate")


def test_passed_gate_must_cite_evidence(dataset):
    def mutate(rows):
        for row in rows:
            if row["trench_id"] == "ccd-a" and row["gate_id"] == "rights":
                row["evidence"] = ""

    edit(dataset, "trench_gates", mutate)
    refuses("passed gate must cite evidence")


def test_gate_evidence_must_exist_on_disk(dataset):
    def mutate(rows):
        for row in rows:
            if row["trench_id"] == "ccd-a" and row["gate_id"] == "rights":
                row["evidence"] = "public/embed/dacia/nonexistent.html"

    edit(dataset, "trench_gates", mutate)
    refuses("points at a missing path")


def test_campaign_criteria_must_cite_jira_evidence(dataset):
    def mutate(rows):
        find(rows, "campaign", "ii")["exit_evidence"] = ""

    edit(dataset, "campaigns", mutate)
    refuses("must cite at least one Jira key")


def test_verification_debt_must_block_a_real_gate(dataset):
    def mutate(rows):
        rows[0]["blocks"] = "ccd-a:prose"

    edit(dataset, "verification_debt", mutate)
    refuses("is not a trench:gate pair")


# --- the pilot freeze (KAN-333) ---------------------------------------------


def test_pilot_must_hold_forty_places(dataset):
    edit(dataset, "pilot_places", lambda rows: rows[:-1])
    refuses("the frozen pilot holds 40 places, found 39")


def test_pilot_must_cover_every_required_axis(dataset):
    def mutate(rows):
        for row in rows:
            axes = [a for a in row["selection_axis"].split("|") if a != "danube_crossing"]
            row["selection_axis"] = "|".join(axes) or "transylvanian"

    edit(dataset, "pilot_places", mutate)
    refuses("no pilot place covers the required axis 'danube_crossing'")


def test_editing_the_pilot_breaks_its_freeze(dataset):
    def mutate(rows):
        rows[0]["rationale"] = "changed after the freeze"

    edit(dataset, "pilot_places", mutate)
    refuses("changed since it was frozen")


def test_migrating_place_must_be_in_the_pilot(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-plc-apulum")["target_id"] = "plc-not-in-pilot"

    edit(dataset, "inventory", mutate)
    refuses("is absent from the frozen pilot")


def test_planned_migration_whose_target_exists_is_stale(dataset):
    def mutate(rows):
        row = find(rows, "datum_id", "inv-src-secret")
        row["migration_state"] = "planned"
        row["target_id"] = "src-ptolemy-geographia"

    edit(dataset, "inventory", mutate)
    refuses("already exists; mark the migration done")


def test_completed_migration_must_resolve(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-src-ptolemy")["target_id"] = "src-vanished"

    edit(dataset, "inventory", mutate)
    refuses("does not resolve in data/dacia/sources.csv")


def test_retired_datum_must_record_a_reason(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-toponyms-sarmizegetusa")["note"] = ""

    edit(dataset, "inventory", mutate)
    refuses("retire requires a recorded reason")


# --- name uses and referent migration (KAN-336) ------------------------------


def test_every_fate_class_has_a_worked_example(dataset):
    """The fixtures the ticket asks for are the committed rows themselves."""
    _, uses = read(dataset, "name_uses")
    covered = {row["fate_class"] for row in uses}
    assert {"translatio", "restitutio", "inventio", "applicatio"} <= covered


def test_continuity_edge_must_cite_evidence(dataset):
    def mutate(rows):
        find(rows, "edge_id", "nue-dacia-danube-north-south")["edge_kind"] = "continuity"

    edit(dataset, "name_use_edges", mutate)
    refuses("a continuity edge must cite an attestation")


def test_a_shared_string_cannot_become_continuity(dataset):
    """Roman Dacia and Scandinavian Dacia share a word and nothing else."""

    def mutate(rows):
        find(rows, "edge_id", "nue-dacia-province-scandinavia")["edge_kind"] = "continuity"

    edit(dataset, "name_use_edges", mutate)
    refuses("a lexical match alone cannot create one")


def test_revival_must_name_its_instrument(dataset):
    def mutate(rows):
        find(rows, "edge_id", "nue-napoca-roman-restored")["evidence_note"] = ""

    edit(dataset, "name_use_edges", mutate)
    refuses("must name the instrument that reinstated the name")


def test_edge_must_resolve_to_a_use(dataset):
    def mutate(rows):
        rows[0]["to_name_use"] = "nmu-does-not-exist"

    edit(dataset, "name_use_edges", mutate)
    refuses("does not resolve")


def test_edge_cannot_join_a_use_to_itself(dataset):
    def mutate(rows):
        rows[0]["to_name_use"] = rows[0]["from_name_use"]

    edit(dataset, "name_use_edges", mutate)
    refuses("cannot join a use to itself")


def test_shared_lexical_form_must_be_adjudicated(dataset):
    """A use that shares a string with another may not float unlinked."""
    edit(
        dataset,
        "name_use_edges",
        lambda rows: [
            r
            for r in rows
            if "nmu-dacia-reception" not in (r["from_name_use"], r["to_name_use"])
        ],
    )
    refuses("is joined to none of them")


def test_settlement_referent_must_resolve_to_a_place(dataset):
    def mutate(rows):
        find(rows, "name_use_id", "nmu-napoca-roman")["referent_place_id"] = ""

    edit(dataset, "name_uses", mutate)
    refuses("a settlement referent must resolve to a place")


def test_use_needs_a_source_or_an_institution(dataset):
    def mutate(rows):
        row = find(rows, "name_use_id", "nmu-dacia-aureliana")
        row["institution"] = ""
        row["source_id"] = ""

    edit(dataset, "name_uses", mutate)
    refuses("needs either a source or an institution")


def test_undated_use_cannot_carry_a_period(dataset):
    def mutate(rows):
        row = find(rows, "name_use_id", "nmu-dacia-reception")
        row["date_precision"] = "undated"

    edit(dataset, "name_uses", mutate)
    refuses("an undated use cannot carry a period")


def test_terminus_post_quem_keeps_its_upper_bound_open(dataset):
    def mutate(rows):
        find(rows, "name_use_id", "nmu-napoca-restored")["period_to"] = "2026"

    edit(dataset, "name_uses", mutate)
    refuses("terminus_post_quem needs an open upper bound")


# --- compiled authorities and raw capture (KAN-334, KAN-335) -----------------


def test_unlocated_place_cannot_carry_coordinates(dataset):
    """Publishing one candidate site would turn an open question into a point."""

    def mutate(rows):
        row = find(rows, "place_id", "plc-vicina")
        row["ref_lon"] = "28.5"
        row["ref_lat"] = "45.0"

    edit(dataset, "places", mutate)
    refuses("an unlocated place cannot carry ref_lon")


def test_located_place_must_carry_coordinates(dataset):
    def mutate(rows):
        find(rows, "place_id", "plc-apulum")["ref_lon"] = ""

    edit(dataset, "places", mutate)
    refuses("ref_lon is required")


def test_unlocated_place_must_record_why(dataset):
    def mutate(rows):
        find(rows, "place_id", "plc-vicina")["note"] = ""

    edit(dataset, "places", mutate)
    refuses("an unlocated place must record why")


def test_pilot_and_authority_must_not_drift(dataset):
    def mutate(rows):
        find(rows, "place_id", "plc-apulum")["region"] = "banat"

    edit(dataset, "pilot_places", mutate)
    refuses("disagrees with places.csv")


def test_source_families_must_be_varied(dataset):
    def mutate(rows):
        for row in rows:
            row["source_family"] = "itinerary"

    edit(dataset, "sources", mutate)
    refuses("at least 4 source families")


def test_reviewed_source_requires_an_object_identifier(dataset):
    def mutate(rows):
        row = find(rows, "source_id", "src-hereford-mappa")
        row["review_state"] = "reviewed"
        row["normalization_method"] = "manual"
        row["reviewer"] = "V. Simion"
        row["review_date"] = "2026-08-09"

    edit(dataset, "sources", mutate)
    refuses("a reviewed source requires repository_object_id")


def test_reading_requires_a_transcription(dataset):
    edit(dataset, "transcriptions", lambda rows: [r for r in rows if r["attestation_id"] != "att-0002"])
    refuses("requires a transcription recording how it was captured")


def test_transcription_must_resolve_to_an_attestation(dataset):
    def mutate(rows):
        rows[0]["attestation_id"] = "att-9999"

    edit(dataset, "transcriptions", mutate)
    refuses("does not resolve to an attestation")


def test_migrated_cell_count_must_match_its_state(dataset):
    """A set with cells neither migrated nor declared local is not finished."""

    def mutate(rows):
        find(rows, "datum_id", "inv-att-apulum")["migrated_cells"] = "11"

    edit(dataset, "inventory", mutate)
    refuses("cells migrated (1 local) is 'partial'")


def test_cells_kept_local_complete_a_migration(dataset):
    """KAN-338: the Present Survey stratum is rhetorical and never migrates, so a
    set is finished once every cell is either across or declared local."""
    assert validate_inputs() == []

    def mutate(rows):
        find(rows, "datum_id", "inv-att-apulum")["local_cells"] = ""

    edit(dataset, "inventory", mutate)
    refuses("cells migrated (0 local) is 'partial'")


def test_local_cells_require_a_recorded_reason(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-att-drobeta")["note"] = ""

    edit(dataset, "inventory", mutate)
    refuses("cells kept local require a recorded reason")


def test_cells_cannot_be_counted_twice(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-att-napoca")["local_cells"] = "2"

    edit(dataset, "inventory", mutate)
    refuses("12 migrated and 2 local exceed cell_count 13")


def test_only_an_attestation_set_counts_cells(dataset):
    def mutate(rows):
        find(rows, "datum_id", "inv-src-ptolemy")["local_cells"] = "1"

    edit(dataset, "inventory", mutate)
    refuses("only an attestation set counts cells")


def test_manifest_place_count_must_match(dataset):
    path = dataset / "pilot" / "pilot-manifest.json"
    manifest = json.loads(path.read_text(encoding="utf-8"))
    manifest["placeCount"] = 39
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    refuses("placeCount 39 != 40 pilot rows")


# --- research source ledgers (KAN-348, KAN-351) -----------------------------


def test_hiatus_candidate_cannot_claim_meaningful_silence(dataset):
    def mutate(rows):
        find(rows, "witness_id", "hw-charters")["silence_assessment"] = "meaningful_silence"

    edit(dataset, "hiatus_witness_families", mutate)
    refuses("meaningful_silence requires a reviewed witness")


def test_hiatus_not_applicable_is_not_general_evidence(dataset):
    def mutate(rows):
        find(rows, "witness_id", "hw-fiscal")["applicability"] = "applicable"

    edit(dataset, "hiatus_witness_families", mutate)
    refuses("not_applicable silence cannot claim general applicability")


def test_hiatus_family_needs_a_survival_limit(dataset):
    def mutate(rows):
        find(rows, "witness_id", "hw-chronicles")["survival_limitations"] = ""

    edit(dataset, "hiatus_witness_families", mutate)
    refuses("survival_limitations is required")


def test_hiatus_family_must_resolve_to_a_canonical_source(dataset):
    def mutate(rows):
        rows[0]["corpus_source_id"] = "src-does-not-exist"

    edit(dataset, "hiatus_witness_families", mutate)
    refuses("corpus_source_id 'src-does-not-exist' does not resolve")


def test_treaty_ambiguity_must_record_alternatives(dataset):
    def mutate(rows):
        find(rows, "source_id", "tf-paris-1856")["alternatives"] = ""

    edit(dataset, "treaty_frontier_sources", mutate)
    refuses("ambiguous interpretation requires alternatives")


def test_treaty_source_cannot_claim_unreviewed_authoritative_geometry(dataset):
    def mutate(rows):
        find(rows, "source_id", "tf-trianon-1920")[
            "geometry_status"
        ] = "authoritative_modern_gis"

    edit(dataset, "treaty_frontier_sources", mutate)
    refuses("is not an approved pre-digitisation state")


def test_treaty_source_types_cannot_be_conflated(dataset):
    def mutate(rows):
        find(rows, "source_id", "tf-armistice-1944")[
            "record_type"
        ] = "final_treaty_or_armistice"

    edit(dataset, "treaty_frontier_sources", mutate)
    refuses("record_type 'final_treaty_or_armistice' is not recognised")


def test_hiatus_minimum_set_is_hash_frozen(dataset):
    def mutate(rows):
        find(rows, "witness_id", "hw-charters")["historical_question"] = "silently changed"

    edit(dataset, "hiatus_witness_families", mutate)
    refuses("ledger changed since the minimum set was frozen")


def test_treaty_minimum_ids_match_marked_rows(dataset):
    def mutate(rows):
        find(rows, "source_id", "tf-bucharest-1913")["minimum_set"] = "no"

    edit(dataset, "treaty_frontier_sources", mutate)
    refuses("minimumIds do not match rows marked minimum_set=yes")


# --- research packages (KAN-349, KAN-354, KAN-357) -------------------------


def test_hiatus_taxonomy_requires_every_absence_class(dataset):
    edit(
        dataset,
        "hiatus_absence_classes",
        lambda rows: [row for row in rows if row["absence_class"] != "not_named"],
    )
    refuses("missing required classes")


def test_hiatus_family_split_by_work_must_name_each_work(dataset):
    def mutate(rows):
        row = find(rows, "state_id", "hs-chronicle-keza")
        row["work"] = row["work_citation"] = row["work_url"] = ""

    edit(dataset, "hiatus_timeline", mutate)
    refuses("must name each work")


def test_hiatus_timeline_cannot_assign_source_silent(dataset):
    def mutate(rows):
        find(rows, "state_id", "hs-charters")["absence_class"] = "source_silent"

    edit(dataset, "hiatus_timeline", mutate)
    refuses("source_silent is not a Hiatus timeline class")


def test_hiatus_not_named_requires_reviewed_scope(dataset):
    def mutate(rows):
        find(rows, "state_id", "hs-charters")["absence_class"] = "not_named"

    edit(dataset, "hiatus_timeline", mutate)
    refuses("not_named requires reviewed source scope")


def test_hiatus_state_must_resolve_to_witness(dataset):
    def mutate(rows):
        find(rows, "state_id", "hs-charters")["witness_id"] = "hw-missing"

    edit(dataset, "hiatus_timeline", mutate)
    refuses("witness_id 'hw-missing' does not resolve")


def test_carta_map_derivation_must_resolve_to_statistics(dataset):
    def mutate(rows):
        find(rows, "source_id", "cr-map-kaba-1919")["derived_from"] = "cr-map-teleki-1920"

    edit(dataset, "carta_rubra_sources", mutate)
    refuses("derived_from must resolve to a statistical_table")


def test_carta_production_map_requires_global_reuse_rights(dataset):
    def mutate(rows):
        find(rows, "source_id", "cr-map-teleki-1920")["production_role"] = "production_primary"

    edit(dataset, "carta_rubra_sources", mutate)
    refuses("production role requires production-wide reuse rights")


def test_carta_claim_requires_an_actor(dataset):
    def mutate(rows):
        find(rows, "claim_id", "cc-teleki-density")["actor"] = ""

    edit(dataset, "carta_rubra_claims", mutate)
    refuses("actor is required")


def test_census_row_must_add_up_as_printed(dataset):
    def mutate(rows):
        find(rows, "unit_id", "crc-kolozs")["romanian"] = "1"

    edit(dataset, "carta_rubra_census", mutate)
    refuses("parts_residual must be")


def test_census_rows_must_reach_the_published_total(dataset):
    def mutate(rows):
        row = find(rows, "unit_id", "crc-kolozs")
        row["population"] = str(int(row["population"]) + 100)
        row["parts_residual"] = "100"

    edit(dataset, "carta_rubra_census", mutate)
    refuses("the source prints 5263282")


def test_methods_may_not_copy_the_frontier(dataset):
    path = dataset / "reference" / "carta-rubra-methods.json"
    config = json.loads(path.read_text(encoding="utf-8"))
    config["frontier"]["coordinates"] = [[21, 46], [22, 47]]
    path.write_text(json.dumps(config), encoding="utf-8")
    refuses("do not copy its geometry")


def test_teaching_copy_cannot_become_a_borroczyn_production_source(dataset):
    def mutate(rows):
        find(rows, "source_id", "br-borroczyn-1852-uauim")[
            "production_role"
        ] = "production_fallback"

    edit(dataset, "borroczyn_seam_sources", mutate)
    refuses("production role requires production-wide reuse rights")


def test_borroczyn_seam_cannot_claim_complete_city_coverage(dataset):
    path = dataset / "reference" / "borroczyn-seam.geojson"
    geojson = json.loads(path.read_text(encoding="utf-8"))
    geojson["metadata"]["completeCityCoverage"] = True
    path.write_text(json.dumps(geojson, indent=2) + "\n", encoding="utf-8")
    refuses("complete-city coverage must remain explicitly false")


def test_borroczyn_release_requires_measured_control_points(dataset):
    path = dataset / validate.BORROCZYN_GEOREFERENCING
    package = json.loads(path.read_text(encoding="utf-8"))
    package["status"] = "released"
    path.write_text(json.dumps(package), encoding="utf-8")
    refuses("release requires six fit points and two independent checks")


def test_borroczyn_evidence_layers_cannot_collapse(dataset):
    path = dataset / validate.BORROCZYN_GEOREFERENCING
    package = json.loads(path.read_text(encoding="utf-8"))
    package["evidenceLayers"][1]["role"] = "historical_source"
    path.write_text(json.dumps(package), encoding="utf-8")
    refuses("historical, derived and modern evidence layers must be distinct")


def test_research_only_geometry_cannot_be_published(dataset):
    def mutate(rows):
        rows.append({
            "urban_feature_id": "urb-test-parcel",
            "feature_type": "parcel",
            "study_area_id": "br-seam-uranus-antim",
            "evidence_layer": "georeferenced_derived",
            "source_id": "br-borroczyn-1852-uauim",
            "geometry_provenance": "georeferenced_source",
            "source_feature_ref": "test",
            "geometry_wkt": "POLYGON ((0 0, 1 0, 1 1, 0 0))",
            "valid_from": "1852",
            "valid_to": "1852",
            "review_state": "published",
            "notes": "validator fixture",
        })

    edit(dataset, "urban_features", mutate)
    refuses("published geometry requires a production-cleared source")


def test_unreviewed_inspection_cannot_create_an_object(dataset):
    edit(
        dataset,
        "in_manibus_inspections",
        lambda rows: rows + [{
            "inspection_id": "ins-test",
            "candidate_map_id": "specht",
            "inspection_status": "not_inspected",
            "inspection_date": "",
            "inspector": "",
            "creator": "",
            "title": "",
            "date_label": "",
            "edition_state": "",
            "dimensions_cm": "",
            "recto_observations": "",
            "verso_observations": "",
            "fold_binding_traces": "",
            "colour_state": "",
            "repairs_marks": "",
            "provenance_clues": "",
            "state_confidence": "",
            "notes": "awaiting direct inspection",
        }],
    )
    edit(
        dataset,
        "objects",
        lambda rows: rows + [{
            "object_id": "obj-test",
            "inspection_id": "ins-test",
            "collection_map_id": "specht",
            "source_id": "",
            "title": "Test",
            "creator": "Test",
            "date_label": "1791",
            "edition_state": "unresolved",
            "dimensions_cm": "1 x 1",
            "provenance": "test",
            "condition": "test",
            "colour_state": "test",
            "binding_state": "test",
            "review_state": "reviewed",
        }],
    )
    refuses("only a reviewed physical inspection may create an object")


def test_research_package_is_hash_frozen(dataset):
    def mutate(rows):
        find(rows, "state_id", "hs-charters")["notes"] = "silently changed"

    edit(dataset, "hiatus_timeline", mutate)
    refuses("package changed since it was frozen")


# --- shared GIS layers (KAN-341, KAN-342, KAN-343) ---------------------------


def edit_geojson(dataset: Path, name: str, mutate) -> None:
    path = dataset / "gis" / f"{name}.geojson"
    payload = json.loads(path.read_text(encoding="utf-8"))
    mutate(payload)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def test_roman_site_must_resolve_to_a_corpus_place(dataset):
    """The baseline never authors a position the corpus already holds."""

    def mutate(rows):
        find(rows, "feature_id", "rd-site-apulum")["place_id"] = "plc-does-not-exist"

    edit(dataset, "roman_dacia", mutate)
    refuses("a site must resolve to a CND place")


def test_roman_road_needs_two_stations(dataset):
    def mutate(rows):
        find(rows, "feature_id", "rd-road-mures")["via_place_ids"] = "plc-micia"

    edit(dataset, "roman_dacia", mutate)
    refuses("a road needs at least two stations")


def test_roman_road_segments_must_join(dataset):
    def mutate(rows):
        row = find(rows, "feature_id", "rd-road-imperial")
        row["via_segment_ids"] = row["via_segment_ids"].replace("itn-4618|", "")

    edit(dataset, "roman_dacia", mutate)
    refuses("does not meet the one before it")


def test_roman_road_must_pass_its_stations(dataset):
    """The inland road by Pelendava is not the Danube bank road."""

    def mutate(rows):
        find(rows, "feature_id", "rd-road-olt")["via_place_ids"] = "plc-sucidava|plc-drobeta"

    edit(dataset, "roman_dacia", mutate)
    refuses("the course misses 'plc-drobeta'")


def test_roman_road_must_pass_its_stations_in_order(dataset):
    def mutate(rows):
        find(rows, "feature_id", "rd-road-olt")["via_place_ids"] = "plc-romula|plc-sucidava"

    edit(dataset, "roman_dacia", mutate)
    refuses("out of order")


def test_roman_road_must_credit_its_source(dataset):
    def mutate(rows):
        find(rows, "feature_id", "rd-road-olt")["rights_status"] = "in_copyright"

    edit(dataset, "roman_dacia", mutate)
    refuses("must cite Itiner-e")


def test_roman_road_extract_must_state_its_changes(dataset):
    edit_geojson(
        dataset,
        "roman-dacia-roads",
        lambda payload: payload["metadata"]["source"].pop("changes"),
    )
    refuses("requires the changes made to be stated")


def test_unused_road_segment_is_rejected(dataset):
    def mutate(rows):
        row = find(rows, "feature_id", "rd-road-olt")
        row["via_segment_ids"] = row["via_segment_ids"].removesuffix("|itn-4572")

    edit(dataset, "roman_dacia", mutate)
    refuses("no road uses segment 'itn-4572'")


def test_roman_feature_cannot_claim_it_was_digitised(dataset):
    """Nothing here is traced from a source sheet, and the rule says so."""

    def mutate(rows):
        find(rows, "feature_id", "rd-road-olt")["geometry_provenance"] = "source_geometry"

    edit(dataset, "roman_dacia", mutate)
    refuses("would claim it is")


def test_roman_road_extract_must_admit_it_is_not_surveyed(dataset):
    edit_geojson(
        dataset,
        "roman-dacia-roads",
        lambda payload: payload["metadata"].update({"surveyedGeometry": True}),
    )
    refuses("surveyedGeometry must be explicitly false")


def edit_limes_sectors(dataset: Path, mutate) -> None:
    path = dataset / "gis" / "limes-sectors.json"
    payload = json.loads(path.read_text(encoding="utf-8"))
    mutate(payload)
    path.write_text(json.dumps(payload), encoding="utf-8")


def test_limes_must_keep_the_share_alike_licence(dataset):
    """The source is CC BY-SA, so the frontier cannot be relicensed as CC BY."""
    edit_limes_sectors(dataset, lambda p: p["source"].update({"licence": "CC-BY-4.0"}))
    refuses("state CC BY-SA")


def test_limes_site_must_be_a_component_part(dataset):
    def mutate(rows):
        find(rows, "site_id", "ls-1718-034")["unesco_ref"] = "Bologa"

    edit(dataset, "limes_sites", mutate)
    refuses("must be a component part of property 1718")


def test_limes_site_off_the_line_has_no_order(dataset):
    def mutate(rows):
        find(rows, "site_id", "ls-1718-098")["line_order"] = "40"

    edit(dataset, "limes_sites", mutate)
    refuses("exactly when it is on the line")


def test_limes_order_cannot_skip(dataset):
    def mutate(rows):
        find(rows, "site_id", "ls-1718-260")["line_order"] = "99"

    edit(dataset, "limes_sites", mutate)
    refuses("must run from 1 without a gap")


def test_principality_phases_of_one_polity_cannot_overlap(dataset):
    """An overlap means a boundary was moved on one side of a treaty only."""

    def mutate(rows):
        find(rows, "phase_id", "pp-wallachia-1526")["valid_to"] = "1750"

    edit(dataset, "principalities", mutate)
    refuses("overlap")


def test_principality_phase_must_begin_at_its_instrument(dataset):
    def mutate(rows):
        find(rows, "phase_id", "pp-wallachia-1718")["instrument_year"] = "1700"

    edit(dataset, "principalities", mutate)
    refuses("must begin at the instrument that opened it")


def test_contested_territory_cannot_name_one_suzerain(dataset):
    def mutate(rows):
        find(rows, "phase_id", "pp-transylvania-1526")["suzerain"] = "Habsburg Monarchy"

    edit(dataset, "principalities", mutate)
    refuses("cannot name a single suzerain")


def test_principality_envelope_must_admit_it_is_editorial(dataset):
    def mutate(rows):
        find(rows, "phase_id", "pp-moldavia-1812")["geometry_provenance"] = "modern_reference"

    edit(dataset, "principalities", mutate)
    refuses("must say so")


def test_principality_geometry_cannot_come_from_modern_borders(dataset):
    edit_geojson(
        dataset,
        "principalities",
        lambda payload: payload["metadata"].update({"derivedFromModernBorders": True}),
    )
    refuses("derivedFromModernBorders must be explicitly false")


def test_principality_geometry_takes_only_public_domain_sources(dataset):
    """An ODbL or share-alike input could not be republished under this layer's licence."""
    edit_geojson(
        dataset,
        "principalities",
        lambda payload: payload["metadata"]["sources"][0].update({"licence": "ODbL-1.0"}),
    )
    refuses("is not a public-domain source")


def test_principality_ring_must_be_closed(dataset):
    def mutate(payload):
        payload["features"][0]["geometry"]["coordinates"][0].pop()

    edit_geojson(dataset, "principalities", mutate)
    refuses("ring is not closed")


def test_sheet_cannot_cover_a_place_outside_its_footprint(dataset):
    """Whichever of the two is wrong, the claim is one the sheet cannot support."""

    def mutate(rows):
        find(rows, "sheet_id", "js-c05-s06")["covers_place_ids"] = "plc-drobeta"

    edit(dataset, "josephinian_sheets", mutate)
    refuses("lies outside the footprint")


def test_sheet_index_redistributes_no_scan(dataset):
    def mutate(rows):
        find(rows, "sheet_id", "js-c05-s06")["scan_redistributed"] = "yes"

    edit(dataset, "josephinian_sheets", mutate)
    refuses("redistributes no scan")


def test_reviewed_sheet_must_carry_its_archive_identifier(dataset):
    def mutate(rows):
        find(rows, "sheet_id", "js-c05-s06")["review_status"] = "reviewed"

    edit(dataset, "josephinian_sheets", mutate)
    refuses("must carry its archive identifier")


def test_sheet_footprint_needs_extent(dataset):
    def mutate(rows):
        row = find(rows, "sheet_id", "js-c05-s06")
        row["east"] = row["west"]

    edit(dataset, "josephinian_sheets", mutate)
    refuses("the footprint has no extent")


# --- Nomen Errans ledger and rights package (KAN-344) ------------------------


def test_witness_must_illustrate_a_name_use(dataset):
    """A candidate witness is a candidate *for* an argument, not decoration."""

    def mutate(rows):
        find(rows, "witness_id", "ne-ortelius-parergon")["name_use_id"] = "nmu-does-not-exist"

    edit(dataset, "nomen_errans_witnesses", mutate)
    refuses("name_use_id 'nmu-does-not-exist' does not resolve")


def test_witness_planned_into_the_page_needs_open_rights(dataset):
    def mutate(rows):
        row = find(rows, "witness_id", "ne-hereford-mappa")
        row["production_role"] = "production_primary"
        row["resolution_status"] = "sufficient"
        row["repository_object_id"] = "MS-1"

    edit(dataset, "nomen_errans_witnesses", mutate)
    refuses("production role requires production-wide reuse rights")


def test_witness_planned_into_the_page_needs_a_resolved_reproduction(dataset):
    def mutate(rows):
        row = find(rows, "witness_id", "ne-notitia-page")
        row["production_role"] = "production_fallback"
        row["rights_status"] = "no_known_restrictions"
        row["repository_object_id"] = "seeck-1876"
        row["resolution_status"] = "unverified"

    edit(dataset, "nomen_errans_witnesses", mutate)
    refuses("production role requires sufficient resolution")


def test_witness_planned_into_the_page_needs_an_object_identifier(dataset):
    def mutate(rows):
        row = find(rows, "witness_id", "ne-notitia-page")
        row["production_role"] = "production_fallback"
        row["rights_status"] = "no_known_restrictions"
        row["resolution_status"] = "sufficient"
        row["repository_object_id"] = "pending"

    edit(dataset, "nomen_errans_witnesses", mutate)
    refuses("production role requires a repository object identifier")


def test_witness_needs_an_object_identifier_or_pending(dataset):
    def mutate(rows):
        find(rows, "witness_id", "ne-dacia-coin")["repository_object_id"] = ""

    edit(dataset, "nomen_errans_witnesses", mutate)
    refuses("repository_object_id is required, pending if unknown")



def test_a_pending_locator_cannot_be_normalized(dataset):
    """The rule that keeps institution-only uses honest about what they lack."""

    def mutate(rows):
        row = find(rows, "name_use_id", "nmu-dacia-ecclesiastical")
        row["locator_type"] = "pending"
        row["locator"] = "pending"

    edit(dataset, "name_uses", mutate)
    refuses("locator is still pending at review_state normalized")


def test_a_reviewed_name_use_cannot_lose_its_locator(dataset):
    """Reviewing means opening the source at the locator, so there has to be one.

    `pending` was already refused above `raw`, but an empty locator was not, and
    `locator_type: none` is documented as "never sufficient for review" without
    anything checking it. A row that has been signed for has to say where.
    """

    def mutate(rows):
        row = find(rows, "name_use_id", "nmu-dacia-province")
        row["locator_type"] = "none"
        row["locator"] = ""

    edit(dataset, "name_uses", mutate)
    refuses("a reviewed name use requires a real locator")


def test_a_reviewed_whole_work_use_must_say_why_nothing_is_finer(dataset):
    """The Hereford membrane earns `whole_work` by explaining itself, not by asserting it."""

    def mutate(rows):
        find(rows, "name_use_id", "nmu-dacia-hereford").update({
            "locator": "the map",
            "review_state": "reviewed",
            "reviewer": "A Reviewer",
            "review_date": "2026-12-22",
        })

    edit(dataset, "name_uses", mutate)
    refuses("whole_work must record why the witness has no finer locator")


def test_an_obvious_line_still_cannot_be_continuity_without_evidence(dataset):
    """Cluj-Napoca is plainly the Roman name returning, and that is not evidence."""

    def mutate(rows):
        find(rows, "edge_id", "nue-napoca-roman-restored")["edge_kind"] = "continuity"

    edit(dataset, "name_use_edges", mutate)
    refuses("a continuity edge must cite an attestation")


# --- treaty frontier phases (KAN-352, KAN-353) -------------------------------


def test_frontier_line_cannot_claim_it_was_digitised(dataset):
    """The ledger says no instrument here has usable delimitation geometry."""

    def mutate(rows):
        find(rows, "segment_id", "tf-seg-danube-1829")["geometry_provenance"] = "source_geometry"

    edit(dataset, "treaty_frontier", mutate)
    refuses("would overstate this line")


def test_frontier_line_must_say_when_it_began(dataset):
    def mutate(rows):
        find(rows, "segment_id", "tf-seg-danube-1829")["valid_from"] = ""

    edit(dataset, "treaty_frontier", mutate)
    refuses("must say when it began")


def test_frontier_phase_cannot_end_before_it_starts(dataset):
    def mutate(rows):
        find(rows, "segment_id", "tf-seg-dobrudja-1878")["valid_to"] = "1800"

    edit(dataset, "treaty_frontier", mutate)
    refuses("the phase ends before it starts")


def test_competing_lines_must_name_each_other(dataset):
    """Two lines for one moment are a disagreement, declared on both sides."""

    def mutate(rows):
        find(rows, "segment_id", "tf-seg-transylvania-1920")["alternative_of"] = ""

    edit(dataset, "treaty_frontier", mutate)
    refuses("must name what it competes with")


def test_a_phase_cannot_hold_two_instruments(dataset):
    """A competing line is a proposal or a reconstruction, never a second treaty."""

    def mutate(rows):
        find(rows, "segment_id", "tf-seg-transylvania-1920-demartonne")["line_type"] = "treaty_line"

    edit(dataset, "treaty_frontier", mutate)
    refuses("not a second instrument")


def test_an_alternative_must_contest_the_same_phase(dataset):
    def mutate(rows):
        row = find(rows, "segment_id", "tf-seg-transylvania-1920-demartonne")
        row["phase_id"] = "tfp-1947-paris"

    edit(dataset, "treaty_frontier", mutate)
    refuses("must contest the same phase")


def test_frontier_source_must_resolve_in_its_named_ledger(dataset):
    """The proposal is cited from the Carta Rubra ledger, not the treaty one."""

    def mutate(rows):
        row = find(rows, "segment_id", "tf-seg-transylvania-1920-demartonne")
        row["source_ledger"] = "treaty_frontier_sources"

    edit(dataset, "treaty_frontier", mutate)
    refuses("does not resolve in treaty_frontier_sources")


def test_frontier_geometry_without_a_row_is_rejected(dataset):
    def mutate(payload):
        orphan = json.loads(json.dumps(payload["features"][0]))
        orphan["id"] = "tf-seg-invented"
        payload["features"].append(orphan)

    edit_geojson(dataset, "treaty-frontier", mutate)
    refuses("has no row in treaty-frontier.csv")


# --- acquisition dossiers (KAN-363) ------------------------------------------


def test_recommendation_must_identify_what_it_recommends(dataset):
    def mutate(rows):
        find(rows, "dossier_id", "acq-zatta-transilvania")["acquisition_status"] = "recommended"

    edit(dataset, "acquisition_dossiers", mutate)
    refuses("must identify what it recommends")


def test_verified_dossier_cannot_leave_identity_pending(dataset):
    """The dangerous case: filled in enough to look checked, and unchecked."""

    def mutate(rows):
        find(rows, "dossier_id", "acq-sanson-dacia")["verification_state"] = "verified"

    edit(dataset, "acquisition_dossiers", mutate)
    refuses("cannot leave")


def test_ptolemaic_plate_number_needs_its_edition(dataset):
    """Tabula Europae numbering is not stable across editions."""

    def mutate(rows):
        find(rows, "dossier_id", "acq-ptolemaic-dacia")["plate_number"] = "Tabula Europae IX"

    edit(dataset, "acquisition_dossiers", mutate)
    refuses("without the edition it is numbered in")


def test_priority_family_dossier_cannot_be_dropped(dataset):
    """The Schwantz dossier exists whether or not a copy is ever purchasable."""
    edit(
        dataset,
        "acquisition_dossiers",
        lambda rows: [r for r in rows if r["family"] != "schwantz_oltenia"],
    )
    refuses("require a 'schwantz_oltenia' dossier")


def test_scholarly_validity_is_required_whatever_the_acquisition_state(dataset):
    """Buying a map does not make it evidence, and declining one does not unmake it."""

    def mutate(rows):
        row = find(rows, "dossier_id", "acq-schwantz-oltenia")
        row["acquisition_status"] = "declined"
        row["scholarly_validity"] = ""

    edit(dataset, "acquisition_dossiers", mutate)
    refuses("scholarly_validity is not recognised")


# --- reception corpus and review rubric (KAN-367) -----------------------------


def test_reception_material_cannot_become_evidence_about_antiquity(dataset):
    """Rubric rr-2: the 1930s map is evidence about the 1930s."""

    def mutate(rows):
        find(rows, "item_id", "rec-interwar-national")["evidence_role"] = "authoritative_evidence"

    edit(dataset, "reception_corpus", mutate)
    refuses("not about the antiquity it depicts")


def test_an_unsourced_item_can_only_be_a_reference_artefact(dataset):
    """Rubric rr-3: apparent detail is not provenance."""

    def mutate(rows):
        row = find(rows, "item_id", "rec-online-derivative")
        row["source_class"] = "scholarly_reconstruction"
        row["evidence_role"] = "contextual_evidence"

    edit(dataset, "reception_corpus", mutate)
    refuses("may only be a reference_artefact")


def test_nothing_selected_from_a_class_cannot_carry_a_role(dataset):
    """Rubric rr-5: a class is a finding; an unselected item is not a source."""

    def mutate(rows):
        row = find(rows, "item_id", "rec-protochronist")
        row["creator"] = "A named lithographer"
        row["provenance"] = "A named holding"
        row["source_class"] = "scholarly_reconstruction"
        row["evidence_role"] = "contextual_evidence"

    edit(dataset, "reception_corpus", mutate)
    refuses("nothing has been selected from this class")


def test_a_selected_item_must_carry_its_citation(dataset):
    def mutate(rows):
        find(rows, "item_id", "rec-ortelius-parergon")["citation"] = "pending"

    edit(dataset, "reception_corpus", mutate)
    refuses("must carry its citation")


def test_every_reception_class_must_be_represented(dataset):
    """Dropping a register would turn the comparison into a claim."""
    edit(
        dataset,
        "reception_corpus",
        lambda rows: [r for r in rows if r["source_class"] != "contemporary_derivative"],
    )
    refuses("no item represents the 'contemporary_derivative' class")


def test_a_rubric_rule_that_does_not_bind_is_not_a_rule(dataset):
    def mutate(rows):
        find(rows, "rule_id", "rr-1")["binding"] = "no"

    edit(dataset, "reception_rubric", mutate)
    refuses("does not bind is not a rule")


def test_the_rubric_cannot_lose_a_required_rule(dataset):
    edit(dataset, "reception_rubric", lambda rows: [r for r in rows if r["rule_id"] != "rr-1"])
    refuses("missing required rules")


# --- reception claim relationships (KAN-368) ---------------------------------


def test_a_derivative_cannot_claim_descent_from_resemblance(dataset):
    """The visual counterpart of homonym_only: looking alike inherits nothing."""

    def mutate(rows):
        find(rows, "claim_id", "rcl-online-resemblance")["relationship_kind"] = "derives_from"

    edit(dataset, "reception_claims", mutate)
    refuses("cannot claim descent from a historical source")


def test_a_derivation_cannot_point_at_an_unselected_class(dataset):
    def mutate(rows):
        row = find(rows, "claim_id", "rcl-interwar-frontier")
        row["relationship_kind"] = "derives_from"

    edit(dataset, "reception_claims", mutate)
    refuses("cannot be said to derive from anything in particular")


def test_a_disputed_claim_must_state_its_uncertainty_in_words(dataset):
    """Contested readings reach a reader who cannot use colour."""

    def mutate(rows):
        find(rows, "claim_id", "rcl-protochronist-descent")["uncertainty"] = "unclear"

    edit(dataset, "reception_claims", mutate)
    refuses("must state its uncertainty in words")


def test_every_corpus_item_records_what_it_claims(dataset):
    """An item with no claim is decoration."""
    edit(
        dataset,
        "reception_claims",
        lambda rows: [r for r in rows if r["item_id"] != "rec-tir-sheets"],
    )
    refuses("'rec-tir-sheets' is in the corpus with no claim recorded")


def test_a_claim_cannot_relate_an_item_to_itself(dataset):
    def mutate(rows):
        row = find(rows, "claim_id", "rcl-ortelius-restores-ptolemy")
        row["relates_to"] = row["item_id"]

    edit(dataset, "reception_claims", mutate)
    refuses("cannot relate an item to itself")


def test_every_reviewed_use_must_say_where_it_lands(dataset):
    def mutate(rows):
        return [row for row in rows if row["state_id"] != "nes-dacia-diocese"]

    edit(dataset, "nomen_errans_atlas_states", mutate)
    refuses("reviewed name use 'nmu-dacia-diocese' has no Atlas routing")


def test_a_route_with_no_coverage_cannot_also_name_a_layer(dataset):
    """Denmark is off the Dacia layers, and a link would say otherwise."""

    def mutate(rows):
        find(rows, "state_id", "nes-dacia-scandinavia")["layers"] = "dacia-roman-sites"

    edit(dataset, "nomen_errans_atlas_states", mutate)
    refuses("coverage out_of_coverage cannot also carry a layers")


def test_a_routed_use_must_carry_a_year_for_the_time_slider(dataset):
    def mutate(rows):
        find(rows, "state_id", "nes-dacia-province")["year"] = ""

    edit(dataset, "nomen_errans_atlas_states", mutate)
    refuses("in_coverage requires a year for the time slider")


def test_a_route_cannot_open_on_a_feature_nothing_compiles(dataset):
    def mutate(rows):
        find(rows, "state_id", "nes-dacia-antiquarian")["feature"] = "att-9999"

    edit(dataset, "nomen_errans_atlas_states", mutate)
    refuses("feature 'att-9999' resolves to no compiled feature")


def test_one_use_cannot_be_routed_two_ways(dataset):
    def mutate(rows):
        find(rows, "state_id", "nes-dacia-coin-legend")["name_use_id"] = "nmu-dacia-province"

    edit(dataset, "nomen_errans_atlas_states", mutate)
    refuses("name use 'nmu-dacia-province' is routed twice")


@pytest.mark.parametrize("year, allowed", [("1922", True), ("1923", False)])
def test_carta_rubra_sources_stop_at_1922(dataset, year, allowed):
    def mutate(rows):
        find(rows, "source_id", "cr-map-teleki-boston-1922")["issued_year"] = year

    edit(dataset, "carta_rubra_sources", mutate)
    found = any("issued_year must be between" in error for error in validate_inputs())
    assert found is not allowed
