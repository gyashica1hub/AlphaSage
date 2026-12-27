"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { Download, LineChart, Pencil, Plus, RefreshCw, ShieldCheck, Sparkles, Trash2, Upload, X } from "lucide-react";
import type {
  Holding,
  NavKey,
  PortfolioHistoryPoint,
  PortfolioResponse,
  RiskMetric,
  StockDetails,
  StockOption,
  Transaction,
  Watchlist,
  WatchlistItem,
} from "../../lib/types";
import { exportHoldingsCsv, formatMoney } from "../../lib/api";
import {
  AnimatedCounter,
  FadeIn,
  ModalShell,
  ScrollReveal,
  Skeleton,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
} from "../ui/MotionPrimitives";
import { PortfolioChart } from "../ui/PortfolioChart";
import { SectorDonutChart } from "../ui/SectorDonutChart";
import { StockSearchField } from "../ui/StockSearchField";

export function PortfolioView({
  portfolio,
  loading,
  refreshing,
  riskMetrics,
  riskLoading,
  transactions,
  watchlists,
  watchlistItems,
  watchlistQuotes,
  historyPoints,
  historyPeriod,
  historyLoading,
  currency,
  error,
  demoMode,
  onHistoryPeriodChange,
  onRefresh,
  onAddHolding,
  onUpdateHolding,
  onRemoveHolding,
  onImportCsv,
  onAddTransaction,
  onRemoveTransaction,
  onCreateWatchlist,
  onAddWatchlistSymbol,
  onRemoveWatchlistSymbol,
  onInspectStock,
  onNavigate,
  onNotify,
}: {
  portfolio: PortfolioResponse | null;
  loading: boolean;
  refreshing: boolean;
  riskMetrics: RiskMetric[];
  riskLoading: boolean;
  transactions: Transaction[];
  watchlists: Watchlist[];
  watchlistItems: WatchlistItem[];
  watchlistQuotes: Record<string, StockDetails>;
  historyPoints: PortfolioHistoryPoint[];
  historyPeriod: string;
  historyLoading: boolean;
  currency: string;
  error?: string | null;
  demoMode?: boolean;
  onHistoryPeriodChange: (period: string) => void;
  onRefresh: () => void;
  onAddHolding: (payload: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number }) => Promise<void>;
  onUpdateHolding: (symbol: string, payload: { name: string; sector: string; quantity: number; avg_buy_price: number }) => Promise<void>;
  onRemoveHolding: (symbol: string) => void;
  onImportCsv: (holdings: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number; buy_date: string }[]) => void;
  onAddTransaction: (payload: { symbol: string; side: "BUY" | "SELL"; quantity: number; price: number; executed_at: string }) => Promise<void>;
  onRemoveTransaction: (id: string) => void;
  onCreateWatchlist: (name: string) => void;
  onAddWatchlistSymbol: (symbol: string) => void;
  onRemoveWatchlistSymbol: (symbol: string) => void;
  onInspectStock: (symbol: string, name: string, purchasePrice?: number) => void;
  onNavigate: (view: NavKey) => void;
  onNotify: (tone: "success" | "error" | "info", text: string) => void;
}) {
  const holdings = useMemo(() => portfolio?.holdings || [], [portfolio]);
  const summary = portfolio?.summary;
  const [sectorFilter, setSectorFilter] = useState("All sectors");
  const [showAdd, setShowAdd] = useState(false);
  const [savingHolding, setSavingHolding] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    sector: "Other",
    quantity: "",
    avg_buy_price: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [newHolding, setNewHolding] = useState({
    symbol: "",
    name: "",
    sector: "Technology",
    quantity: "1",
    avg_buy_price: "",
  });
  const [txForm, setTxForm] = useState({
    symbol: "",
    side: "BUY" as "BUY" | "SELL",
    quantity: "1",
    price: "100",
    executed_at: new Date().toISOString().slice(0, 10),
  });
  const [watchlistName, setWatchlistName] = useState("My watchlist");
  const [watchlistSymbol, setWatchlistSymbol] = useState("");

  const sectors = useMemo(() => {
    const unique = Array.from(new Set(holdings.map((h) => h.sector || "Other"))).sort();
    return ["All sectors", ...unique];
  }, [holdings]);

  const filteredHoldings: Holding[] =
    sectorFilter === "All sectors" ? holdings : holdings.filter((h) => (h.sector || "Other") === sectorFilter);

  const handleImport = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    file
      .text()
      .then((text) => {
        const parsed = text
          .split(/\r?\n/)
          .slice(1)
          .filter(Boolean)
          .map((line) => line.split(",").map((v) => v.replace(/^"|"$/g, "").trim()))
          .filter((row) => row[0])
          .map((row) => ({
            symbol: row[0].toUpperCase(),
            name: row[1] || row[0],
            sector: row[2] || "Other",
            quantity: Number(row[3]) || 1,
            avg_buy_price: Number(row[4]) || 1,
            buy_date: row[5] || new Date().toISOString().slice(0, 10),
          }));
        if (parsed.length) onImportCsv(parsed);
        else onNotify("error", "No valid holdings found in CSV.");
      })
      .catch(() => onNotify("error", "Unable to read CSV file."));
    event.target.value = "";
  };

  const submitHolding = async () => {
    const quantity = Number(newHolding.quantity);
    const avgBuyPrice = Number(newHolding.avg_buy_price);
    if (!newHolding.symbol.trim() || quantity <= 0 || avgBuyPrice <= 0) {
      onNotify("error", "Enter a valid symbol, quantity, and average buy price.");
      return;
    }
    setSavingHolding(true);
    try {
      await onAddHolding({
        symbol: newHolding.symbol.trim().toUpperCase(),
        name: newHolding.name.trim() || newHolding.symbol.trim().toUpperCase(),
        sector: newHolding.sector,
        quantity,
        avg_buy_price: avgBuyPrice,
      });
      setShowAdd(false);
      setNewHolding({ symbol: "", name: "", sector: "Technology", quantity: "1", avg_buy_price: "" });
    } finally {
      setSavingHolding(false);
    }
  };

  const openEditHolding = (holding: Holding) => {
    setEditingHolding(holding);
    setEditForm({
      name: holding.name,
      sector: holding.sector || "Other",
      quantity: String(holding.quantity ?? 1),
      avg_buy_price: String(holding.avg_buy_price ?? ""),
    });
  };

  const submitEditHolding = async () => {
    if (!editingHolding) return;
    const quantity = Number(editForm.quantity);
    const avgBuyPrice = Number(editForm.avg_buy_price);
    if (quantity <= 0 || avgBuyPrice <= 0) {
      onNotify("error", "Enter a valid quantity and average buy price.");
      return;
    }
    setSavingEdit(true);
    try {
      await onUpdateHolding(editingHolding.symbol, {
        name: editForm.name.trim() || editingHolding.name,
        sector: editForm.sector,
        quantity,
        avg_buy_price: avgBuyPrice,
      });
      setEditingHolding(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const existingMatch = useMemo(() => {
    const sym = newHolding.symbol.trim().toUpperCase();
    if (!sym) return null;
    return holdings.find((h) => h.symbol.toUpperCase() === sym) || null;
  }, [holdings, newHolding.symbol]);

  const selectStockOption = (stock: StockOption) => {
    setNewHolding((prev) => ({
      ...prev,
      symbol: stock.symbol,
      name: stock.name,
      sector: stock.sector || prev.sector || "Other",
    }));
  };

  const submitTx = async () => {
    const quantity = Number(txForm.quantity);
    const price = Number(txForm.price);
    if (!txForm.symbol.trim() || quantity <= 0 || price < 0) {
      onNotify("error", "Enter valid transaction details.");
      return;
    }
    await onAddTransaction({
      symbol: txForm.symbol.trim().toUpperCase(),
      side: txForm.side,
      quantity,
      price,
      executed_at: new Date(`${txForm.executed_at}T00:00:00`).toISOString(),
    });
    setTxForm((prev) => ({ ...prev, symbol: "", quantity: "1" }));
  };

  const pnlTone = summary?.total_pnl == null ? "muted" : summary.total_pnl < 0 ? "negative" : "positive";
  const retTone = summary?.return_pct == null ? "muted" : summary.return_pct < 0 ? "negative" : "positive";

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Personal Workspace</div>
          <h1>Portfolio</h1>
          <p>Track NSE &amp; US holdings, inspect historical risk, and monitor exposure in real time.</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={() => exportHoldingsCsv(holdings)} disabled={!holdings.length}>
            <Download size={15} /> Export CSV
          </button>
          <label className="secondary file-button">
            <Upload size={15} /> Import CSV
            <input type="file" accept=".csv,text/csv" onChange={handleImport} />
          </label>
          <button className="primary" onClick={() => setShowAdd(true)}>
            <Plus size={16} /> Add holding
          </button>
        </div>
      </FadeIn>

      <FadeIn delay={0.04} className="status-row">
        <div className="disclaimer">
          <ShieldCheck size={16} />
          <span>
            <strong>For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.</strong> Quotes may be delayed or incomplete.
          </span>
          <button onClick={() => onNavigate("Data coverage")}>Learn more</button>
        </div>
        {portfolio?.data_quality && (
          <div className={`data-status ${portfolio.data_quality.status}`}>
            <span className="data-status-dot" />
            <strong>
              {portfolio.data_quality.status === "available"
                ? "Market data available"
                : portfolio.data_quality.status === "partial"
                  ? "Some quotes unavailable"
                  : "Quotes unavailable"}
            </strong>
            <span>
              {portfolio.data_quality.available_count} / {holdings.length}
            </span>
            <time>
              {new Date(portfolio.data_quality.checked_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
          </div>
        )}
      </FadeIn>

      <FadeIn delay={0.08}>
        <section className="insight-hero">
          <div className="insight-copy">
            <div className="eyebrow">
              <Sparkles size={13} /> AlphaSage Intelligence
            </div>
            <h2>Your portfolio, interpreted.</h2>
            <p>
              See allocation, volatility, drawdown, and cited research signals together before making your next decision.
            </p>
            <button className="hero-action" onClick={() => onNavigate("News intelligence")}>
              Open AI research <LineChart size={15} />
            </button>
          </div>
          <div className="pulse-panel">
            <div className="pulse-label">
              <span className="live-indicator" /> PORTFOLIO PULSE
            </div>
            <div className="pulse-value">
              {holdings.length
                ? summary?.return_pct == null
                  ? `${holdings.length} positions tracked`
                  : summary.return_pct >= 0
                    ? "Portfolio in positive territory"
                    : "Review downside exposure"
                : "Ready to track"}
            </div>
            <div className="pulse-bars">
              <i /><i /><i /><i /><i /><i /><i />
            </div>
            <small>Diversification score: {summary?.diversification_score ?? "—"} / 100</small>
          </div>
          <div className="hero-orbit" />
          <div className="hero-orbit orbit-two" />
        </section>
      </FadeIn>

      <StaggerGrid className="metric-grid">
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Total value</span>
            {error && !loading && !demoMode ? (
            <div className="activity-empty" style={{ margin: 16, display: "grid", gap: 10, justifyItems: "center" }}>
              <span>Could not reach the portfolio API ({error}).</span>
              <button className="secondary compact" onClick={onRefresh}>
                <RefreshCw size={14} /> Retry connection
              </button>
            </div>
          ) : loading ? (
              <Skeleton height={28} width="72%" />
            ) : (
              <strong>
                <AnimatedCounter value={summary?.total_value} formatter={(n) => formatMoney(n, currency)} />
              </strong>
            )}
            <small>Invested: {formatMoney(summary?.total_invested, currency, 2)}</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Total gain / loss</span>
            {error && !loading && !demoMode ? (
            <div className="activity-empty" style={{ margin: 16, display: "grid", gap: 10, justifyItems: "center" }}>
              <span>Could not reach the portfolio API ({error}).</span>
              <button className="secondary compact" onClick={onRefresh}>
                <RefreshCw size={14} /> Retry connection
              </button>
            </div>
          ) : loading ? (
              <Skeleton height={28} width="64%" />
            ) : (
              <strong className={pnlTone}>
                <AnimatedCounter
                  value={summary?.total_pnl}
                  formatter={(n) => `${n >= 0 ? "+" : ""}${formatMoney(n, currency)}`}
                />
              </strong>
            )}
            <small>Unrealized P&amp;L</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Portfolio return</span>
            {error && !loading && !demoMode ? (
            <div className="activity-empty" style={{ margin: 16, display: "grid", gap: 10, justifyItems: "center" }}>
              <span>Could not reach the portfolio API ({error}).</span>
              <button className="secondary compact" onClick={onRefresh}>
                <RefreshCw size={14} /> Retry connection
              </button>
            </div>
          ) : loading ? (
              <Skeleton height={28} width="54%" />
            ) : (
              <strong className={retTone}>
                {summary?.return_pct == null
                  ? "—"
                  : `${summary.return_pct >= 0 ? "+" : ""}${summary.return_pct.toFixed(2)}%`}
              </strong>
            )}
            <small>Since cost basis</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Risk score</span>
            <strong>{summary?.risk_score == null ? "—" : `${summary.risk_score}/100`}</strong>
            <small>Lower concentration is safer</small>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGrid>

      <section className="metric-grid intelligence">
        <SpotlightCard className="insight-card">
          <span>Best performer</span>
          <strong>{summary?.best_performer?.name || "—"}</strong>
          <small className={summary?.best_performer?.pnl_pct != null && summary.best_performer.pnl_pct >= 0 ? "positive" : "muted"}>
            {summary?.best_performer?.pnl_pct == null
              ? "Add holdings to compute"
              : `${summary.best_performer.pnl_pct >= 0 ? "+" : ""}${summary.best_performer.pnl_pct.toFixed(2)}%`}
          </small>
        </SpotlightCard>
        <SpotlightCard className="insight-card">
          <span>Worst performer</span>
          <strong>{summary?.worst_performer?.name || "—"}</strong>
          <small className={summary?.worst_performer?.pnl_pct != null && summary.worst_performer.pnl_pct < 0 ? "negative" : "muted"}>
            {summary?.worst_performer?.pnl_pct == null
              ? "Add holdings to compute"
              : `${summary.worst_performer.pnl_pct >= 0 ? "+" : ""}${summary.worst_performer.pnl_pct.toFixed(2)}%`}
          </small>
        </SpotlightCard>
        <SpotlightCard className="insight-card">
          <span>Diversification score</span>
          <strong>{summary?.diversification_score == null ? "—" : `${summary.diversification_score}/100`}</strong>
          <small>Across sectors &amp; weights</small>
        </SpotlightCard>
        <SpotlightCard className="insight-card">
          <span>Tracked positions</span>
          <strong>{holdings.length}</strong>
          <small>Click any row for candlestick view</small>
        </SpotlightCard>
      </section>

      <PortfolioChart
        points={historyPoints}
        period={historyPeriod}
        onPeriodChange={onHistoryPeriodChange}
        loading={historyLoading}
        currency={currency}
      />

      {holdings.length > 0 && (
        <SectorDonutChart
          holdings={holdings}
          activeSector={sectorFilter}
          onSelectSector={setSectorFilter}
          currency={currency}
        />
      )}

      <ScrollReveal className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Historical Risk</div>
            <h2>Risk by holding</h2>
          </div>
          <span>{riskLoading ? "Computing…" : "6 month history"}</span>
        </div>
        {riskMetrics.length === 0 ? (
          <div className="activity-empty">Historical risk metrics appear when holdings have 6M price history.</div>
        ) : (
          <div className="risk-metrics-grid">
            {riskMetrics.map((metric) => (
              <SpotlightCard className="risk-metric-card" key={metric.symbol}>
                <strong>{metric.symbol}</strong>
                {metric.status === "ok" ? (
                  <>
                    <span>Volatility <b>{((metric.volatility || 0) * 100).toFixed(1)}%</b></span>
                    <span>Max drawdown <b className="negative">-{((metric.max_drawdown || 0) * 100).toFixed(1)}%</b></span>
                    <span>Downside dev. <b>{((metric.downside_deviation || 0) * 100).toFixed(1)}%</b></span>
                  </>
                ) : (
                  <small>Price history unavailable</small>
                )}
              </SpotlightCard>
            ))}
          </div>
        )}
      </ScrollReveal>

      <ScrollReveal>
        <div className="section-heading">
          <div>
            <div className="kicker">Positions</div>
            <h2>Holdings</h2>
          </div>
          <div className="section-actions">
            <button className="secondary compact" onClick={onRefresh} disabled={refreshing}>
              <RefreshCw size={14} /> {refreshing ? "Refreshing…" : "Refresh prices"}
            </button>
          </div>
        </div>

        <section className="holdings-card">
          <div className="table-toolbar">
            <div className="table-title">
              All positions <span>{filteredHoldings.length}</span>
            </div>
            <div className="table-tools">
              <select
                aria-label="Filter holdings by sector"
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value)}
              >
                {sectors.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="table-head">
            <span>Holding</span>
            <span>Sector</span>
            <span>Market price</span>
            <span>Return</span>
            <span>Allocation</span>
            <span />
          </div>
          {error && !loading && !demoMode ? (
            <div className="activity-empty" style={{ margin: 16, display: "grid", gap: 10, justifyItems: "center" }}>
              <span>Could not reach the portfolio API ({error}).</span>
              <button className="secondary compact" onClick={onRefresh}>
                <RefreshCw size={14} /> Retry connection
              </button>
            </div>
          ) : loading ? (
            <div style={{ padding: 20, display: "grid", gap: 12 }}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={44} />
              ))}
            </div>
          ) : filteredHoldings.length === 0 ? (
            <div className="activity-empty" style={{ margin: 16 }}>
              No holdings yet. Click <strong>Add holding</strong> to add Indian (<code>RELIANCE.NS</code>) or US (<code>AAPL</code>) stocks.
            </div>
          ) : (
            filteredHoldings.map((holding) => (
              <div
                className="holding-row"
                key={holding.symbol}
                onClick={() => onInspectStock(holding.symbol, holding.name, holding.avg_buy_price)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    onInspectStock(holding.symbol, holding.name, holding.avg_buy_price);
                  }
                }}
              >
                <div className="holding-name">
                  <div className="ticker-icon">{holding.symbol.slice(0, 2)}</div>
                  <div>
                    <strong>{holding.name}</strong>
                    <small>
                      {holding.symbol} · {holding.quantity ?? 1} sh
                      {holding.avg_buy_price != null ? ` @ ${formatMoney(holding.avg_buy_price, currency, 2)}` : ""}
                      {holding.invested_value != null ? ` · Inv ${formatMoney(holding.invested_value, currency, 2)}` : ""}
                    </small>
                  </div>
                </div>
                <span className="muted hide-mobile">{holding.sector}</span>
                <span className={holding.price === "Unavailable" ? "muted" : ""}>{holding.price}</span>
                <div style={{ display: "grid", gap: 2 }}>
                  <span className={holding.tone} style={{ fontWeight: 600 }}>
                    {holding.return}
                  </span>
                  {holding.pnl != null && (
                    <small
                      className={holding.pnl < 0 ? "negative" : "positive"}
                      style={{ fontSize: 11.5, fontFamily: "var(--font-mono)", fontWeight: 500 }}
                    >
                      {holding.pnl >= 0 ? "+" : ""}
                      {formatMoney(holding.pnl, currency, 2)}
                    </small>
                  )}
                </div>
                <div className="allocation hide-mobile">
                  <span>{holding.weight}</span>
                  <i>
                    <em style={{ width: holding.weight === "—" ? "0%" : holding.weight }} />
                  </i>
                </div>
                <div className="holding-actions">
                  <button
                    className="row-menu row-edit"
                    title={`Edit ${holding.name}`}
                    aria-label={`Edit ${holding.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditHolding(holding);
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    className="row-menu"
                    title={`Remove ${holding.name}`}
                    aria-label={`Remove ${holding.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveHolding(holding.symbol);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      </ScrollReveal>

      <ScrollReveal className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Portfolio Activity</div>
            <h2>Transaction history</h2>
          </div>
        </div>
        <div className="transaction-form">
          <StockSearchField
            value={txForm.symbol}
            placeholder="Search symbol (NSE or US)"
            onChange={(value) => setTxForm({ ...txForm, symbol: value })}
            onSelect={(stock) => setTxForm({ ...txForm, symbol: stock.symbol })}
            onCustom={(val) => setTxForm({ ...txForm, symbol: val.toUpperCase() })}
          />
          <select
            aria-label="Transaction side"
            value={txForm.side}
            onChange={(e) => setTxForm({ ...txForm, side: e.target.value as "BUY" | "SELL" })}
          >
            <option value="BUY">Buy</option>
            <option value="SELL">Sell</option>
          </select>
          <input
            aria-label="Quantity"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Qty"
            value={txForm.quantity}
            onChange={(e) => setTxForm({ ...txForm, quantity: e.target.value })}
          />
          <input
            aria-label="Price"
            type="number"
            min="0"
            step="0.01"
            placeholder="Price"
            value={txForm.price}
            onChange={(e) => setTxForm({ ...txForm, price: e.target.value })}
          />
          <input
            aria-label="Executed date"
            type="date"
            value={txForm.executed_at}
            onChange={(e) => setTxForm({ ...txForm, executed_at: e.target.value })}
          />
          <button className="primary compact" onClick={submitTx}>
            Add tx
          </button>
        </div>

        {transactions.length === 0 ? (
          <div className="activity-empty">No transactions recorded yet. Log your first buy or sell above.</div>
        ) : (
          <div className="transactions-list">
            {transactions.map((tx) => (
              <div className="transaction-row" key={tx.id}>
                <div>
                  <strong>{tx.symbol}</strong>
                  <small>{new Date(tx.executed_at).toLocaleDateString()}</small>
                </div>
                <span className={tx.side === "BUY" ? "transaction-buy" : "transaction-sell"}>{tx.side}</span>
                <span>{tx.quantity} sh</span>
                <span>{formatMoney(tx.price, currency, 2)}</span>
                <button
                  className="row-menu"
                  aria-label={`Remove ${tx.symbol} transaction`}
                  onClick={() => onRemoveTransaction(tx.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </ScrollReveal>

      <ScrollReveal className="activity-section">
        <div className="section-heading activity-heading">
          <div>
            <div className="kicker">Quick Tracking</div>
            <h2>Watchlist snapshot</h2>
          </div>
          <button className="text-action" onClick={() => onNavigate("Watchlists")}>
            Manage watchlists →
          </button>
        </div>
        {watchlists.length === 0 ? (
          <div className="watchlist-create">
            <input
              placeholder="Watchlist name"
              value={watchlistName}
              onChange={(e) => setWatchlistName(e.target.value)}
            />
            <button
              className="primary compact"
              onClick={() => {
                if (watchlistName.trim()) onCreateWatchlist(watchlistName.trim());
              }}
            >
              Create watchlist
            </button>
          </div>
        ) : (
          <>
            <div className="watchlist-add">
              <StockSearchField
                value={watchlistSymbol}
                placeholder="Quick add symbol e.g. INFY.NS or NVDA"
                onChange={setWatchlistSymbol}
                onSelect={(stock) => {
                  onAddWatchlistSymbol(stock.symbol);
                  setWatchlistSymbol("");
                }}
                onCustom={(val) => {
                  onAddWatchlistSymbol(val.toUpperCase());
                  setWatchlistSymbol("");
                }}
              />
              <button
                className="primary compact"
                onClick={() => {
                  if (watchlistSymbol.trim()) {
                    onAddWatchlistSymbol(watchlistSymbol.trim().toUpperCase());
                    setWatchlistSymbol("");
                  }
                }}
              >
                Add symbol
              </button>
            </div>
            <div className="watchlist-items">
              {watchlistItems.length === 0 ? (
                <div className="activity-empty" style={{ gridColumn: "1 / -1" }}>
                  Your watchlist is empty. Add a symbol above to start tracking.
                </div>
              ) : (
                watchlistItems.map((item) => {
                  const q = watchlistQuotes[item.symbol];
                  const up = (q?.change_pct ?? 0) >= 0;
                  return (
                    <SpotlightCard
                      className="watchlist-item"
                      key={item.id}
                      onClick={() => onInspectStock(item.symbol, q?.name || item.symbol)}
                    >
                      <div>
                        <strong>{item.symbol}</strong>
                        <small>{q?.name || "Loading…"}</small>
                      </div>
                      <div className="watchlist-quote">
                        <strong>
                          {q?.price == null ? "—" : q.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </strong>
                        <small className={q?.change_pct == null ? "muted" : up ? "positive" : "negative"}>
                          {q?.change_pct == null
                            ? q?.status || "—"
                            : `${up ? "+" : ""}${q.change_pct.toFixed(2)}%`}
                        </small>
                      </div>
                      <button
                        className="row-menu"
                        aria-label={`Remove ${item.symbol}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveWatchlistSymbol(item.symbol);
                        }}
                      >
                        <X size={13} />
                      </button>
                    </SpotlightCard>
                  );
                })
              )}
            </div>
          </>
        )}
      </ScrollReveal>

      <ModalShell open={showAdd} onClose={() => setShowAdd(false)}>
        <div className="modal-header">
          <div>
            <div className="kicker">Portfolio Action</div>
            <h2>Add holding</h2>
          </div>
          <button className="icon-button" onClick={() => setShowAdd(false)} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <p className="modal-copy">
          Search Indian (<code>.NS</code>/<code>.BO</code>) or US (<code>AAPL</code>, <code>MSFT</code>) tickers.
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <StockSearchField
            label="Symbol"
            value={newHolding.symbol}
            placeholder="e.g. RELIANCE.NS, VISL or AAPL"
            onChange={(value) => setNewHolding({ ...newHolding, symbol: value })}
            onSelect={selectStockOption}
            onCustom={(val) => setNewHolding({ ...newHolding, symbol: val.toUpperCase(), name: newHolding.name || val.toUpperCase() })}
          />
          {existingMatch && (
            <div
              style={{
                padding: "9px 12px",
                borderRadius: 10,
                background: "rgba(251, 191, 36, 0.1)",
                border: "1px solid rgba(251, 191, 36, 0.35)",
                color: "var(--warning, #fbbf24)",
                fontSize: 12.5,
                lineHeight: 1.45,
              }}
            >
              You already hold <strong>{existingMatch.quantity ?? 1} sh</strong> of <strong>{existingMatch.symbol}</strong> at{" "}
              <strong>{formatMoney(existingMatch.avg_buy_price, currency, 2)}</strong>. Adding here will <strong>combine quantities</strong> (weighted average) — use the{" "}
              <button
                type="button"
                style={{ background: "none", border: "none", color: "inherit", textDecoration: "underline", cursor: "pointer", padding: 0, fontWeight: 600 }}
                onClick={() => {
                  setShowAdd(false);
                  openEditHolding(existingMatch);
                }}
              >
                Edit button
              </button>{" "}
              to replace it instead.
            </div>
          )}
          <label>
            Company name
            <input
              value={newHolding.name}
              onChange={(e) => setNewHolding({ ...newHolding, name: e.target.value })}
              placeholder="e.g. Reliance Industries"
            />
          </label>
          <div className="form-row" style={{ marginTop: 0 }}>
            <label>
              Quantity
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={newHolding.quantity}
                onChange={(e) => setNewHolding({ ...newHolding, quantity: e.target.value })}
              />
            </label>
            <label>
              Avg. buy price
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 20.75"
                value={newHolding.avg_buy_price}
                onChange={(e) => setNewHolding({ ...newHolding, avg_buy_price: e.target.value })}
              />
            </label>
          </div>
          <label>
            Sector
            <select
              value={newHolding.sector}
              onChange={(e) => setNewHolding({ ...newHolding, sector: e.target.value })}
            >
              <option>Technology</option>
              <option>Financials</option>
              <option>Energy</option>
              <option>Healthcare</option>
              <option>Industrials</option>
              <option>Consumer</option>
              <option>Communication</option>
              <option>Other</option>
            </select>
          </label>
        </div>
        <div className="modal-actions">
          <button className="secondary" onClick={() => setShowAdd(false)}>
            Cancel
          </button>
          <button className="primary" onClick={submitHolding} disabled={savingHolding}>
            {savingHolding ? "Adding…" : "Add to portfolio"}
          </button>
        </div>
      </ModalShell>

      <ModalShell open={Boolean(editingHolding)} onClose={() => setEditingHolding(null)}>
        <div className="modal-header">
          <div>
            <div className="kicker">Update Position</div>
            <h2>Edit {editingHolding?.symbol}</h2>
          </div>
          <button className="icon-button" onClick={() => setEditingHolding(null)} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <p className="modal-copy">
          Replaces your exact quantity and average buy price (matches your broker app directly without summing).
        </p>
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <label>
            Company name
            <input
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              placeholder="Company name"
            />
          </label>
          <div className="form-row" style={{ marginTop: 0 }}>
            <label>
              Quantity
              <input
                type="number"
                min="0.0001"
                step="0.01"
                value={editForm.quantity}
                onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
              />
            </label>
            <label>
              Avg. buy price
              <input
                type="number"
                min="0.0001"
                step="0.01"
                value={editForm.avg_buy_price}
                onChange={(e) => setEditForm({ ...editForm, avg_buy_price: e.target.value })}
              />
            </label>
          </div>
          <label>
            Sector
            <select
              value={editForm.sector}
              onChange={(e) => setEditForm({ ...editForm, sector: e.target.value })}
            >
              <option>Technology</option>
              <option>Financials</option>
              <option>Energy</option>
              <option>Healthcare</option>
              <option>Industrials</option>
              <option>Consumer</option>
              <option>Communication</option>
              <option>Other</option>
            </select>
          </label>
        </div>
        <div className="modal-actions">
          <button className="secondary" onClick={() => setEditingHolding(null)}>
            Cancel
          </button>
          <button className="primary" onClick={submitEditHolding} disabled={savingEdit}>
            {savingEdit ? "Saving…" : "Save changes"}
          </button>
        </div>
      </ModalShell>
    </>
  );
}
