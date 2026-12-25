"use client";

import { ArrowUpRight, BriefcaseBusiness, Globe2, Newspaper, Plus, ShieldCheck, Sparkles, Watch } from "lucide-react";
import type { MarketInstrument, NavKey, PortfolioHistoryPoint, PortfolioResponse, WatchlistItem } from "../../lib/types";
import { formatMoney } from "../../lib/api";
import { AnimatedCounter, FadeIn, ScrollReveal, Skeleton, SpotlightCard, StaggerGrid, StaggerItem } from "../ui/MotionPrimitives";
import { PortfolioChart } from "../ui/PortfolioChart";

export function DashboardView({
  displayName,
  portfolio,
  portfolioLoading,
  historyPoints,
  historyPeriod,
  historyLoading,
  onHistoryPeriodChange,
  watchlistItems,
  marketInstruments,
  marketsLoading,
  currency,
  onNavigate,
  onSelectMarket,
}: {
  displayName: string;
  portfolio: PortfolioResponse | null;
  portfolioLoading: boolean;
  historyPoints: PortfolioHistoryPoint[];
  historyPeriod: string;
  historyLoading: boolean;
  onHistoryPeriodChange: (period: string) => void;
  watchlistItems: WatchlistItem[];
  marketInstruments: MarketInstrument[];
  marketsLoading: boolean;
  currency: string;
  onNavigate: (view: NavKey) => void;
  onSelectMarket: (instrument: MarketInstrument) => void;
}) {
  const summary = portfolio?.summary;
  const returnPct = summary?.return_pct;
  const dataStatus = portfolio?.data_quality?.status;

  const quickActions: { key: NavKey; title: string; description: string; icon: typeof BriefcaseBusiness }[] = [
    { key: "Portfolio", title: "Portfolio", description: "Review positions, cost basis, allocation, and live risk.", icon: BriefcaseBusiness },
    { key: "Watchlists", title: "Watchlists", description: "Follow companies and ideas before committing capital.", icon: Watch },
    { key: "Global markets", title: "Global markets", description: "Compare major indices across India and the US.", icon: Globe2 },
    { key: "News intelligence", title: "AI & News research", description: "Run cited research queries and track source-linked news.", icon: Newspaper },
  ];

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">
            <Sparkles size={12} /> Market Overview
          </div>
          <h1>Good day, {displayName || "investor"}.</h1>
          <p>Your live portfolio, watchlists, market indices, and cited research in one calm workspace.</p>
        </div>
        <div className="header-actions">
          <button className="secondary" onClick={() => onNavigate("News intelligence")}>
            <Sparkles size={15} /> Open AI research
          </button>
          <button className="primary" onClick={() => onNavigate("Portfolio")}>
            <Plus size={16} /> Manage portfolio
          </button>
        </div>
      </FadeIn>

      <FadeIn delay={0.05}>
        <div className="disclaimer">
          <ShieldCheck size={16} />
          <span>
            <strong>For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.</strong> Quotes may be delayed or unavailable depending on provider coverage.
          </span>
        </div>
      </FadeIn>

      <StaggerGrid className="dashboard-metrics">
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Portfolio value</span>
            {portfolioLoading ? (
              <Skeleton height={28} width="70%" className="mono" />
            ) : (
              <strong>
                <AnimatedCounter value={summary?.total_value} formatter={(n) => formatMoney(n, currency)} />
              </strong>
            )}
            <small>{summary?.holdings_count ?? 0} tracked holding(s)</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Total return</span>
            {portfolioLoading ? (
              <Skeleton height={28} width="60%" />
            ) : (
              <strong className={returnPct == null ? "muted" : returnPct < 0 ? "negative" : "positive"}>
                {returnPct == null ? "—" : `${returnPct >= 0 ? "+" : ""}${returnPct.toFixed(2)}%`}
              </strong>
            )}
            <small>Compared with cost basis</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Watchlist</span>
            <strong>{watchlistItems.length}</strong>
            <small>Symbol(s) being monitored</small>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard className="metric-card">
            <span>Data freshness</span>
            <strong
              className={
                dataStatus === "available"
                  ? "positive"
                  : dataStatus === "partial"
                    ? ""
                    : "muted"
              }
            >
              {portfolioLoading
                ? "Checking…"
                : dataStatus === "available"
                  ? "Live"
                  : dataStatus === "partial"
                    ? "Partial"
                    : "Standby"}
            </strong>
            <small>
              {portfolio?.data_quality
                ? `${portfolio.data_quality.available_count} quotes available`
                : "Provider status shown per quote"}
            </small>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGrid>

      <FadeIn delay={0.14}>
        <PortfolioChart
          points={historyPoints}
          period={historyPeriod}
          onPeriodChange={onHistoryPeriodChange}
          loading={historyLoading}
          currency={currency}
        />
      </FadeIn>

      <ScrollReveal className="activity-section">
        <div className="section-heading">
          <div>
            <div className="kicker">Market Pulse</div>
            <h2>Global index snapshot</h2>
          </div>
          <button className="text-action" onClick={() => onNavigate("Global markets")}>
            View all markets <ArrowUpRight size={14} />
          </button>
        </div>
        {marketsLoading && !marketInstruments.length ? (
          <div className="dashboard-movers">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="spotlight-card" style={{ padding: 20 }}>
                <Skeleton height={12} width="45%" />
                <div style={{ height: 10 }} />
                <Skeleton height={24} width="75%" />
                <div style={{ height: 8 }} />
                <Skeleton height={12} width="50%" />
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-movers">
            {marketInstruments.slice(0, 4).map((instrument) => {
              const up = (instrument.change_pct ?? 0) >= 0;
              return (
                <SpotlightCard
                  key={instrument.symbol}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectMarket(instrument)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onSelectMarket(instrument);
                  }}
                >
                  <small>
                    {instrument.name} · {instrument.region}
                  </small>
                  <strong>
                    {instrument.price == null
                      ? "—"
                      : instrument.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </strong>
                  <span className={instrument.change_pct == null ? "muted" : up ? "positive" : "negative"}>
                    {instrument.change_pct == null
                      ? instrument.status
                      : `${up ? "+" : ""}${instrument.change_pct.toFixed(2)}% today`}
                  </span>
                </SpotlightCard>
              );
            })}
          </div>
        )}
      </ScrollReveal>

      <ScrollReveal className="activity-section">
        <div className="section-heading">
          <div>
            <div className="kicker">Your Workspace</div>
            <h2>Continue your research</h2>
          </div>
        </div>
        <div className="dashboard-action-grid">
          {quickActions.map(({ key, title, description, icon: Icon }) => (
            <SpotlightCard
              key={key}
              role="button"
              tabIndex={0}
              onClick={() => onNavigate(key)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onNavigate(key);
              }}
            >
              <div className="card-icon">
                <Icon size={17} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="text-action">
                Open workspace <ArrowUpRight size={14} />
              </span>
            </SpotlightCard>
          ))}
        </div>
      </ScrollReveal>

      <ScrollReveal className="activity-section">
        <div className="coverage-card">
          <div className="section-heading" style={{ marginTop: 0 }}>
            <div>
              <div className="kicker">Research Discipline</div>
              <h2>Before acting on a headline</h2>
            </div>
          </div>
          <ul className="coverage-list">
            <li>Verify the primary source, publication timestamp, and whether the news is confirmed.</li>
            <li>Compare the catalyst against your current position size and sector concentration.</li>
            <li>Inspect historical volatility, max drawdown, and benchmark-relative trend.</li>
            <li>Save the cited source and your thesis in Research Notes so you can review outcomes later.</li>
          </ul>
        </div>
      </ScrollReveal>
    </>
  );
}
