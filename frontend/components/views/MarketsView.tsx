"use client";

import { MouseEvent as ReactMouseEvent, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, LineChart, RefreshCw, Settings2, ShieldCheck } from "lucide-react";
import type { MarketInstrument, StockDetails } from "../../lib/types";
import { formatMarketPointDate } from "../../lib/api";
import { FadeIn, ScrollReveal, Skeleton, SpotlightCard, StaggerGrid, StaggerItem } from "../ui/MotionPrimitives";

function MarketAreaChart({
  details,
  range,
  chartMode,
  compare,
  indicators,
}: {
  details: StockDetails;
  range: string;
  chartMode: "area" | "line";
  compare: boolean;
  indicators: boolean;
}) {
  const historical = details.history || [];
  const intraday = details.intraday_history || [];
  const hasIntraday = range === "1D" && intraday.length > 1;
  const source = hasIntraday ? intraday : historical;
  const latestTimestamp = source.length ? new Date(source[source.length - 1].date).getTime() : 0;
  const cutoff = new Date(latestTimestamp);
  if (range === "5D") cutoff.setDate(cutoff.getDate() - 5);
  if (range === "1M") cutoff.setMonth(cutoff.getMonth() - 1);
  if (range === "YTD") cutoff.setMonth(0, 1);
  if (range === "1Y") cutoff.setFullYear(cutoff.getFullYear() - 1);
  if (range === "5Y") cutoff.setFullYear(cutoff.getFullYear() - 5);

  const filtered =
    range === "1D"
      ? hasIntraday
        ? intraday
        : historical.slice(-2)
      : range === "MAX"
        ? source
        : range === "6M"
          ? source.slice(-126)
          : source.filter((p) => new Date(p.date).getTime() >= cutoff.getTime());

  const history = filtered.length > 1 ? filtered : source.slice(-Math.min(source.length, 30));
  const benchmark = details.benchmark || [];
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const values = history.map((p) => p.close);
  const benchmarkStart = benchmark[0]?.close;
  const baseStart = values[0];
  const benchmarkValues =
    compare && benchmarkStart && baseStart
      ? benchmark.map((p) => (baseStart * p.close) / benchmarkStart).slice(-history.length)
      : [];
  const movingAverage = values.map((_, idx) =>
    idx < 19 ? null : values.slice(idx - 19, idx + 1).reduce((s, v) => s + v, 0) / 20
  );
  const allValues = [...values, ...benchmarkValues];
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const span = Math.max(max - min, 1);
  const toY = (v: number) => 220 - ((v - min) / span) * 185;
  const toX = (i: number) => (i / Math.max(history.length - 1, 1)) * 720;
  const linePath = history.map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.close).toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L 720 220 L 0 220 Z`;
  const benchmarkPoints = benchmarkValues.map((v, i) => `${toX(i)},${toY(v)}`).join(" ");
  const indicatorPoints = movingAverage
    .map((v, i) => (v == null ? null : `${toX(i)},${toY(v)}`))
    .filter(Boolean)
    .join(" ");
  const direction = details.change_pct != null && details.change_pct < 0 ? "down" : "up";

  const onMove = (event: ReactMouseEvent<SVGSVGElement>) => {
    const svg = event.currentTarget;
    const screenPoint = svg.createSVGPoint();
    screenPoint.x = event.clientX;
    screenPoint.y = event.clientY;
    const transform = svg.getScreenCTM();
    if (!transform) return;
    const chartPoint = screenPoint.matrixTransform(transform.inverse());
    const x = Math.max(0, Math.min(720, chartPoint.x));
    const index = Math.round((x / 720) * (history.length - 1));
    setHoverIndex(Math.max(0, Math.min(history.length - 1, index)));
  };

  const hovered = hoverIndex == null ? null : history[hoverIndex];

  return (
    <div className={`market-area-chart ${direction}`}>
      <div className="market-chart-axis">
        <span>{max.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
        <span>{((max + min) / 2).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
        <span>{min.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
      </div>
      <div style={{ position: "relative" }}>
        <svg
          viewBox="0 0 720 240"
          role="img"
          aria-label={`${details.name} ${range} chart`}
          onMouseMove={onMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={`marketAreaFill-${details.symbol.replace(/[^a-zA-Z0-9]/g, "")}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--market-chart)" stopOpacity=".38" />
              <stop offset="100%" stopColor="var(--market-chart)" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <line x1="0" x2="720" y1="35" y2="35" className="market-grid-line" strokeDasharray="4 6" />
          <line x1="0" x2="720" y1="127" y2="127" className="market-grid-line" strokeDasharray="4 6" />
          <line x1="0" x2="720" y1="220" y2="220" className="market-grid-line" />
          {details.previous_close != null && details.previous_close >= min && details.previous_close <= max && (
            <line x1="0" x2="720" y1={toY(details.previous_close)} y2={toY(details.previous_close)} className="market-prev-line" />
          )}
          {chartMode === "area" && (
            <path d={areaPath} fill={`url(#marketAreaFill-${details.symbol.replace(/[^a-zA-Z0-9]/g, "")})`} />
          )}
          <motion.path
            d={linePath}
            fill="none"
            stroke="var(--market-chart)"
            strokeWidth="2.4"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          />
          {compare && benchmarkPoints && (
            <polyline points={benchmarkPoints} fill="none" stroke="#8ca4bd" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
          )}
          {indicators && indicatorPoints && (
            <polyline points={indicatorPoints} fill="none" stroke="#fbbf24" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          )}
          {hoverIndex != null && (
            <>
              <line x1={toX(hoverIndex)} x2={toX(hoverIndex)} y1="0" y2="220" className="market-hover-line" />
              <circle cx={toX(hoverIndex)} cy={toY(history[hoverIndex].close)} r="4.5" className="market-hover-dot" />
            </>
          )}
        </svg>
        {hovered && hoverIndex != null && (
          <div
            className="market-hover-card"
            style={{ left: `${Math.min(86, Math.max(14, (hoverIndex / Math.max(history.length - 1, 1)) * 100))}%` }}
          >
            <strong>{hovered.close.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
            <span>{formatMarketPointDate(hovered.date)}</span>
          </div>
        )}
      </div>
      <div className="market-chart-footer">
        <span>{range} trend</span>
        <span>Prev. close {details.previous_close ?? "—"}</span>
      </div>
    </div>
  );
}

