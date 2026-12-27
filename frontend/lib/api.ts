import type { Holding, PortfolioResponse, StockOption } from "./types";

/**
 * Resolves the FastAPI `/api` base URL consistently across every view.
 * Accepts:
 *   - Empty / unset → uses `/api` in production (proxied via Caddy/Next rewrites),
 *     or `http://<hostname>:8000/api` in local dev.
 *   - Full URL with `/api/portfolio` → normalizes to `/api`.
 *   - Full URL with `/api` → uses as-is.
 *   - Origin only (e.g. `https://api.example.com`) → appends `/api`.
 */
export function getApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    const cleaned = configured.replace(/\/+$/, "");
    if (cleaned.endsWith("/api/portfolio")) return cleaned.slice(0, -"/portfolio".length);
    if (cleaned.endsWith("/api")) return cleaned;
    return `${cleaned}/api`;
  }
  if (typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${protocol}//${hostname}:8000/api`;
    }
    return "/api";
  }
  return "http://localhost:8000/api";
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const base = getApiBase();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${base}${normalizedPath}`, {
    credentials: "include",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  let body: any = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    body = await response.json();
  } else {
    const text = await response.text();
    body = text ? { detail: text } : null;
  }
  if (!response.ok) {
    throw new Error(apiErrorMessage(body, `Request failed (${response.status})`));
  }
  return body as T;
}

export function apiErrorMessage(body: any, fallback: string): string {
  if (typeof body?.detail === "string") return body.detail;
  if (Array.isArray(body?.detail)) {
    return body.detail.map((item: any) => item?.msg || "Invalid input").join(", ");
  }
  return fallback;
}

export const STOCK_DIRECTORY: StockOption[] = [
  ["RELIANCE.NS", "Reliance Industries", "Energy"],
  ["TCS.NS", "Tata Consultancy Services", "Technology"],
  ["INFY.NS", "Infosys", "Technology"],
  ["HDFCBANK.NS", "HDFC Bank", "Financials"],
  ["ICICIBANK.NS", "ICICI Bank", "Financials"],
  ["SBIN.NS", "State Bank of India", "Financials"],
  ["ITC.NS", "ITC", "Consumer"],
  ["HINDUNILVR.NS", "Hindustan Unilever", "Consumer"],
  ["BHARTIARTL.NS", "Bharti Airtel", "Communication"],
  ["LT.NS", "Larsen & Toubro", "Industrials"],
  ["TATAMOTORS.NS", "Tata Motors", "Industrials"],
  ["MARUTI.NS", "Maruti Suzuki India", "Consumer"],
  ["AAPL", "Apple", "Technology"],
  ["MSFT", "Microsoft", "Technology"],
  ["GOOGL", "Alphabet", "Communication"],
  ["AMZN", "Amazon", "Consumer"],
  ["NVDA", "NVIDIA", "Technology"],
  ["TSLA", "Tesla", "Consumer"],
].map(([symbol, name, sector]) => ({ symbol, name, sector, exchange: symbol.endsWith(".NS") ? "NSE" : "US" }));

export function uniqueStocks(stocks: StockOption[]): StockOption[] {
  return Array.from(new Map(stocks.map((stock) => [`${stock.symbol}|${stock.name}`, stock])).values());
}

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function stockRank(stock: StockOption, normalized: string): [number, string] {
  const bareQuery = normalized.replace(/\.(ns|bo)$/i, "").trim();
  const sym = stock.symbol.toLowerCase();
  const bareSym = sym.replace(/\.(ns|bo)$/i, "");
  const name = stock.name.toLowerCase();
  if (sym === normalized || bareSym === bareQuery) return [0, sym];
  if (bareSym.startsWith(bareQuery) || sym.startsWith(normalized)) return [1, sym];
  if (name.startsWith(normalized)) return [2, sym];
  return [3, sym];
}

export async function searchLocalUniverse(query: string): Promise<StockOption[]> {
  try {
    const response = await fetch("/equity_universe.csv");
    if (!response.ok) return [];
    const rows = (await response.text()).split(/\r?\n/).slice(1).filter(Boolean);
    const normalized = query.trim().toLowerCase();
    const bareQuery = normalized.replace(/\.(ns|bo)$/i, "").trim();
    const showAll = normalized === "nse" || !normalized;
    const matches = rows
      .map((line) => parseCsvRow(line))
      .filter(([symbol, name]) => Boolean(symbol && name))
      .map(([symbol, name]) => ({ symbol: `${symbol}.NS`, name, sector: "Other", exchange: "NSE" }))
      .filter((stock) => {
        if (showAll) return true;
        const lowerSym = stock.symbol.toLowerCase();
        return lowerSym.includes(bareQuery) || lowerSym.includes(normalized) || stock.name.toLowerCase().includes(normalized);
      });
    if (!showAll) {
      matches.sort((a, b) => {
        const [rankA, symA] = stockRank(a, normalized);
        const [rankB, symB] = stockRank(b, normalized);
        return rankA !== rankB ? rankA - rankB : symA.localeCompare(symB);
      });
    }
    return matches.slice(0, 50);
  } catch {
    return [];
  }
}

export function normalizePortfolio(data: any): PortfolioResponse {
  const total = data?.summary?.total_value || 0;
  return {
    ...data,
    holdings: (data?.holdings || []).map((item: any): Holding => ({
      ...item,
      price:
        item.current_price == null
          ? "Unavailable"
          : `₹${Number(item.current_price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      return: item.pnl_pct == null ? "—" : `${Number(item.pnl_pct) >= 0 ? "+" : ""}${Number(item.pnl_pct).toFixed(2)}%`,
      tone: item.pnl_pct == null ? "muted" : Number(item.pnl_pct) < 0 ? "negative" : "positive",
      weight:
        item.current_value && total
          ? `${((Number(item.current_value) / total) * 100).toFixed(1)}%`
          : "—",
    })),
  };
}

export function formatMoney(value: number | null | undefined, currency = "INR (₹)", decimals = 0): string {
  if (value == null || Number.isNaN(value)) return "—";
  const opts = {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  };
  if (currency.startsWith("USD")) {
    return `$${value.toLocaleString("en-US", opts)}`;
  }
  if (currency.startsWith("EUR")) {
    return `€${value.toLocaleString("de-DE", opts)}`;
  }
  return `₹${value.toLocaleString("en-IN", opts)}`;
}

export function formatMarketPointDate(value: string): string {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function exportHoldingsCsv(holdings: Holding[]): void {
  const rows = holdings.map((item) => [
    item.symbol,
    item.name,
    item.sector,
    item.quantity ?? 1,
    item.avg_buy_price ?? 0,
    item.buy_date ?? "",
    item.price,
    item.return,
    item.weight,
  ]);
  const csv = [
    ["symbol", "name", "sector", "quantity", "avg_buy_price", "buy_date", "market_price", "return", "allocation"],
    ...rows,
  ]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "alphasage-portfolio.csv";
  link.click();
  URL.revokeObjectURL(url);
}
