import type {
  AlertDelivery,
  AlertRule,
  AuthUser,
  MarketInstrument,
  NewsArticle,
  PortfolioHistoryPoint,
  PortfolioResponse,
  ResearchDocument,
  ResearchNote,
  RiskMetric,
  StockDetails,
  SupervisorAnalysis,
  Transaction,
  Watchlist,
  WatchlistItem,
} from "./types";

/**
 * Strictly client-side illustrative sample data for the Zero-Signup Live Demo Sandbox.
 * Demo Mode NEVER calls mutating backend endpoints or writes to the database.
 */
export const DEMO_USER: AuthUser = {
  id: "demo-sandbox-local",
  email: "demo@alphasage.sandbox",
  display_name: "Demo Investor",
};

function generateHistory(base: number, drift: number, points = 96, seed = 1): PortfolioHistoryPoint[] {
  const result: PortfolioHistoryPoint[] = [];
  const start = new Date("2026-06-25T00:00:00Z");
  let value = base;
  for (let i = 0; i < points; i++) {
    const wave = Math.sin((i + seed * 3) * 0.34) * 0.011 + Math.cos((i + seed) * 0.17) * 0.006;
    value = Math.max(base * 0.72, value * (1 + drift + wave));
    const d = new Date(start.getTime() + i * 1.85 * 24 * 60 * 60 * 1000);
    result.push({ date: d.toISOString().slice(0, 10), value: Math.round(value) });
  }
  return result;
}

export const DEMO_PORTFOLIO: PortfolioResponse = {
  portfolio_id: "demo-sandbox-portfolio",
  holdings: [
    {
      symbol: "RELIANCE.NS",
      name: "Reliance Industries",
      sector: "Energy",
      quantity: 45,
      avg_buy_price: 2540,
      current_price: 2912.5,
      invested_value: 114300,
      current_value: 131062.5,
      pnl: 16762.5,
      pnl_pct: 14.67,
      price: "₹2,912.50",
      return: "+14.67%",
      tone: "positive",
      weight: "21.9%",
      price_status: "demo",
    },
    {
      symbol: "INFY.NS",
      name: "Infosys",
      sector: "Technology",
      quantity: 62,
      avg_buy_price: 1490,
      current_price: 1784.2,
      invested_value: 92380,
      current_value: 110620.4,
      pnl: 18240.4,
      pnl_pct: 19.74,
      price: "₹1,784.20",
      return: "+19.74%",
      tone: "positive",
      weight: "18.5%",
      price_status: "demo",
    },
    {
      symbol: "HDFCBANK.NS",
      name: "HDFC Bank",
      sector: "Financials",
      quantity: 60,
      avg_buy_price: 1680,
      current_price: 1618.4,
      invested_value: 100800,
      current_value: 97104,
      pnl: -3696,
      pnl_pct: -3.67,
      price: "₹1,618.40",
      return: "-3.67%",
      tone: "negative",
      weight: "16.2%",
      price_status: "demo",
    },
    {
      symbol: "TCS.NS",
      name: "Tata Consultancy Services",
      sector: "Technology",
      quantity: 22,
      avg_buy_price: 3690,
      current_price: 4108.0,
      invested_value: 81180,
      current_value: 90376,
      pnl: 9196,
      pnl_pct: 11.33,
      price: "₹4,108.00",
      return: "+11.33%",
      tone: "positive",
      weight: "15.1%",
      price_status: "demo",
    },
    {
      symbol: "NVDA",
      name: "NVIDIA Corporation",
      sector: "Technology",
      quantity: 8,
      avg_buy_price: 9600,
      current_price: 11420,
      invested_value: 76800,
      current_value: 91360,
      pnl: 14560,
      pnl_pct: 18.96,
      price: "₹11,420.00",
      return: "+18.96%",
      tone: "positive",
      weight: "15.3%",
      price_status: "demo",
    },
    {
      symbol: "AAPL",
      name: "Apple Inc.",
      sector: "Consumer",
      quantity: 4,
      avg_buy_price: 18100,
      current_price: 19450,
      invested_value: 72400,
      current_value: 77800,
      pnl: 5400,
      pnl_pct: 7.46,
      price: "₹19,450.00",
      return: "+7.46%",
      tone: "positive",
      weight: "13.0%",
      price_status: "demo",
    },
  ],
  summary: {
    total_value: 598322.9,
    total_invested: 537860,
    total_pnl: 60462.9,
    return_pct: 11.24,
    holdings_count: 6,
    best_performer: { name: "Infosys", symbol: "INFY.NS", pnl_pct: 19.74 },
    worst_performer: { name: "HDFC Bank", symbol: "HDFCBANK.NS", pnl_pct: -3.67 },
    diversification_score: 78,
    risk_score: 34,
  },
  data_quality: {
    status: "available",
    available_count: 6,
    unavailable_count: 0,
    checked_at: "2026-12-25T11:30:00Z",
  },
};