export function MarketsView({
  instruments,
  loading,
  selected,
  selectedLoading,
  onSelect,
  onBack,
  onRefresh,
}: {
  instruments: MarketInstrument[];
  loading: boolean;
  selected: StockDetails | null;
  selectedLoading: boolean;
  onSelect: (instrument: MarketInstrument) => void;
  onBack: () => void;
  onRefresh: () => void;
}) {
  const [range, setRange] = useState("1M");
  const [chartMode, setChartMode] = useState<"area" | "line">("area");
  const [compare, setCompare] = useState(false);
  const [indicators, setIndicators] = useState(false);

  if (selected) {
    const ranges = ["1D", "5D", "1M", "6M", "YTD", "1Y", "5Y", "MAX"];
    const history = selected.history || [];
    const up = (selected.change_pct ?? 0) >= 0;

    return (
      <FadeIn>
        <div className="market-detail-nav">
          <button className="text-action" onClick={onBack}>
            <ArrowLeft size={14} /> Back to global markets
          </button>
          <span>/ {selected.symbol}</span>
        </div>
        <div className="page-header" style={{ paddingTop: 12 }}>
          <div>
            <div className="kicker">Market Detail</div>
            <h1>{selected.name}</h1>
            <p>
              {selected.symbol} · {selected.provider || "Market data provider"}
            </p>
          </div>
          <span className="data-pill">{selectedLoading ? "Loading…" : selected.status}</span>
        </div>
        <div className="market-detail-price">
          <strong>
            {selected.price == null
              ? "Price unavailable"
              : selected.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </strong>
          <span className={up ? "positive" : "negative"}>
            {selected.change_pct == null
              ? "—"
              : `${up ? "+" : ""}${selected.change_pct.toFixed(2)}% (${selected.change?.toFixed(2) ?? "—"}) today`}
          </span>
        </div>
        <div className="market-chart-toolbar">
          <button className={chartMode === "area" ? "active" : ""} onClick={() => setChartMode(chartMode === "area" ? "line" : "area")}>
            <LineChart size={15} /> {chartMode === "area" ? "Area" : "Line"}
          </button>
          <button className={compare ? "active" : ""} onClick={() => setCompare((v) => !v)}>
            <LineChart size={15} /> Compare benchmark
          </button>
          <button className={indicators ? "active" : ""} onClick={() => setIndicators((v) => !v)}>
            <Settings2 size={15} /> SMA 20 overlay
          </button>
        </div>
        <section className="market-detail-chart">
          {selectedLoading ? (
            <Skeleton height={260} />
          ) : history.length > 1 ? (
            <MarketAreaChart
              details={selected}
              range={range}
              chartMode={chartMode}
              compare={compare}
              indicators={indicators}
            />
          ) : (
            <div className="market-empty">Historical chart unavailable for this market.</div>
          )}
        </section>
        <div className="market-range-tabs">
          {ranges.map((opt) => (
            <button key={opt} className={range === opt ? "active" : ""} onClick={() => setRange(opt)}>
              {opt}
            </button>
          ))}
        </div>

        <ScrollReveal className="activity-section">
          <div className="section-heading">
            <div>
              <div className="kicker">Key Levels</div>
              <h2>Overview</h2>
            </div>
          </div>
          <div className="market-detail-grid">
            <div><small>Prev. Close</small><strong>{selected.previous_close ?? "—"}</strong></div>
            <div><small>Day Low</small><strong>{selected.low ?? "—"}</strong></div>
            <div><small>Day High</small><strong>{selected.high ?? "—"}</strong></div>
            <div><small>52-week low</small><strong>{selected.fundamentals?.week52_low ?? "—"}</strong></div>
            <div><small>52-week high</small><strong>{selected.fundamentals?.week52_high ?? "—"}</strong></div>
            <div><small>Benchmark return</small><strong>{selected.benchmark_return_pct == null ? "—" : `${selected.benchmark_return_pct.toFixed(2)}%`}</strong></div>
          </div>
        </ScrollReveal>

        <ScrollReveal className="activity-section">
          <div className="section-heading">
            <div>
              <div className="kicker">Research Signals</div>
              <h2>Baseline analytics</h2>
            </div>
          </div>
          <div className="market-analytics-grid">
            <div><small>SMA 20</small><strong>{selected.indicators?.sma_20 ?? "—"}</strong></div>
            <div><small>EMA 20</small><strong>{selected.indicators?.ema_20 ?? "—"}</strong></div>
            <div><small>RSI 14</small><strong>{selected.indicators?.rsi_14 ?? "—"}</strong></div>
            <div><small>Baseline forecast</small><strong>{selected.forecast?.forecast == null ? "—" : selected.forecast.forecast.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong></div>
            <div><small>Forecast range</small><strong>{selected.forecast?.lower_bound == null || selected.forecast?.upper_bound == null ? "—" : `${selected.forecast.lower_bound.toFixed(0)} – ${selected.forecast.upper_bound.toFixed(0)}`}</strong></div>
            <div><small>Directional accuracy</small><strong>{selected.forecast_validation?.directional_accuracy == null ? "—" : `${(selected.forecast_validation.directional_accuracy * 100).toFixed(1)}%`}</strong></div>
          </div>
        </ScrollReveal>
      </FadeIn>
    );
  }

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Market Intelligence</div>
          <h1>Global markets.</h1>
          <p>Track major equity indices across India and the United States with interactive analytics.</p>
        </div>
        <button className="secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={15} className={loading ? "spin" : ""} /> {loading ? "Refreshing…" : "Refresh markets"}
        </button>
      </FadeIn>
      <FadeIn delay={0.05}>
        <div className="disclaimer">
          <ShieldCheck size={16} />
          <span>
            <strong>Delayed provider data.</strong> Select any index to explore full history, overlays, and baseline signals.
          </span>
        </div>
      </FadeIn>
      {loading && !instruments.length ? (
        <div className="market-grid">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="spotlight-card market-card">
              <Skeleton height={12} width="40%" />
              <div style={{ height: 28 }} />
              <Skeleton height={20} width="65%" />
              <div style={{ height: 14 }} />
              <Skeleton height={28} width="55%" />
            </div>
          ))}
        </div>
      ) : (
        <StaggerGrid className="market-grid">
          {instruments.map((instrument) => {
            const up = (instrument.change_pct ?? 0) >= 0;
            return (
              <StaggerItem key={instrument.symbol}>
                <SpotlightCard
                  className="market-card"
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(instrument)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onSelect(instrument);
                  }}
                >
                  <div className="market-card-top">
                    <span>{instrument.region}</span>
                    <small>{instrument.status}</small>
                  </div>
                  <h2>{instrument.name}</h2>
                  <strong className={`market-price ${instrument.change_pct == null ? "muted" : up ? "positive" : "negative"}`}>
                    {instrument.price == null
                      ? "—"
                      : instrument.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </strong>
                  <p className={instrument.change_pct == null ? "muted" : up ? "positive" : "negative"}>
                    {instrument.change_pct == null
                      ? "Data unavailable"
                      : `${up ? "+" : ""}${instrument.change_pct.toFixed(2)}% today`}
                  </p>
                  <span className="market-card-link">
                    Open market details <ArrowUpRight size={14} />
                  </span>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </>
  );
}
