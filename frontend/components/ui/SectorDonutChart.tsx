"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { Holding } from "../../lib/types";
import { formatMoney } from "../../lib/api";

const PALETTE = ["#58b9ff", "#7c6bff", "#36e59c", "#fbbf24", "#ff6278", "#2dd4bf", "#a78bfa"];

export function SectorDonutChart({
  holdings,
  activeSector,
  onSelectSector,
  currency = "INR (₹)",
}: {
  holdings: Holding[];
  activeSector: string;
  onSelectSector: (sector: string) => void;
  currency?: string;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  const { slices, total } = useMemo(() => {
    const totals = new Map<string, number>();
    for (const h of holdings) {
      const value =
        h.current_value != null && h.current_value > 0
          ? h.current_value
          : (h.quantity ?? 1) * (h.avg_buy_price ?? 0);
      const sector = h.sector || "Other";
      totals.set(sector, (totals.get(sector) || 0) + Math.max(0, value));
    }
    const entries = Array.from(totals.entries()).sort((a, b) => b[1] - a[1]);
    const sum = entries.reduce((acc, [, v]) => acc + v, 0);
    const computed = entries.reduce<{ sector: string; value: number; pct: number; start: number; color: string }[]>(
      (acc, [sector, value], idx) => {
        const pct = sum > 0 ? value / sum : 0;
        const start = acc.length ? acc[acc.length - 1].start + acc[acc.length - 1].pct : 0;
        return [...acc, { sector, value, pct, start, color: PALETTE[idx % PALETTE.length] }];
      },
      []
    );
    return { slices: computed, total: sum };
  }, [holdings]);

  if (!slices.length || total <= 0) return null;

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const focused =
    slices.find((s) => s.sector === hovered) ||
    slices.find((s) => s.sector === activeSector) ||
    null;

  return (
    <section className="spotlight-card sector-donut-card">
      <div className="sector-donut-header">
        <div>
          <span className="kicker">Allocation Breakdown</span>
          <h3 style={{ margin: "6px 0 0", fontSize: 17 }}>Sector exposure</h3>
        </div>
        {activeSector !== "All sectors" && (
          <button
            className="text-link-inline"
            onClick={() => onSelectSector("All sectors")}
          >
            Clear filter
          </button>
        )}
      </div>

      <div className="sector-donut-layout">
        <div className="sector-donut-svg-wrap">
          <svg viewBox="0 0 180 180" role="img" aria-label="Portfolio sector allocation donut chart">
            <circle cx="90" cy="90" r={radius} fill="none" stroke="var(--line-soft)" strokeWidth="22" />
            {slices.map((slice) => {
              const dashLength = Math.max(2, slice.pct * circumference - 3);
              const dashOffset = -slice.start * circumference;
              const isSelected = activeSector === slice.sector;
              const isDimmed =
                (hovered && hovered !== slice.sector) ||
                (!hovered && activeSector !== "All sectors" && !isSelected);
              return (
                <motion.circle
                  key={slice.sector}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={hovered === slice.sector || isSelected ? 26 : 22}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 90 90)"
                  style={{
                    cursor: "pointer",
                    opacity: isDimmed ? 0.3 : 1,
                    transition: "opacity 0.18s ease, stroke-width 0.18s ease",
                  }}
                  initial={{ strokeDasharray: `0 ${circumference}` }}
                  animate={{ strokeDasharray: `${dashLength} ${circumference}` }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  onMouseEnter={() => setHovered(slice.sector)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() =>
                    onSelectSector(activeSector === slice.sector ? "All sectors" : slice.sector)
                  }
                />
              );
            })}
          </svg>
          <div className="sector-donut-center">
            <strong>{focused ? `${(focused.pct * 100).toFixed(1)}%` : `${slices.length}`}</strong>
            <span>{focused ? focused.sector : "Sectors"}</span>
          </div>
        </div>

        <div className="sector-legend">
          {slices.map((slice) => {
            const selected = activeSector === slice.sector;
            return (
              <button
                key={slice.sector}
                type="button"
                className={`sector-legend-row${selected ? " active" : ""}`}
                onMouseEnter={() => setHovered(slice.sector)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelectSector(selected ? "All sectors" : slice.sector)}
              >
                <span className="sector-dot" style={{ background: slice.color }} />
                <span className="sector-name">{slice.sector}</span>
                <span className="mono sector-val">{formatMoney(slice.value, currency)}</span>
                <span className="mono sector-pct">{(slice.pct * 100).toFixed(1)}%</span>
              </button>
            );
          })}
          <small className="muted" style={{ fontSize: 10.5, marginTop: 4 }}>
            Click any slice or sector row to filter the holdings table.
          </small>
        </div>
      </div>
    </section>
  );
}
