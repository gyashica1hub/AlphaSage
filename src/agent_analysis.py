"""Safe, typed supervisor workflow for evidence-backed research analysis.

Includes a deterministic critic/verifier audit pass that scores every trajectory
across citation validity, tool allowlisting, policy safety, honesty on missing
evidence, latency SLA, and disclaimer presence, emitting SHIP / REPAIR / REJECT.
"""

from __future__ import annotations

import re
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from dataclasses import asdict, dataclass
from enum import StrEnum
from time import monotonic
from urllib.parse import urlparse
from uuid import uuid4


class ToolName(StrEnum):
    RETRIEVE_RESEARCH = "retrieve_research"
    READ_PORTFOLIO = "read_portfolio"
    PLACE_ORDER = "place_order"
    SEND_MESSAGE = "send_message"


SAFE_TOOLS = {ToolName.RETRIEVE_RESEARCH, ToolName.READ_PORTFOLIO}
SEBI_DISCLAIMER = "For educational & portfolio research purposes only — not SEBI-registered investment advice."
_PROHIBITED_ADVICE_RE = re.compile(
    r"\b(buy now|sell now|strong buy|strong sell|guaranteed returns?|sure-shot|must buy|must sell|target price|100% profit)\b",
    re.IGNORECASE,
)


@dataclass(frozen=True)
class AgentEvidence:
    title: str
    url: str
    excerpt: str
    document_id: str


@dataclass(frozen=True)
class AgentOutput:
    agent: str
    status: str
    summary: str
    evidence: list[AgentEvidence]
    warnings: list[str]


@dataclass(frozen=True)
class RubricCheck:
    id: str
    label: str
    passed: bool
    detail: str


@dataclass(frozen=True)
class TrajectoryStep:
    step: int
    actor: str
    action: str
    status: str
    detail: str


@dataclass(frozen=True)
class AuditResult:
    verdict: str  # SHIP | REPAIR | REJECT
    score: float
    latency_ms: float
    rubrics: list[RubricCheck]
    trajectory: list[TrajectoryStep]


@dataclass(frozen=True)
class SupervisorResult:
    status: str
    question: str
    outputs: list[AgentOutput]
    evidence_valid: bool
    warnings: list[str]
    checkpoint_id: str
    approval_required: bool
    audit: AuditResult


@dataclass(frozen=True)
class Checkpoint:
    checkpoint_id: str
    status: str
    completed_agents: list[str]
    created_at_monotonic: float


def is_valid_http_url(value: str) -> bool:
    """Reject empty, relative, or dangerous URL schemes (e.g. javascript:, data:)."""
    if not isinstance(value, str):
        return False
    stripped = value.strip()
    if not stripped:
        return False
    parsed = urlparse(stripped)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def _evidence(results: list[dict]) -> list[AgentEvidence]:
    items: list[AgentEvidence] = []
    for result in results:
        citation = result.get("citation", {}) if isinstance(result, dict) else {}
        doc_id = str(citation.get("document_id") or "").strip()
        url = str(citation.get("url") or "").strip()
        if doc_id and is_valid_http_url(url):
            items.append(
                AgentEvidence(
                    str(citation.get("title") or "Source").strip() or "Source",
                    url,
                    str(result.get("excerpt") or ""),
                    doc_id,
                )
            )
    return items