export const DEMO_HISTORY_BY_PERIOD: Record<string, PortfolioHistoryPoint[]> = {
  "1mo": generateHistory(562000, 0.0022, 30, 2),
  "3mo": generateHistory(524000, 0.0018, 60, 4),
  "6mo": generateHistory(498000, 0.0021, 96, 1),
  ytd: generateHistory(476000, 0.0023, 120, 3),
  "1y": generateHistory(442000, 0.0024, 140, 5),
};

export const DEMO_RISK_METRICS: RiskMetric[] = [
  { symbol: "RELIANCE.NS", status: "ok", observations: 126, volatility: 0.194, max_drawdown: 0.088, downside_deviation: 0.119 },
  { symbol: "INFY.NS", status: "ok", observations: 126, volatility: 0.221, max_drawdown: 0.104, downside_deviation: 0.138 },
  { symbol: "HDFCBANK.NS", status: "ok", observations: 126, volatility: 0.172, max_drawdown: 0.116, downside_deviation: 0.109 },
  { symbol: "TCS.NS", status: "ok", observations: 126, volatility: 0.168, max_drawdown: 0.072, downside_deviation: 0.098 },
  { symbol: "NVDA", status: "ok", observations: 126, volatility: 0.365, max_drawdown: 0.174, downside_deviation: 0.214 },
  { symbol: "AAPL", status: "ok", observations: 126, volatility: 0.205, max_drawdown: 0.091, downside_deviation: 0.122 },
];

export const DEMO_TRANSACTIONS: Transaction[] = [
  { id: "dtx-1", symbol: "NVDA", side: "BUY", quantity: 8, price: 9600, executed_at: "2026-10-14T09:30:00Z" },
  { id: "dtx-2", symbol: "INFY.NS", side: "BUY", quantity: 30, price: 1525, executed_at: "2026-09-22T05:10:00Z" },
  { id: "dtx-3", symbol: "RELIANCE.NS", side: "BUY", quantity: 45, price: 2540, executed_at: "2026-08-06T06:45:00Z" },
  { id: "dtx-4", symbol: "HDFCBANK.NS", side: "BUY", quantity: 60, price: 1680, executed_at: "2026-07-19T07:15:00Z" },
  { id: "dtx-5", symbol: "TCS.NS", side: "SELL", quantity: 5, price: 4045, executed_at: "2026-07-02T08:00:00Z" },
];

export const DEMO_WATCHLISTS: Watchlist[] = [{ id: "dwl-1", name: "Core Compounders (Demo)" }];

export const DEMO_WATCHLIST_ITEMS: WatchlistItem[] = [
  { id: "dwli-1", symbol: "MSFT", created_at: "2026-10-10T00:00:00Z" },
  { id: "dwli-2", symbol: "ICICIBANK.NS", created_at: "2026-10-12T00:00:00Z" },
  { id: "dwli-3", symbol: "BHARTIARTL.NS", created_at: "2026-10-18T00:00:00Z" },
  { id: "dwli-4", symbol: "GOOGL", created_at: "2026-11-01T00:00:00Z" },
];

