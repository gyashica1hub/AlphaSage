export type NavKey =
  | "Dashboard"
  | "Scanner"
  | "Global markets"
  | "Portfolio"
  | "Watchlists"
  | "Alerts"
  | "News intelligence"
  | "Blog"
  | "Pricing"
  | "Data coverage"
  | "System health"
  | "Settings";

export type Holding = {
  symbol: string;
  name: string;
  sector: string;
  quantity?: number;
  avg_buy_price?: number;
  buy_date?: string;
  current_price?: number | null;
  invested_value?: number;
  current_value?: number | null;
  pnl?: number | null;
  pnl_pct?: number | null;
  price_status?: string;
  last_updated?: string;
  price: string;
  return: string;
  tone: "positive" | "negative" | "muted";
  weight: string;
};

export type PortfolioSummary = {
  total_value?: number | null;
  total_invested?: number | null;
  total_pnl?: number | null;
  return_pct?: number | null;
  holdings_count?: number;
  best_performer?: { name?: string; symbol?: string; pnl_pct?: number | null } | null;
  worst_performer?: { name?: string; symbol?: string; pnl_pct?: number | null } | null;
  diversification_score?: number | null;
  risk_score?: number | null;
};

export type PortfolioResponse = {
  portfolio_id: string;
  holdings: Holding[];
  summary: PortfolioSummary;
  data_quality?: {
    status: "available" | "partial" | "unavailable";
    available_count: number;
    unavailable_count: number;
    checked_at: string;
  };
};

export type PortfolioHistoryPoint = { date: string; value: number };

export type Transaction = {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  quantity: number;
  price: number;
  executed_at: string;
};

export type Watchlist = { id: string; name: string };
export type WatchlistItem = { id: string; symbol: string; created_at: string };

export type MarketInstrument = {
  name: string;
  symbol: string;
  region: string;
  price?: number | null;
  change?: number;
  change_pct?: number | null;
  status: string;
};

export type StockOption = {
  symbol: string;
  name: string;
  sector: string;
  exchange?: string;
};

export type StockHistoryPoint = {
  date: string;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close: number;
  volume?: number | null;
};

export type StockDetails = StockOption & {
  price?: number | null;
  change?: number | null;
  change_pct?: number | null;
  high?: number | null;
  low?: number | null;
  previous_close?: number | null;
  volume?: number | null;
  status: string;
  provider?: string | null;
  data_status?: "fresh" | "unavailable";
  fetched_at?: string;
  history_quality?: {
    points: number;
    invalid_points: number;
    duplicate_dates: number;
    status: string;
  };
  corporate_actions?: { date: string; type: string; value: number }[];
  purchase_price?: number | null;
  holding_quantity?: number | null;
  holding_invested?: number | null;
  holding_current_value?: number | null;
  holding_pnl?: number | null;
  holding_pnl_pct?: number | null;
  history?: StockHistoryPoint[];
  intraday_history?: StockHistoryPoint[];
  benchmark?: StockHistoryPoint[];
  benchmark_symbol?: string;
  stock_return_pct?: number | null;
  benchmark_return_pct?: number | null;
  indicators?: { sma_20?: number | null; ema_20?: number | null; rsi_14?: number | null };
  forecast?: {
    status: string;
    method?: string;
    forecast?: number;
    lower_bound?: number;
    upper_bound?: number;
  };
  forecast_validation?: {
    status: string;
    test_points?: number;
    directional_accuracy?: number;
    strategy_return_pct?: number;
    buy_hold_return_pct?: number;
  };
  fundamentals?: {
    market_cap?: number | null;
    pe_ratio?: number | null;
    dividend_yield?: number | null;
    week52_high?: number | null;
    week52_low?: number | null;
  };
};

export type AuthUser = {
  id: string;
  email: string;
  display_name?: string | null;
  is_admin?: boolean;
};

export type AlertRule = {
  id: string;
  symbol: string;
  rule: "price_above" | "price_below" | "change_pct_above" | "change_pct_below";
  threshold: number;
  cooldown_minutes: number;
  last_triggered_at?: string | null;
  active: boolean;
};

export type AlertDelivery = {
  id: string;
  alert_id?: string;
  symbol?: string;
  channel: string;
  status: string;
  message: string;
  error?: string | null;
  created_at: string;
};

export type ResearchDocument = {
  id: string;
  symbol?: string | null;
  source_url: string;
  source_title: string;
  content_hash: string;
  created_at: string;
};

export type ResearchResult = {
  score: number;
  symbol?: string | null;
  citation: { document_id: string; title: string; url: string };
  excerpt: string;
};

export type SupervisorAudit = {
  verdict: "SHIP" | "REPAIR" | "REJECT";
  score: number;
  latency_ms: number;
  rubrics: { id: string; label: string; passed: boolean; detail: string }[];
  trajectory: { step: number; actor: string; action: string; status: string; detail: string }[];
};

export type SupervisorAnalysis = {
  status: string;
  question: string;
  evidence_valid: boolean;
  warnings: string[];
  approval_required: boolean;
  checkpoint_id: string;
  audit?: SupervisorAudit;
  outputs: {
    agent: string;
    status: string;
    summary: string;
    warnings: string[];
    evidence: { title: string; url: string; excerpt: string; document_id: string }[];
  }[];
};

export type ResearchNote = {
  id: string;
  symbol?: string | null;
  body: string;
  created_at: string;
};

export type ForecastHistoryRecord = {
  id: string;
  symbol: string;
  model_name: string;
  model_version: string;
  forecast: number;
  lower_bound?: number | null;
  upper_bound?: number | null;
  created_at: string;
  validation?: { directional_accuracy?: number; strategy_return_pct?: number; buy_hold_return_pct?: number };
};

export type NewsArticle = {
  title: string;
  url: string;
  source: string;
  source_domain?: string | null;
  favicon_url?: string | null;
  image_url?: string | null;
  published_at?: string | null;
  description?: string | null;
  sentiment?: string;
};

export type RiskMetric = {
  symbol: string;
  status: string;
  observations?: number;
  volatility?: number;
  max_drawdown?: number;
  downside_deviation?: number;
};

export type DisplayPreferences = {
  theme: "dark" | "light";
  workspace: NavKey;
  currency: string;
  timezone: string;
  sound: boolean;
};

export type ToastMessage = {
  id: string;
  tone: "success" | "error" | "info";
  text: string;
};

export type MarketDataStatus = {
  provider_calls: number;
  provider_failures: number;
  cache_hits: number;
  persistent_cache_hits: number;
  providers: string[];
  quote_cache_ttl_seconds: number;
  history_cache_ttl_seconds: number;
};
