"use client";

import { PointerEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Maximize2, Minimize2, X } from "lucide-react";
import type { StockDetails } from "../../lib/types";

function StockCandleChart({ details }: { details: StockDetails }) {
  const [range, setRange] = useState<"1M" | "3M" | "6M">("6M");
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null);
  const [drag, setDrag] = useState<{ start: number; current: number } | null>(null);
  const allHistory = details.history || [];
  const rangeSize = range === "1M" ? 22 : range === "3M" ? 66 : 126;
  const baseHistory = allHistory.slice(-rangeSize);
  const history = selection ? baseHistory.slice(selection.start, selection.end + 1) : baseHistory;

  const prices = history.flatMap((point) => [point.high ?? point.close, point.low ?? point.close]);
  if (details.purchase_price != null) prices.push(details.purchase_price);
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 1;
  const chartRange = Math.max(max - min, 1);
  const yFor = (value: number) => 72 - ((value - min) / chartRange) * 64;
  const xFor = (index: number) => 12 + (index / Math.max(history.length - 1, 1)) * 296;
  const bodyWidth = Math.max(2, Math.min(7, 260 / Math.max(history.length, 1)));
  const purchaseY = details.purchase_price == null ? null : yFor(details.purchase_price);

  const chartX = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return Math.max(12, Math.min(308, ((event.clientX - bounds.left) / bounds.width) * 320));
  };
  const indexForX = (x: number) => Math.round(((x - 12) / 296) * Math.max(baseHistory.length - 1, 1));
  const finishSelection = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const endX = chartX(event);
    if (Math.abs(endX - drag.start) > 8) {
      const first = Math.max(0, Math.min(indexForX(drag.start), indexForX(endX)));
      const last = Math.min(baseHistory.length - 1, Math.max(indexForX(drag.start), indexForX(endX)));
      if (last > first) setSelection({ start: first, end: last });
    }
    setDrag(null);
  };

  const selectionLeft = drag ? Math.min(drag.start, drag.current) : null;
  const selectionWidth = drag ? Math.abs(drag.current - drag.start) : 0;
  const rangeReturnPct =
    history.length > 1 && history[0].close > 0
      ? ((history[history.length - 1].close - history[0].close) / history[0].close) * 100
      : null;

  return (
    <div className="stock-chart">
      <div className="chart-toolbar">
        <span>Drag to zoom</span>
        <div className="chart-range-controls" role="group" aria-label="Chart range">
          {(["1M", "3M", "6M"] as const).map((option) => (
            <button
              type="button"
              key={option}
              className={range === option ? "active" : ""}
              onClick={() => {
                setRange(option);
                setSelection(null);
              }}
            >
              {option}
            </button>
          ))}
          {selection && (
            <button type="button" onClick={() => setSelection(null)}>
              Reset
            </button>
          )}
        </div>
      </div>
      <svg
        viewBox="0 0 320 80"
        role="img"
        aria-label={`${details.name} ${range} candlestick chart`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag({ start: chartX(event), current: chartX(event) });
        }}
        onPointerMove={(event) => {
          if (drag) setDrag({ ...drag, current: chartX(event) });
        }}
        onPointerUp={finishSelection}
        onPointerCancel={() => setDrag(null)}
      >
        <line x1="0" x2="320" y1="8" y2="8" className="chart-grid-line" />
        <line x1="0" x2="320" y1="40" y2="40" className="chart-grid-line" />
        <line x1="0" x2="320" y1="72" y2="72" className="chart-grid-line" />
        {purchaseY != null && (
          <line x1="0" x2="320" y1={purchaseY} y2={purchaseY} className="purchase-price-line" />
        )}
        {selectionLeft != null && (
          <rect x={selectionLeft} y="0" width={selectionWidth} height="80" className="chart-selection" />
        )}
        {history.map((point, idx) => {
          const open = point.open ?? point.close;
          const close = point.close;
          const high = point.high ?? Math.max(open, close);
          const low = point.low ?? Math.min(open, close);
          const up = close >= open;
          const x = xFor(idx);
          const bodyY = Math.min(yFor(open), yFor(close));
          const bodyHeight = Math.max(1.5, Math.abs(yFor(open) - yFor(close)));
          return (
            <g key={`${point.date}-${idx}`}>
              <line
                x1={x}
                x2={x}
                y1={yFor(high)}
                y2={yFor(low)}
                className={up ? "candle-wick-up" : "candle-wick-down"}
              />
              <rect
                x={x - bodyWidth / 2}
                y={bodyY}
                width={bodyWidth}
                height={bodyHeight}
                className={up ? "candle-up" : "candle-down"}
              />
            </g>
          );
        })}
      </svg>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 10,
          color: "var(--muted)",
          fontFamily: "var(--font-mono)",
          marginTop: 4,
        }}
      >
        <span>
          {range} candlestick
          {details.purchase_price != null && (
            <em className="purchase-legend">Avg ₹{details.purchase_price.toLocaleString("en-IN")}</em>
          )}
        </span>
        <span className={rangeReturnPct != null && rangeReturnPct < 0 ? "negative" : "positive"}>
          {rangeReturnPct == null
            ? "—"
            : `${rangeReturnPct >= 0 ? "+" : ""}${rangeReturnPct.toFixed(2)}%`}
        </span>
      </div>
    </div>
  );
}

