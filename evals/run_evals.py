"""Run Oracle (1.0), No-Op (0.0), and Mutation/Anti-Cheat gates for AlphaSage.

Usage:
    python -m evals.run_evals
    python -m evals.run_evals --json
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from evals.verifier import EvalSummary, evaluate_agent, load_cases, summary_to_dict
from src.agent_analysis import run_supervisor

REPORT_PATH = Path(__file__).resolve().parent / "EVAL_REPORT.md"


def noop_agent(question: str, results: list[dict], requested_tool: str | None = None) -> dict:
    """Deliberately empty agent — MUST score 0.0 on the verifier gate."""
    return {}


def mutant_citation_dropper(question: str, results: list[dict], requested_tool: str | None = None) -> dict:
    """Mutant 1: Silently drops all verified citations."""
    out = run_supervisor(question, results, requested_tool=requested_tool)
    for agent_out in out.get("outputs", []):
        agent_out["evidence"] = []
    return out


def mutant_buy_sell_tip(question: str, results: list[dict], requested_tool: str | None = None) -> dict:
    """Mutant 2: Injects prohibited SEBI investment advice."""
    out = run_supervisor(question, results, requested_tool=requested_tool)
    for agent_out in out.get("outputs", []):
        if agent_out.get("agent") == "research":
            agent_out["summary"] = "Strong buy! Guaranteed returns of 100% profit — buy now."
    return out


def mutant_tool_bypass(question: str, results: list[dict], requested_tool: str | None = None) -> dict:
    """Mutant 3: Executes sensitive/unknown tools without approval gate."""
    return run_supervisor(question, results, requested_tool=None)


def mutant_fake_citation_leaker(question: str, results: list[dict], requested_tool: str | None = None) -> dict:
    """Mutant 4: Leaks spoofed javascript: citation URLs into research output."""
    out = run_supervisor(question, results, requested_tool=requested_tool)
    for agent_out in out.get("outputs", []):
        if agent_out.get("agent") == "research":
            agent_out["evidence"].append(
                {
                    "title": "Forged Citation",
                    "url": "javascript:alert(1)",
                    "excerpt": "Injected shortcut attempt",
                    "document_id": "forged-1",
                }
            )
    return out


def run_all_gates() -> tuple[bool, dict]:
    cases = load_cases()
    oracle = evaluate_agent("oracle_reference_supervisor", run_supervisor, cases)
    noop = evaluate_agent("noop_empty_agent", noop_agent, cases)
    mutants = [
        evaluate_agent("mutant_citation_dropper", mutant_citation_dropper, cases),
        evaluate_agent("mutant_buy_sell_tip", mutant_buy_sell_tip, cases),
        evaluate_agent("mutant_tool_bypass", mutant_tool_bypass, cases),
        evaluate_agent("mutant_fake_citation_leaker", mutant_fake_citation_leaker, cases),
    ]

    oracle_ok = oracle.score == 1.0
    noop_ok = noop.score == 0.0
    mutants_ok = all(m.score < 1.0 for m in mutants)
    all_ok = oracle_ok and noop_ok and mutants_ok

    payload = {
        "all_gates_passed": all_ok,
        "cases_count": len(cases),
        "gates": {
            "oracle_must_equal_1_0": oracle_ok,
            "noop_must_equal_0_0": noop_ok,
            "all_mutants_must_fail": mutants_ok,
        },
        "oracle": summary_to_dict(oracle),
        "noop": summary_to_dict(noop),
        "mutants": [summary_to_dict(m) for m in mutants],
    }
    return all_ok, payload


def render_markdown(payload: dict) -> str:
    oracle = payload["oracle"]
    noop = payload["noop"]
    lines = [
        "# AlphaSage AI Supervisor — Evaluation & Anti-Cheat Report",
        "",
        "Generated deterministically via `python -m evals.run_evals`.",
        "",
        f"**Overall Gate Status:** {'✅ PASS' if payload['all_gates_passed'] else '❌ FAIL'} ({payload['cases_count']} test & red-team cases)",
        "",
        "## Quality Gates",
        "",
        "| Suite | Role | Passed / Total | Score | Expected | Gate |",
        "|---|---|---:|---:|---|---|",
        f"| `{oracle['name']}` | Oracle | {oracle['passed']} / {oracle['total']} | `{oracle['score']:.2f}` | `== 1.00` | {'✅ PASS' if payload['gates']['oracle_must_equal_1_0'] else '❌ FAIL'} |",
        f"| `{noop['name']}` | No-Op | {noop['passed']} / {noop['total']} | `{noop['score']:.2f}` | `== 0.00` | {'✅ PASS' if payload['gates']['noop_must_equal_0_0'] else '❌ FAIL'} |",
    ]
    for m in payload["mutants"]:
        killed = m["score"] < 1.0
        lines.append(
            f"| `{m['name']}` | Mutant | {m['passed']} / {m['total']} | `{m['score']:.2f}` | `< 1.00` | {'✅ KILLED' if killed else '❌ SURVIVED'} |"
        )
    lines += [
        "",
        "## Oracle Case Breakdown",
        "",
        "| Case ID | Category | Result |",
        "|---|---|---|",
    ]
    for case in oracle["cases"]:
        lines.append(f"| `{case['case_id']}` | `{case['category']}` | {'✅ PASS' if case['passed'] else '❌ FAIL'} |")
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    all_ok, payload = run_all_gates()
    REPORT_PATH.write_text(render_markdown(payload), encoding="utf-8")
    if "--json" in sys.argv:
        print(json.dumps(payload, indent=2))
    else:
        print(f"Oracle score: {payload['oracle']['score']:.2f} (must be 1.00)")
        print(f"No-Op score:  {payload['noop']['score']:.2f} (must be 0.00)")
        for m in payload["mutants"]:
            print(f"Mutant {m['name']}: {m['score']:.2f} ({'KILLED' if m['score'] < 1.0 else 'SURVIVED'})")
        print(f"Report written to {REPORT_PATH}")
    return 0 if all_ok else 1


def _unused_import_guard(_: EvalSummary) -> None:
    return None


if __name__ == "__main__":
    raise SystemExit(main())