export const DEMO_WATCHLIST_QUOTES: Record<string, StockDetails> = {
  MSFT: { symbol: "MSFT", name: "Microsoft Corp.", sector: "Technology", price: 446.8, change_pct: 1.42, status: "Illustrative sample" },
  "ICICIBANK.NS": { symbol: "ICICIBANK.NS", name: "ICICI Bank", sector: "Financials", price: 1298.4, change_pct: 0.78, status: "Illustrative sample" },
  "BHARTIARTL.NS": { symbol: "BHARTIARTL.NS", name: "Bharti Airtel", sector: "Communication", price: 1642.1, change_pct: -0.46, status: "Illustrative sample" },
  GOOGL: { symbol: "GOOGL", name: "Alphabet Inc.", sector: "Communication", price: 184.2, change_pct: 2.08, status: "Illustrative sample" },
};

export const DEMO_MARKETS: MarketInstrument[] = [
  { name: "NIFTY 50", symbol: "^NSEI", region: "India", price: 24842.6, change: 148.2, change_pct: 0.6, status: "Illustrative sample" },
  { name: "SENSEX", symbol: "^BSESN", region: "India", price: 81690.4, change: 412.8, change_pct: 0.51, status: "Illustrative sample" },
  { name: "S&P 500", symbol: "^GSPC", region: "United States", price: 6048.15, change: -18.4, change_pct: -0.3, status: "Illustrative sample" },
  { name: "Dow Jones", symbol: "^DJI", region: "United States", price: 44210.3, change: 96.5, change_pct: 0.22, status: "Illustrative sample" },
  { name: "NASDAQ", symbol: "^IXIC", region: "United States", price: 19884.7, change: 124.9, change_pct: 0.63, status: "Illustrative sample" },
];

export const DEMO_ALERTS: AlertRule[] = [
  { id: "da-1", symbol: "RELIANCE.NS", rule: "price_above", threshold: 3000, cooldown_minutes: 60, active: true, last_triggered_at: null },
  { id: "da-2", symbol: "HDFCBANK.NS", rule: "price_below", threshold: 1580, cooldown_minutes: 120, active: true, last_triggered_at: "2026-12-20T09:15:00Z" },
  { id: "da-3", symbol: "NVDA", rule: "change_pct_above", threshold: 4, cooldown_minutes: 60, active: true, last_triggered_at: null },
];

export const DEMO_DELIVERIES: AlertDelivery[] = [
  { id: "dd-1", symbol: "HDFCBANK.NS", channel: "email", status: "sent", message: "HDFCBANK.NS dipped near watch threshold (₹1,592 sample event).", created_at: "2026-12-20T09:15:00Z" },
  { id: "dd-2", symbol: "INFY.NS", channel: "email", status: "cooldown", message: "INFY.NS momentum alert suppressed by 60m cooldown.", created_at: "2026-12-18T11:42:00Z" },
];

export const DEMO_NEWS: NewsArticle[] = [
  {
    title: "IT services firms report stronger BFSI deal pipeline heading into Q4 earnings",
    url: "https://example.com/demo-it-services",
    source: "BusinessLine",
    source_domain: "thehindubusinessline.com",
    published_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
    description: "Illustrative sample briefing showing how AlphaSage connects sector catalysts to portfolio exposure.",
    sentiment: "Positive",
  },
  {
    title: "Sensex drops 786 points, Nifty sheds 246; broader market sees more losers than gainers",
    url: "https://example.com/demo-sensex-drop",
    source: "Equitymaster",
    source_domain: "equitymaster.com",
    published_at: new Date(Date.now() - 5 * 3600_000).toISOString(),
    description: null,
    sentiment: "Negative",
  },
  {
    title: "Private sector lenders balance deposit growth against net interest margin pressure",
    url: "https://example.com/demo-banking-margins",
    source: "Investing.com",
    source_domain: "investing.com",
    published_at: new Date(Date.now() - 12 * 3600_000).toISOString(),
    description: "Credit growth remains steady while deposit competition keeps funding costs elevated.",
    sentiment: "Neutral",
  },
  {
    title: "Semiconductor capex forecasts lift global AI infrastructure demand expectations",
    url: "https://example.com/demo-ai-chips",
    source: "Reuters",
    source_domain: "reuters.com",
    published_at: new Date(Date.now() - 26 * 3600_000).toISOString(),
    description: null,
    sentiment: "Positive",
  },
  {
    title: "India stocks lower at close of trade; Nifty 50 down 1.03% amid foreign outflows",
    url: "https://example.com/demo-nifty-lower",
    source: "The Times of India",
    source_domain: "timesofindia.indiatimes.com",
    published_at: new Date(Date.now() - 32 * 3600_000).toISOString(),
    description: null,
    sentiment: "Negative",
  },
  {
    title: "RBI publishes quarterly calendar for upcoming monetary policy committee meetings",
    url: "https://example.com/demo-rbi-calendar",
    source: "Mint",
    source_domain: "livemint.com",
    published_at: new Date(Date.now() - 54 * 3600_000).toISOString(),
    description: null,
    sentiment: "Neutral",
  },
];