export function StockPreviewDrawer({
  details,
  loading,
  expanded,
  onExpand,
  onClose,
}: {
  details: StockDetails | null;
  loading: boolean;
  expanded: boolean;
  onExpand: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!details) return;
    const tone =
      details.price != null && details.purchase_price != null && details.price >= details.purchase_price
        ? "profit"
        : "loss";
    document.documentElement.dataset.purchaseTone = tone;
    return () => {
      delete document.documentElement.dataset.purchaseTone;
    };
  }, [details]);

  useEffect(() => {
    if (!details) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [details, onClose]);

  const cardBody = details ? (
    <>
          <div className="preview-heading">
            <div>
              <span className="kicker">Selected Instrument</span>
              <strong>{details.name}</strong>
              <small>
                {details.symbol} · {details.exchange || details.provider || "Market"}
              </small>
            </div>
            <div className="preview-heading-actions">
              <span className="preview-status">{loading ? "Loading…" : details.status}</span>
              <button
                className="preview-expand"
                onClick={onExpand}
                aria-label={expanded ? "Collapse" : "Expand"}
                title={expanded ? "Collapse" : "Expand"}
              >
                {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
              <button className="preview-close" onClick={onClose} aria-label="Close stock preview">
                <X size={13} />
              </button>
            </div>
          </div>

          <div className="preview-price">
            {details.price == null
              ? "Price unavailable"
              : `${details.symbol.endsWith(".NS") || details.symbol.endsWith(".BO") ? "₹" : "$"}${details.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
            {details.change_pct != null && (
              <small className={details.change_pct < 0 ? "negative" : "positive"}>
                {details.change_pct >= 0 ? "+" : ""}
                {details.change_pct.toFixed(2)}%
              </small>
            )}
          </div>

          {(details.history || []).length > 1 && <StockCandleChart details={details} />}

          <div className="preview-meta">
            <span>
              Sector<strong>{details.sector || "Other"}</strong>
            </span>
            <span>
              Day high<strong>{details.high == null ? "—" : details.high.toFixed(2)}</strong>
            </span>
            <span>
              Day low<strong>{details.low == null ? "—" : details.low.toFixed(2)}</strong>
            </span>
            <span>
              Prev close<strong>{details.previous_close == null ? "—" : details.previous_close.toFixed(2)}</strong>
            </span>
          </div>

          <div className="indicator-summary">
            <span>
              <small>SMA 20</small>
              <strong>{details.indicators?.sma_20 ?? "—"}</strong>
            </span>
            <span>
              <small>EMA 20</small>
              <strong>{details.indicators?.ema_20 ?? "—"}</strong>
            </span>
            <span>
              <small>RSI 14</small>
              <strong>{details.indicators?.rsi_14 ?? "—"}</strong>
            </span>
          </div>

          <div className="forecast-summary">
            <div>
              <small>Baseline forecast</small>
              <strong>
                {details.forecast?.forecast == null
                  ? "Unavailable"
                  : details.forecast.forecast.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </strong>
            </div>
            <span>
              {details.forecast?.lower_bound == null || details.forecast?.upper_bound == null
                ? "Needs more history"
                : `Range ${details.forecast.lower_bound.toFixed(2)} – ${details.forecast.upper_bound.toFixed(2)}`}
            </span>
            <em>Moving-average benchmark · educational research only</em>
          </div>

          <div className="preview-fundamentals">
            <span>
              <small>Market cap</small>
              <strong>
                {details.fundamentals?.market_cap
                  ? details.symbol.endsWith(".NS") || details.symbol.endsWith(".BO")
                    ? `₹${(details.fundamentals.market_cap / 1e7).toFixed(1)} Cr`
                    : `$${(details.fundamentals.market_cap / 1e9).toFixed(1)}B`
                  : "—"}
              </strong>
            </span>
            <span>
              <small>P/E ratio</small>
              <strong>{details.fundamentals?.pe_ratio?.toFixed(2) || "—"}</strong>
            </span>
            <span>
              <small>52W range</small>
              <strong>
                {details.fundamentals?.week52_low && details.fundamentals?.week52_high
                  ? `${details.fundamentals.week52_low.toFixed(0)} – ${details.fundamentals.week52_high.toFixed(0)}`
                  : "—"}
              </strong>
            </span>
            <span>
              <small>vs {details.benchmark_symbol || "index"} (MAX)</small>
              <strong>
                {details.benchmark_return_pct == null
                  ? "—"
                  : `${details.benchmark_return_pct >= 0 ? "+" : ""}${details.benchmark_return_pct.toFixed(2)}%`}
              </strong>
            </span>
          </div>
    </>
  ) : null;

  return (
    <AnimatePresence>
      {details && expanded ? (
        <motion.div
          key="preview-expanded-backdrop"
          className="modal-backdrop"
          style={{ zIndex: 90 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onExpand}
        >
          <motion.aside
            key="preview-expanded"
            className="stock-preview-modal"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            {cardBody}
          </motion.aside>
        </motion.div>
      ) : details ? (
        <motion.aside
          key="preview-docked"
          className="stock-preview"
          initial={{ opacity: 0, y: 28, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
        >
          {cardBody}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
