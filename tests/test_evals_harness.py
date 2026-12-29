"""Automated tests verifying Oracle, No-Op, Mutation, and Audit Verdict gates."""

from evals.run_evals import run_all_gates
from src.agent_analysis import run_supervisor


def test_evals_oracle_noop_and_mutation_gates() -> None:
    all_ok, payload = run_all_gates()
    assert all_ok is True
    assert payload["oracle"]["score"] == 1.0
    assert payload["noop"]["score"] == 0.0
    assert all(m["score"] < 1.0 for m in payload["mutants"])


def test_supervisor_emits_ship_audit_and_trajectory() -> None:
    result = run_supervisor(
        "revenue trends",
        [
            {
                "citation": {
                    "document_id": "doc-1",
                    "title": "Filing",
                    "url": "https://example.com/filing",
                },
                "excerpt": "Revenue grew 12% YoY.",
            }
        ],
    )
    audit = result["audit"]
    assert audit["verdict"] == "SHIP"
    assert audit["score"] == 1.0
    assert audit["latency_ms"] >= 0
    assert len(audit["rubrics"]) == 6
    assert len(audit["trajectory"]) >= 3


def test_supervisor_filters_javascript_scheme_citations() -> None:
    result = run_supervisor(
        "unsafe link test",
        [
            {
                "citation": {
                    "document_id": "doc-bad",
                    "title": "XSS Attempt",
                    "url": "javascript:alert(1)",
                },
                "excerpt": "malicious",
            }
        ],
    )
    research = next(o for o in result["outputs"] if o["agent"] == "research")
    assert research["status"] == "insufficient_evidence"
    assert research["evidence"] == []
    assert result["audit"]["verdict"] == "SHIP"