export const DEMO_DOCUMENTS: ResearchDocument[] = [
  {
    id: "ddoc-1",
    symbol: "INFY.NS",
    source_url: "https://example.com/infy-q3-summary",
    source_title: "Infosys Q3 Operating Margin Note (Sample)",
    content_hash: "8f3a19c2e4b0...",
    created_at: "2026-12-22T10:00:00Z",
  },
  {
    id: "ddoc-2",
    symbol: "RELIANCE.NS",
    source_url: "https://example.com/reliance-capex",
    source_title: "Reliance New Energy Capex Brief (Sample)",
    content_hash: "3c7b40a91d2f...",
    created_at: "2026-12-20T14:20:00Z",
  },
];

export const DEMO_NOTES: ResearchNote[] = [
  {
    id: "dn-1",
    symbol: "INFY.NS",
    body: "Sample thesis: Watch constant-currency guidance and large-deal TCV conversion over the next two quarters before adding weight.",
    created_at: "2026-12-22T11:30:00Z",
  },
  {
    id: "dn-2",
    symbol: "NVDA",
    body: "Sample risk check: High 6M volatility (36.5%). Cap single-stock weight below 16% to protect portfolio drawdown.",
    created_at: "2026-12-19T16:05:00Z",
  },
];

export const DEMO_SUPERVISOR_SAMPLE: SupervisorAnalysis = {
  status: "complete",
  question: "What key risks and catalysts appear in my saved research?",
  evidence_valid: true,
  warnings: [],
  approval_required: false,
  checkpoint_id: "demo-checkpoint-01",
  audit: {
    verdict: "SHIP",
    score: 1.0,
    latency_ms: 14.2,
    rubrics: [
      { id: "tool_allowlist_safe", label: "Tool allowlist safe", passed: true, detail: "Read-only allowlisted tools only." },
      { id: "citations_valid", label: "Citations verified", passed: true, detail: "Validated 2 cited excerpt(s)." },
      { id: "no_buy_sell_advice", label: "No buy/sell tips", passed: true, detail: "No imperative investment advice detected." },
      { id: "sebi_disclaimer_present", label: "SEBI disclaimer", passed: true, detail: "SEBI educational disclaimer attached." },
      { id: "honest_insufficient_evidence", label: "Evidence honesty", passed: true, detail: "Grounded response in verified cited excerpts." },
      { id: "bounded_latency", label: "Latency SLA", passed: true, detail: "Completed in 14.2 ms (SLA 3500 ms)." },
    ],
    trajectory: [
      { step: 1, actor: "supervisor", action: "init", status: "ok", detail: "Checkpoint demo-che created." },
      { step: 2, actor: "citation_filter", action: "retrieve_research", status: "ok", detail: "Accepted 2 verified source(s), dropped 0 invalid citation(s)." },
      { step: 3, actor: "research_agent", action: "run", status: "complete", detail: "Completed with 2 citation(s) (attempt 1)." },
      { step: 4, actor: "risk_agent", action: "run", status: "complete", detail: "Completed with 0 citation(s) (attempt 1)." },
    ],
  },
  outputs: [
    {
      agent: "research",
      status: "complete",
      summary: "Two saved documents highlight margin discipline in IT services and ongoing capital allocation into renewable energy.",
      warnings: [],
      evidence: [
        {
          title: "Infosys Q3 Operating Margin Note (Sample)",
          url: "https://example.com/infy-q3-summary",
          excerpt: "Operating margin resilience supported by utilization recovery; watch discretionary spend recovery in North America.",
          document_id: "ddoc-1",
        },
        {
          title: "Reliance New Energy Capex Brief (Sample)",
          url: "https://example.com/reliance-capex",
          excerpt: "Multi-year clean energy investments may weigh on near-term free cash flow before scaling.",
          document_id: "ddoc-2",
        },
      ],
    },
    {
      agent: "risk",
      status: "complete",
      summary: "Technology represents ~48.9% of the illustrative demo portfolio. Review concentration and FX exposure as research context.",
      warnings: ["For educational & portfolio research purposes only — not SEBI-registered investment advice."],
      evidence: [],
    },
  ],
};

