"use client";

import { MouseEvent, useState } from "react";
import { motion } from "framer-motion";
import type { PortfolioHistoryPoint } from "../../lib/types";
import { formatMoney } from "../../lib/api";

export function PortfolioChart({
  points,
  period,
  onPeriodChange,
  loading,
  currency = "INR (₹)",
}: {
  points: PortfolioHistoryPoint[];
  period: string;
  onPeriodChange: (period: string) => void;
  loading: boolean;
  currency?: string;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const periods = [
    ["1mo", "1M"],
    ["3mo", "3M"],
    ["6mo", "6M"],
    ["ytd", "YTD"],
    ["1y", "1Y"],
  ];

  const values = points.map((p) => p.value);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 1;
  const span = Math.max(max - min, 1);
  const width = 760;
  const height = 210;
  const padTop = 18;
  const padBottom = 20;
  const toX = (idx: number) => (idx / Math.max(points.length - 1, 1)) * width;
  const toY = (v: number) => height - padBottom - ((v - min) / span) * (height - padTop - padBottom);
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 1
      ? `${linePath} L ${width} ${height - padBottom} L 0 ${height - padBottom} Z`
      : "";
  const isUp = points.length < 2 || points[points.length - 1].value >= points[0].value;
  const stroke = isUp ? "var(--positive)" : "var(--negative)";
  const deltaPct =
    points.length >= 2 && points[0].value > 0
      ? ((points[points.length - 1].value - points[0].value) / points[0].value) * 100
      : null;

  const onMove = (event: MouseEvent<SVGSVGElement>) => {
    if (!points.length) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const idx = Math.round((x / rect.width) * (points.length - 1));
    setHoverIndex(Math.max(0, Math.min(points.length - 1, idx)));
  };

  const hovered = hoverIndex != null ? points[hoverIndex] : null;

  return (
    <section className="spotlight-card chart-card">
      <div className="chart-card-head">
        <div>
          <span className="kicker">Performance curve</span>
          <h2 style={{ margin: "6px 0 2px", fontSize: 20 }}>
            Portfolio value history
          </h2>
          {deltaPct != null && (
            <small className={`mono ${isUp ? "positive" : "negative"}`} style={{ fontSize: 12 }}>
              {isUp ? "+" : ""}
              {deltaPct.toFixed(2)}% over {period.toUpperCase()}
            </small>
          )}
        </div>
        <div className="chart-range-pills" role="group" aria-label="Portfolio history range">
          {periods.map(([key, label]) => (
            <button
              key={key}
              className={period === key ? "active" : ""}
              onClick={() => onPeriodChange(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 210, width: "100%" }} />
      ) : points.length < 2 ? (
        <div className="activity-empty">
          Add holdings with available market history to see your live performance curve.
        </div>
      ) : (
        <div style={{ position: "relative" }}>
          <svg
            viewBox={`0 0 ${width} ${height}`}
            style={{ width: "100%", height: 210, display: "block", overflow: "visible" }}
            onMouseMove={onMove}
            onMouseLeave={() => setHoverIndex(null)}
            role="img"
            aria-label="Portfolio historical performance chart"
          >
            <defs>
              <linearGradient id="portfolioAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity="0.34" />
                <stop offset="100%" stopColor={stroke} stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((pct) => (
              <line
                key={pct}
                x1="0"
                x2={width}
                y1={padTop + (height - padTop - padBottom) * pct}
                y2={padTop + (height - padTop - padBottom) * pct}
                className="market-grid-line"
                strokeDasharray="4 6"
              />
            ))}
            <motion.path
              d={areaPath}
              fill="url(#portfolioAreaGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            />
            <motion.path
              d={linePath}
              fill="none"
              stroke={stroke}
              strokeWidth="2.4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
            {hoverIndex != null && hovered && (
              <>
                <line
                  x1={toX(hoverIndex)}
                  x2={toX(hoverIndex)}
                  y1={padTop}
                  y2={height - padBottom}
                  className="market-hover-line"
                />
                <circle
                  cx={toX(hoverIndex)}
                  cy={toY(hovered.value)}
                  r="5"
                  fill={stroke}
                  stroke="#fff"
                  strokeWidth="2"
                />
              </>
            )}
          </svg>
          {hovered && hoverIndex != null && (
            <div
              className="market-hover-card"
              style={{
                left: `${Math.min(88, Math.max(12, (hoverIndex / Math.max(points.length - 1, 1)) * 100))}%`,
                top: 4,
              }}
            >
              <strong style={{ color: stroke }}>{formatMoney(hovered.value, currency)}</strong>
              <span>{hovered.date}</span>
            </div>
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "var(--font-mono)",
              fontSize: 10.5,
              color: "var(--muted)",
              marginTop: 6,
            }}
          >
            <span>{points[0].date}</span>
            <span>
              Low {formatMoney(min, currency)} · High {formatMoney(max, currency)}
            </span>
            <span>{points[points.length - 1].date}</span>
          </div>
        </div>
      )}
    </section>
  );
}