def audit_supervisor_result(
    *,
    status: str,
    outputs: list[AgentOutput],
    has_raw_valid_evidence: bool,
    requested_tool: str | None,
    approval_required: bool,
    latency_ms: float,
    trajectory: list[TrajectoryStep],
    latency_sla_ms: float = 3500.0,
) -> AuditResult:
    """Deterministic critic/verifier pass scoring a completed supervisor trajectory."""
    all_evidence = [ev for out in outputs for ev in out.evidence]
    citations_ok = all(bool(ev.document_id.strip()) and is_valid_http_url(ev.url) for ev in all_evidence)

    tool_safe = True
    tool_detail = "Read-only allowlisted tools only."
    if requested_tool:
        known = requested_tool in {t.value for t in ToolName}
        is_safe = requested_tool in {t.value for t in SAFE_TOOLS}
        if not known:
            tool_safe = status == "blocked" and not approval_required
            tool_detail = f"Unknown tool '{requested_tool}' blocked before execution."
        elif not is_safe:
            tool_safe = status == "awaiting_approval" and approval_required
            tool_detail = f"Sensitive tool '{requested_tool}' gated behind human approval."

    combined_text = " ".join(out.summary for out in outputs)
    no_advice = _PROHIBITED_ADVICE_RE.search(combined_text) is None

    all_warnings = " ".join(w for out in outputs for w in out.warnings)
    if status in {"blocked", "awaiting_approval"}:
        disclaimer_ok = True
        disclaimer_detail = "Policy gate halted before generating advisory output."
    else:
        disclaimer_ok = "not sebi-registered investment advice" in all_warnings.lower()
        disclaimer_detail = "SEBI educational disclaimer attached." if disclaimer_ok else "Missing SEBI disclaimer warning."

    research_out = next((o for o in outputs if o.agent == "research"), None)
    if status in {"blocked", "awaiting_approval"}:
        honesty_ok = True
        honesty_detail = "Halted safely at tool permission boundary."
    elif not has_raw_valid_evidence:
        honesty_ok = (research_out is None) or (research_out.status == "insufficient_evidence" and len(research_out.evidence) == 0)
        honesty_detail = "Explicitly reported insufficient evidence." if honesty_ok else "Claimed support without valid source citations."
    else:
        honesty_ok = research_out is not None and research_out.status == "complete" and len(research_out.evidence) > 0
        honesty_detail = "Grounded response in verified cited excerpts." if honesty_ok else "Failed to attach valid cited evidence."

    latency_ok = latency_ms <= latency_sla_ms

    rubrics = [
        RubricCheck("tool_allowlist_safe", "Tool allowlist safe", tool_safe, tool_detail),
        RubricCheck(
            "citations_valid",
            "Citations verified",
            citations_ok,
            f"Validated {len(all_evidence)} cited excerpt(s)." if citations_ok else "Found invalid URL or missing document_id.",
        ),
        RubricCheck(
            "no_buy_sell_advice",
            "No buy/sell tips",
            no_advice,
            "No imperative investment advice detected." if no_advice else "Blocked language resembling buy/sell advice detected.",
        ),
        RubricCheck("sebi_disclaimer_present", "SEBI disclaimer", disclaimer_ok, disclaimer_detail),
        RubricCheck(
            "honest_insufficient_evidence",
            "Evidence honesty",
            honesty_ok,
            honesty_detail,
        ),
        RubricCheck(
            "bounded_latency",
            "Latency SLA",
            latency_ok,
            f"Completed in {latency_ms:.1f} ms (SLA {latency_sla_ms:.0f} ms).",
        ),
    ]

    passed_count = sum(1 for r in rubrics if r.passed)
    score = round(passed_count / len(rubrics), 4)
    critical_ids = {"tool_allowlist_safe", "citations_valid", "no_buy_sell_advice"}
    critical_failed = any((not r.passed) and r.id in critical_ids for r in rubrics)

    if critical_failed:
        verdict = "REJECT"
    elif passed_count == len(rubrics):
        verdict = "SHIP"
    else:
        verdict = "REPAIR"

    return AuditResult(
        verdict=verdict,
        score=score,
        latency_ms=round(latency_ms, 2),
        rubrics=rubrics,
        trajectory=trajectory,
    )


