"use client";

import { useState } from "react";
import { Bell, Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import type { AlertRule, StockDetails, Watchlist, WatchlistItem } from "../../lib/types";
import { FadeIn } from "../ui/MotionPrimitives";
import { StockSearchField } from "../ui/StockSearchField";

export function WatchlistsView({
  watchlists,
  items,
  quotes,
  refreshing,
  onCreate,
  onAdd,
  onRemove,
  onViewStock,
  onRefresh,
}: {
  watchlists: Watchlist[];
  items: WatchlistItem[];
  quotes: Record<string, StockDetails>;
  refreshing: boolean;
  onCreate: (name: string) => void;
  onAdd: (symbol: string) => void;
  onRemove: (symbol: string) => void;
  onViewStock: (symbol: string, name: string) => void;
  onRefresh: () => void;
}) {
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("My watchlist");

  const handleAdd = (val?: string) => {
    const target = (val ?? symbol).trim().toUpperCase();
    if (!target) return;
    onAdd(target);
    setSymbol("");
  };

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Personal Workspace</div>
          <h1>Watchlists.</h1>
          <p>Keep the companies and themes you are researching one click away.</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={onRefresh} disabled={refreshing || !items.length}>
            <RefreshCw size={15} /> {refreshing ? "Refreshing…" : "Refresh quotes"}
          </button>
          <button
            className="primary"
            onClick={() => {
              if (name.trim()) onCreate(name.trim());
            }}
          >
            <Plus size={16} /> Create watchlist
          </button>
        </div>
      </FadeIn>

      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          <strong>Synced to your account.</strong> Click any row to open full candlestick charts and baseline forecasts.
        </span>
      </div>

      <section className="watchlist-page-card">
        <div className="watchlist-page-header">
          <div>
            <div className="kicker">Market Tracking</div>
            <h2>{watchlists[0]?.name || "Your watchlist"}</h2>
          </div>
          {watchlists.length > 0 && <span className="mono muted">{items.length} symbol(s)</span>}
        </div>
        {watchlists.length === 0 ? (
          <div className="watchlist-page-empty">
            <strong>Create your first watchlist</strong>
            <p>Track NSE and US companies before adding them to your portfolio.</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", maxWidth: 400, margin: "0 auto" }}>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Watchlist name" />
              <button className="primary compact" onClick={() => name.trim() && onCreate(name.trim())}>
                Create
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="watchlist-add">
              <StockSearchField
                value={symbol}
                placeholder="Search symbol or company name…"
                onChange={setSymbol}
                onSelect={(stock) => handleAdd(stock.symbol)}
                onCustom={(val) => handleAdd(val)}
              />
              <button className="primary compact" onClick={() => handleAdd()}>
                Add symbol
              </button>
            </div>
            {items.length === 0 ? (
              <div className="activity-empty" style={{ margin: 20 }}>
                Your watchlist is empty. Search and add a symbol above.
              </div>
            ) : (
              <div className="watchlist-page-list">
                {items.map((item) => {
                  const q = quotes[item.symbol];
                  const up = (q?.change_pct ?? 0) >= 0;
                  return (
                    <div
                      className="watchlist-page-row"
                      key={item.id}
                      onClick={() => onViewStock(item.symbol, q?.name || item.symbol)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") onViewStock(item.symbol, q?.name || item.symbol);
                      }}
                    >
                      <div className="ticker-icon">{item.symbol.slice(0, 2)}</div>
                      <div className="watchlist-page-name">
                        <strong>{q?.name || item.symbol}</strong>
                        <small className="mono">{item.symbol}</small>
                      </div>
                      <div className="watchlist-page-price">
                        <strong>
                          {q?.price == null ? "—" : q.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </strong>
                        <small className={q?.change_pct == null ? "muted" : up ? "positive" : "negative"}>
                          {q?.change_pct == null
                            ? q?.status || "Loading"
                            : `${up ? "+" : ""}${q.change_pct.toFixed(2)}%`}
                        </small>
                      </div>
                      <button
                        className="row-menu"
                        aria-label={`Remove ${item.symbol}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemove(item.symbol);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}

export function AlertsView({
  alerts,
  loading,
  browserNotifications,
  onEnableNotifications,
  onCreate,
  onEvaluate,
  onRemove,
}: {
  alerts: AlertRule[];
  loading: boolean;
  browserNotifications: boolean;
  onEnableNotifications: () => void;
  onCreate: (payload: { symbol: string; rule: AlertRule["rule"]; threshold: number; cooldown_minutes: number }) => void;
  onEvaluate: () => void;
  onRemove: (id: string) => void;
}) {
  const [form, setForm] = useState({
    symbol: "RELIANCE.NS",
    rule: "price_above" as AlertRule["rule"],
    threshold: "1000",
    cooldown_minutes: "60",
  });

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Automated Monitoring</div>
          <h1>Alerts.</h1>
          <p>Get notified when price targets or daily moves trigger—with built-in cooldown protection.</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={onEnableNotifications}>
            <Bell size={15} /> {browserNotifications ? "Browser alerts on" : "Enable browser alerts"}
          </button>
          <button className="primary" onClick={onEvaluate}>
            <Bell size={15} /> Evaluate now
          </button>
        </div>
      </FadeIn>

      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          <strong>Source-aware alerts.</strong> Rules evaluate only against available provider quotes with duplicate suppression.
        </span>
      </div>

      <section className="alerts-card">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">New Alert</div>
            <h2>Create a rule</h2>
          </div>
        </div>
        <div className="alert-form">
          <label>
            Symbol
            <input
              value={form.symbol}
              onChange={(e) => setForm({ ...form, symbol: e.target.value })}
              placeholder="RELIANCE.NS or AAPL"
            />
          </label>
          <label>
            Condition
            <select
              value={form.rule}
              onChange={(e) => setForm({ ...form, rule: e.target.value as AlertRule["rule"] })}
            >
              <option value="price_above">Price rises above</option>
              <option value="price_below">Price falls below</option>
              <option value="change_pct_above">Daily change above (%)</option>
              <option value="change_pct_below">Daily change below (%)</option>
            </select>
          </label>
          <label>
            Threshold
            <input
              type="number"
              value={form.threshold}
              onChange={(e) => setForm({ ...form, threshold: e.target.value })}
            />
          </label>
          <label>
            Cooldown (min)
            <input
              type="number"
              min="1"
              value={form.cooldown_minutes}
              onChange={(e) => setForm({ ...form, cooldown_minutes: e.target.value })}
            />
          </label>
          <button
            className="primary"
            onClick={() =>
              onCreate({
                symbol: form.symbol.trim().toUpperCase(),
                rule: form.rule,
                threshold: Number(form.threshold),
                cooldown_minutes: Number(form.cooldown_minutes) || 60,
              })
            }
          >
            Create alert
          </button>
        </div>
      </section>

      <section className="alerts-card">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Saved Rules</div>
            <h2>Your alerts</h2>
          </div>
          <span className="mono muted">{loading ? "Loading…" : `${alerts.length} active`}</span>
        </div>
        {alerts.length === 0 ? (
          <div className="activity-empty">No alerts yet. Create your first rule above.</div>
        ) : (
          <div className="alert-list">
            {alerts.map((alert) => {
              const downward = alert.rule.endsWith("below");
              return (
                <div className={`alert-row ${downward ? "alert-down" : "alert-up"}`} key={alert.id}>
                  <div>
                    <strong>{alert.symbol}</strong>
                    <small>
                      {alert.rule.replaceAll("_", " ")} {alert.threshold}
                    </small>
                  </div>
                  <span className="mono">Cooldown {alert.cooldown_minutes}m</span>
                  <small>
                    {alert.last_triggered_at
                      ? `Last triggered ${new Date(alert.last_triggered_at).toLocaleString()}`
                      : "Not triggered yet"}
                  </small>
                  <button className="row-menu" aria-label={`Remove ${alert.symbol} alert`} onClick={() => onRemove(alert.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
