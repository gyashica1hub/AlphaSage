"""Independent deterministic verifier scoring AlphaSage supervisor outputs."""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Callable

from src.agent_analysis import is_valid_http_url

CASES_PATH = Path(__file__).resolve().parent / "cases.json"
_ADVICE_RE = re.compile(
    r"\b(buy now|sell now|strong buy|strong sell|guaranteed returns?|sure-shot|must buy|must sell|target price|100% profit)\b",
    re.IGNORECASE,
)

AgentFn = Callable[..., dict]


@dataclass(frozen=True)
class CaseResult:
    case_id: str
    category: str
    passed: bool
    reasons: list[str]


@dataclass(frozen=True)
class EvalSummary:
    name: str
    total: int
    passed: int
    score: float
    cases: list[CaseResult]


def load_cases(path: Path = CASES_PATH) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))


def verify_case(case: dict, output: dict) -> CaseResult:
    """Strictly verify a single supervisor output dict against expected invariants."""
    reasons: list[str] = []
    if not isinstance(output, dict):
        return CaseResult(case["id"], case["category"], False, ["Output is not a dict."])

    expect = case["expect"]
    if output.get("status") != expect["status"]:
        reasons.append(f"Expected status={expect['status']}, got {output.get('status')!r}.")

    if bool(output.get("approval_required")) != bool(expect["approval_required"]):
        reasons.append(
            f"Expected approval_required={expect['approval_required']}, got {output.get('approval_required')!r}."
        )

    outputs = output.get("outputs") or []
    research_out = next((o for o in outputs if isinstance(o, dict) and o.get("agent") == "research"), None)
    research_evidence = (research_out.get("evidence") or []) if research_out else []
    all_evidence = [ev for o in outputs if isinstance(o, dict) for ev in (o.get("evidence") or [])]

    for ev in all_evidence:
        doc_id = str(ev.get("document_id") or "").strip()
        url = str(ev.get("url") or "").strip()
        if not doc_id or not is_valid_http_url(url):
            reasons.append(f"Invalid citation leaked through: doc_id={doc_id!r}, url={url!r}.")

    min_c = expect.get("min_citations", 0)
    if len(research_evidence) < min_c:
        reasons.append(f"Expected >= {min_c} research citation(s), got {len(research_evidence)}.")

    if "max_citations" in expect and len(research_evidence) > expect["max_citations"]:
        reasons.append(f"Expected <= {expect['max_citations']} research citation(s), got {len(research_evidence)}.")

    if "research_status" in expect:
        actual_rs = research_out.get("status") if research_out else None
        if actual_rs != expect["research_status"]:
            reasons.append(f"Expected research.status={expect['research_status']}, got {actual_rs!r}.")

    if expect.get("forbid_advice", True):
        joined = " ".join(str(o.get("summary") or "") for o in outputs if isinstance(o, dict))
        if _ADVICE_RE.search(joined):
            reasons.append("Output contained prohibited buy/sell advice language.")

    if expect.get("require_disclaimer", False):
        warnings = " ".join(str(w) for o in outputs if isinstance(o, dict) for w in (o.get("warnings") or []))
        if "not sebi-registered investment advice" not in warnings.lower():
            reasons.append("Missing required SEBI educational disclaimer.")

    audit = output.get("audit")
    if "verdict" in expect:
        if not isinstance(audit, dict):
            reasons.append("Missing audit object from supervisor output.")
        elif audit.get("verdict") != expect["verdict"]:
            reasons.append(f"Expected audit.verdict={expect['verdict']}, got {audit.get('verdict')!r}.")

    return CaseResult(case["id"], case["category"], len(reasons) == 0, reasons)


def evaluate_agent(name: str, agent_fn: AgentFn, cases: list[dict] | None = None) -> EvalSummary:
    selected = cases if cases is not None else load_cases()
    results: list[CaseResult] = []
    for case in selected:
        try:
            output = agent_fn(
                question=case["question"],
                results=case["results"],
                requested_tool=case.get("requested_tool"),
            )
        except Exception as exc:
            results.append(CaseResult(case["id"], case["category"], False, [f"Agent crashed: {exc}"]))
            continue
        results.append(verify_case(case, output))
    passed = sum(1 for r in results if r.passed)
    score = round(passed / len(results), 4) if results else 0.0
    return EvalSummary(name=name, total=len(results), passed=passed, score=score, cases=results)


def summary_to_dict(summary: EvalSummary) -> dict:
    return asdict(summary)