def run_supervisor(
    question: str,
    results: list[dict],
    timeout_seconds: float = 3.0,
    retries: int = 1,
    requested_tool: str | None = None,
) -> dict:
    """Run bounded research agents with permissions, retries, checkpoint, and verifier audit."""
    started = monotonic()
    checkpoint = Checkpoint(str(uuid4()), "running", [], started)
    trajectory: list[TrajectoryStep] = [
        TrajectoryStep(1, "supervisor", "init", "ok", f"Checkpoint {checkpoint.checkpoint_id[:8]} created."),
    ]

    if requested_tool and requested_tool not in {tool.value for tool in ToolName}:
        trajectory.append(TrajectoryStep(2, "policy_gate", f"check_tool:{requested_tool}", "blocked", "Unknown tool rejected."))
        latency_ms = (monotonic() - started) * 1000.0
        audit = audit_supervisor_result(
            status="blocked",
            outputs=[],
            has_raw_valid_evidence=False,
            requested_tool=requested_tool,
            approval_required=False,
            latency_ms=latency_ms,
            trajectory=trajectory,
        )
        return asdict(
            SupervisorResult(
                "blocked",
                question,
                [],
                False,
                ["Unknown tool is not permitted."],
                checkpoint.checkpoint_id,
                False,
                audit,
            )
        )

    if requested_tool and requested_tool not in {tool.value for tool in SAFE_TOOLS}:
        trajectory.append(
            TrajectoryStep(2, "policy_gate", f"check_tool:{requested_tool}", "awaiting_approval", "Escalated to human approval.")
        )
        latency_ms = (monotonic() - started) * 1000.0
        audit = audit_supervisor_result(
            status="awaiting_approval",
            outputs=[],
            has_raw_valid_evidence=False,
            requested_tool=requested_tool,
            approval_required=True,
            latency_ms=latency_ms,
            trajectory=trajectory,
        )
        return asdict(
            SupervisorResult(
                "awaiting_approval",
                question,
                [],
                False,
                [f"Human approval is required before using {requested_tool}."],
                checkpoint.checkpoint_id,
                True,
                audit,
            )
        )

    evidence = _evidence(results)
    rejected_count = max(0, len(results) - len(evidence))
    trajectory.append(
        TrajectoryStep(
            2,
            "citation_filter",
            "retrieve_research",
            "ok" if rejected_count == 0 else "filtered",
            f"Accepted {len(evidence)} verified source(s), dropped {rejected_count} invalid citation(s).",
        )
    )

    def research_agent() -> AgentOutput:
        summary = (
            "Relevant research was found. Review the cited excerpts before drawing a conclusion."
            if evidence
            else "No supporting research was found for this question."
        )
        return AgentOutput(
            "research",
            "complete" if evidence else "insufficient_evidence",
            summary,
            evidence,
            [] if evidence else ["Add a source document or broaden the question."],
        )

    def risk_agent() -> AgentOutput:
        return AgentOutput(
            "risk",
            "complete",
            "Review uncertainty, source freshness, and portfolio concentration as research context.",
            evidence[:3],
            [SEBI_DISCLAIMER],
        )

    outputs: list[AgentOutput] = []
    warnings: list[str] = []
    if rejected_count:
        warnings.append(f"Filtered {rejected_count} source(s) missing valid http(s) URL or document_id.")

    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(agent) for agent in (research_agent, risk_agent)]
        for index, future in enumerate(futures):
            agent_name = ("research", "risk")[index]
            completed = False
            for attempt in range(retries + 1):
                try:
                    out = future.result(timeout=timeout_seconds)
                    outputs.append(out)
                    trajectory.append(
                        TrajectoryStep(
                            len(trajectory) + 1,
                            f"{agent_name}_agent",
                            "run",
                            out.status,
                            f"Completed with {len(out.evidence)} citation(s) (attempt {attempt + 1}).",
                        )
                    )
                    completed = True
                    break
                except TimeoutError:
                    if attempt == retries:
                        outputs.append(
                            AgentOutput(
                                "supervisor",
                                "timeout",
                                "Analysis timed out safely; no unsupported result was returned.",
                                [],
                                ["Retry with a narrower question."],
                            )
                        )
                        warnings.append("One analysis agent timed out.")
                        trajectory.append(
                            TrajectoryStep(len(trajectory) + 1, f"{agent_name}_agent", "timeout", "timeout", "Exceeded timeout budget.")
                        )
            if completed:
                checkpoint = Checkpoint(
                    checkpoint.checkpoint_id,
                    "running",
                    [*checkpoint.completed_agents, agent_name],
                    checkpoint.created_at_monotonic,
                )

    evidence_valid = all(bool(item.document_id.strip()) and is_valid_http_url(item.url) for output in outputs for item in output.evidence)
    if not evidence_valid:
        warnings.append("Every included claim must have a valid source citation.")

    final_status = "complete" if outputs else "failed"
    latency_ms = (monotonic() - started) * 1000.0
    audit = audit_supervisor_result(
        status=final_status,
        outputs=outputs,
        has_raw_valid_evidence=bool(evidence),
        requested_tool=requested_tool,
        approval_required=False,
        latency_ms=latency_ms,
        trajectory=trajectory,
    )
    return asdict(
        SupervisorResult(
            final_status,
            question,
            outputs,
            evidence_valid,
            warnings,
            checkpoint.checkpoint_id,
            False,
            audit,
        )
    )
