"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, CheckCircle2, Cpu, Database, Lock, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import type { MarketDataStatus } from "../../lib/types";
import { getApiBase } from "../../lib/api";
import { FadeIn, ScrollReveal, SpotlightCard, StaggerGrid, StaggerItem } from "../ui/MotionPrimitives";

/**
 * Exposes strictly safe, non-sensitive runtime status & metrics:
 * - Public `/health` status + client-measured round-trip latency
 * - Public `/api/market-data/status` counters & cache TTLs
 * ZERO API keys, env secrets, or internal filesystem paths are ever displayed.
 */
export function SystemHealthView({ demoMode }: { demoMode: boolean }) {
  const [health, setHealth] = useState<"online" | "offline" | "checking">("checking");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [status, setStatus] = useState<MarketDataStatus | null>(null);
  const [checkedAt, setCheckedAt] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);

  const probe = useCallback(async () => {
    setRefreshing(true);
    const apiBase = getApiBase();
    const healthUrl = apiBase.endsWith("/api") ? `${apiBase.slice(0, -4)}/health` : "/health";
    const start = performance.now();
    try {
      const [hRes, sRes] = await Promise.all([
        fetch(healthUrl, { cache: "no-store" }),
        fetch(`${apiBase}/market-data/status`, { cache: "no-store" }),
      ]);
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setHealth(hRes.ok ? "online" : "offline");
      if (sRes.ok) {
        const data = (await sRes.json()) as MarketDataStatus;
        setStatus({
          provider_calls: Number(data.provider_calls || 0),
          provider_failures: Number(data.provider_failures || 0),
          cache_hits: Number(data.cache_hits || 0),
          persistent_cache_hits: Number(data.persistent_cache_hits || 0),
          providers: Array.isArray(data.providers) ? data.providers : [],
          quote_cache_ttl_seconds: Number(data.quote_cache_ttl_seconds || 30),
          history_cache_ttl_seconds: Number(data.history_cache_ttl_seconds || 900),
        });
      }
    } catch {
      setHealth("offline");
      setLatencyMs(null);
      setStatus(null);
    } finally {
      setCheckedAt(new Date().toLocaleTimeString());
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    probe();
  }, [probe]);

  const totalCacheHits = (status?.cache_hits || 0) + (status?.persistent_cache_hits || 0);
  const totalRequests = totalCacheHits + (status?.provider_calls || 0);
  const hitRate = totalRequests > 0 ? Math.round((totalCacheHits / totalRequests) * 100) : null;

  const pipelineSteps = [
    { name: "Indian API", role: "Primary NSE Quote", icon: Zap },
    { name: "Finnhub", role: "US / Global Fallback", icon: Activity },
    { name: "Yahoo Finance", role: "OHLCV & Resilience", icon: Database },
    { name: "2-Tier Cache", role: "RAM + Persistent DB", icon: Cpu },
  ];

  const guardrails = [
    {
      title: "Multi-Tenant Isolation",
      detail: "4 dedicated pytest suites verify portfolio, workspace, forecast, and research isolation between users.",
      tag: "Verified in CI",
    },
    {
      title: "Hardened Session Auth",
      detail: "Argon2 password hashing, HTTP-only signed cookies, OTP verification, and env-gated CORS/TLS flags.",
      tag: "Security",
    },
    {
      title: "Citation-Gated AI Supervisor",
      detail: "Parallel research & risk agents with strict tool allowlisting, timeouts, retries, and URL citation checks.",
      tag: "AI Safety",
    },
    {
      title: "Lean Container Architecture",
      detail: "FastAPI ships with API-only dependencies (no TensorFlow/Streamlit bloat) behind Caddy auto-HTTPS.",
      tag: "AWS Option A",
    },
  ];

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">
            <Activity size={12} /> Under The Hood
          </div>
          <h1>System health &amp; architecture.</h1>
          <p>
            Live read-only API telemetry, cache efficiency, and the engineering guardrails powering AlphaSage.
          </p>
        </div>
        <button className="secondary" onClick={probe} disabled={refreshing}>
          <RefreshCw size={15} /> {refreshing ? "Checking…" : "Run health probe"}
        </button>
      </FadeIn>

      <div className="disclaimer">
        <Lock size={15} />
        <span>
          <strong>Safe telemetry only.</strong> Displays public health, latency, and aggregate cache counters—never API keys, secrets, or server paths.
          {demoMode ? " Demo sandbox stays fully client-side." : ""}
        </span>
      </div>

      <StaggerGrid className="metric-grid">
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>API status</span>
            <strong className={health === "online" ? "positive" : health === "offline" ? "negative" : "muted"}>
              {health === "online" ? "Operational" : health === "offline" ? "Unreachable" : "Probing…"}
            </strong>
            <small>{checkedAt ? `Last checked ${checkedAt}` : "Checking /health"}</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Round-trip latency</span>
            <strong className="mono">{latencyMs == null ? "—" : `${latencyMs} ms`}</strong>
            <small>Browser → FastAPI /health</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Cache hit rate</span>
            <strong className="mono">{hitRate == null ? "—" : `${hitRate}%`}</strong>
            <small>
              {status
                ? `${totalCacheHits} hits · ${status.provider_calls} upstream calls`
                : "Start API to stream live counters"}
            </small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Cache TTL policy</span>
            <strong className="mono">
              {status ? `${status.quote_cache_ttl_seconds}s / ${Math.round(status.history_cache_ttl_seconds / 60)}m` : "30s / 15m"}
            </strong>
            <small>Quote TTL / 6M history TTL</small>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGrid>

      <ScrollReveal className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Resilience Pattern</div>
            <h2>Market data fallback pipeline</h2>
          </div>
          <span className="mono muted">
            {status ? `${status.provider_failures} upstream failure(s) gracefully handled` : "Ordered failover chain"}
          </span>
        </div>
        <div className="pipeline-flow">
          {pipelineSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div className="pipeline-step-wrap" key={step.name}>
                <SpotlightCard className="pipeline-node">
                  <div className="card-icon">
                    <Icon size={16} />
                  </div>
                  <strong>{step.name}</strong>
                  <small>{step.role}</small>
                </SpotlightCard>
                {i < pipelineSteps.length - 1 && (
                  <span className="pipeline-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </ScrollReveal>

      <ScrollReveal className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Production Discipline</div>
            <h2>Engineering guardrails</h2>
          </div>
        </div>
        <div className="guardrail-grid">
          {guardrails.map((item) => (
            <SpotlightCard key={item.title} className="guardrail-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <ShieldCheck size={17} style={{ color: "var(--positive)" }} />
                <span className="sentiment-pill positive">{item.tag}</span>
              </div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              <span className="mono muted" style={{ fontSize: 10.5, display: "inline-flex", alignItems: "center", gap: 5 }}>
                <CheckCircle2 size={12} className="positive" /> Enforced in codebase
              </span>
            </SpotlightCard>
          ))}
        </div>
      </ScrollReveal>
    </>
  );
}