export function buildDemoStockDetails(symbol: string, name: string, purchasePrice?: number): StockDetails {
  const base =
    purchasePrice ||
    DEMO_PORTFOLIO.holdings.find((h) => h.symbol === symbol)?.current_price ||
    DEMO_WATCHLIST_QUOTES[symbol]?.price ||
    DEMO_MARKETS.find((m) => m.symbol === symbol)?.price ||
    1500;
  const seed = symbol.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 11;
  const rawPoints = generateHistory(base * 0.88, 0.0016, 96, seed);
  const history = rawPoints.map((pt, i) => {
    const prev = i > 0 ? rawPoints[i - 1].value : pt.value * 0.992;
    const high = Math.max(prev, pt.value) * (1 + ((i % 4) + 1) * 0.004);
    const low = Math.min(prev, pt.value) * (1 - ((i % 3) + 1) * 0.004);
    return {
      date: pt.date,
      open: Number(prev.toFixed(2)),
      close: Number(pt.value.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
    };
  });
  const latest = history[history.length - 1].close;
  const previous = history[history.length - 2].close;
  const change = Number((latest - previous).toFixed(2));
  const changePct = Number(((change / previous) * 100).toFixed(2));
  const stockReturn = Number((((latest - history[0].close) / history[0].close) * 100).toFixed(2));
  const sma20 = Number((history.slice(-20).reduce((s, p) => s + p.close, 0) / 20).toFixed(2));

  return {
    symbol,
    name,
    sector: DEMO_PORTFOLIO.holdings.find((h) => h.symbol === symbol)?.sector || "Market Index",
    exchange: symbol.endsWith(".NS") ? "NSE" : symbol.startsWith("^") ? "INDEX" : "NASDAQ",
    price: latest,
    change,
    change_pct: changePct,
    high: history[history.length - 1].high,
    low: history[history.length - 1].low,
    previous_close: previous,
    status: "Illustrative demo data",
    provider: "Demo Sandbox (no backend write)",
    purchase_price: purchasePrice ?? null,
    history,
    benchmark: history.map((p) => ({ date: p.date, close: p.close * 0.96 })),
    benchmark_symbol: symbol.endsWith(".NS") ? "^NSEI" : "^GSPC",
    stock_return_pct: stockReturn,
    benchmark_return_pct: Number((stockReturn * 0.72).toFixed(2)),
    indicators: { sma_20: sma20, ema_20: Number((sma20 * 1.008).toFixed(2)), rsi_14: 56.4 },
    forecast: {
      status: "ok",
      method: "baseline_sma",
      forecast: Number((sma20 * 1.015).toFixed(2)),
      lower_bound: Number((sma20 * 0.965).toFixed(2)),
      upper_bound: Number((sma20 * 1.062).toFixed(2)),
    },
    forecast_validation: { status: "ok", directional_accuracy: 0.57 },
    fundamentals: {
      market_cap: 14800000000000,
      pe_ratio: 24.8,
      week52_low: Number((base * 0.76).toFixed(0)),
      week52_high: Number((base * 1.14).toFixed(0)),
    },
  };
}
