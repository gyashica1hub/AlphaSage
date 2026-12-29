"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Command,
  Compass,
  Database,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  Moon,
  Newspaper,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  WalletCards,
  Watch,
  X,
} from "lucide-react";
import type {
  AlertDelivery,
  AlertRule,
  AuthUser,
  DisplayPreferences,
  MarketInstrument,
  NavKey,
  PortfolioHistoryPoint,
  PortfolioResponse,
  RiskMetric,
  StockDetails,
  ToastMessage,
  Transaction,
  Watchlist,
  WatchlistItem,
} from "../lib/types";
import { apiFetch, getApiBase, normalizePortfolio } from "../lib/api";
import {
  DEMO_ALERTS,
  DEMO_DELIVERIES,
  DEMO_HISTORY_BY_PERIOD,
  DEMO_MARKETS,
  DEMO_PORTFOLIO,
  DEMO_RISK_METRICS,
  DEMO_TRANSACTIONS,
  DEMO_USER,
  DEMO_WATCHLISTS,
  DEMO_WATCHLIST_ITEMS,
  DEMO_WATCHLIST_QUOTES,
  buildDemoStockDetails,
} from "../lib/demoData";
import {
  AuroraBackdrop,
  EASE_PREMIUM,
  ToastStack,
} from "../components/ui/MotionPrimitives";
import { CommandPalette } from "../components/ui/CommandPalette";
import { GuidedTour } from "../components/ui/GuidedTour";
import { AlphaSageLogo } from "../components/ui/AlphaSageLogo";
import { AlphaSageSplash } from "../components/ui/AlphaSageSplash";
import { FeedbackModal, WaitlistModal } from "../components/ui/FeedbackAndWaitlistModals";
import { AuthShowcase } from "../components/auth/AuthShowcase";
import { StockPreviewDrawer } from "../components/ui/StockPreviewDrawer";
import { DashboardView } from "../components/views/DashboardView";
import { PortfolioView } from "../components/views/PortfolioView";
import { MarketsView } from "../components/views/MarketsView";
import { ResearchView } from "../components/views/ResearchView";
import { AlertsView, WatchlistsView } from "../components/views/WatchlistsAndAlertsView";
import { SystemHealthView } from "../components/views/SystemHealthView";
import {
  BlogView,
  DataCoverageView,
  PricingView,
  ScannerView,
  SettingsView,
} from "../components/views/SecondaryViews";

const NAV_ITEMS: { label: NavKey; icon: typeof LayoutDashboard; group: "Platform" | "Markets" | "Account"; badge?: string }[] = [
  { label: "Dashboard", icon: LayoutDashboard, group: "Platform" },
  { label: "Scanner", icon: Search, group: "Platform" },
  { label: "Global markets", icon: Globe2, group: "Markets" },
  { label: "Portfolio", icon: BriefcaseBusiness, group: "Markets" },
  { label: "Watchlists", icon: Watch, group: "Markets" },
  { label: "Alerts", icon: Bell, group: "Markets" },
  { label: "News intelligence", icon: Newspaper, group: "Markets", badge: "AI" },
  { label: "Blog", icon: BookOpen, group: "Markets" },
  { label: "Pricing", icon: WalletCards, group: "Account" },
  { label: "Data coverage", icon: Database, group: "Account" },
  { label: "System health", icon: Activity, group: "Account", badge: "LIVE" },
  { label: "Settings", icon: Settings, group: "Account" },
];

const DEFAULT_PREFS: DisplayPreferences = {
  theme: "dark",
  workspace: "Dashboard",
  currency: "INR (₹)",
  timezone: "Asia/Kolkata",
  sound: false,
};

export default function Home() {
  const [active, setActive] = useState<NavKey>("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [splashMinDone, setSplashMinDone] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistDismissed, setWaitlistDismissed] = useState(false);
  const [externalFeedbackUrl, setExternalFeedbackUrl] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [portfolioError, setPortfolioError] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<DisplayPreferences>(DEFAULT_PREFS);
  const [displayName, setDisplayName] = useState("");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Auth state
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({ email: "", password: "", display_name: "" });
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerificationSent, setEmailVerificationSent] = useState(false);
  const [verificationOtp, setVerificationOtp] = useState("");
  const [resetOtp, setResetOtp] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const isPoppingRef = useRef(false);
  const historyReadyRef = useRef(false);

  // Data state
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [portfolioLoading, setPortfolioLoading] = useState(true);
  const [portfolioRefreshing, setPortfolioRefreshing] = useState(false);
  const [historyPoints, setHistoryPoints] = useState<PortfolioHistoryPoint[]>([]);
  const [historyPeriod, setHistoryPeriod] = useState("6mo");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [riskMetrics, setRiskMetrics] = useState<RiskMetric[]>([]);
  const [riskLoading, setRiskLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [watchlists, setWatchlists] = useState<Watchlist[]>([]);
  const [watchlistItems, setWatchlistItems] = useState<WatchlistItem[]>([]);
  const [watchlistQuotes, setWatchlistQuotes] = useState<Record<string, StockDetails>>({});
  const [watchlistRefreshing, setWatchlistRefreshing] = useState(false);
  const [marketInstruments, setMarketInstruments] = useState<MarketInstrument[]>([]);
  const [marketsLoading, setMarketsLoading] = useState(false);
  const [selectedMarket, setSelectedMarket] = useState<StockDetails | null>(null);
  const [selectedMarketLoading, setSelectedMarketLoading] = useState(false);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [browserNotifications, setBrowserNotifications] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [deliveries, setDeliveries] = useState<AlertDelivery[]>([]);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);

  // Stock preview drawer
  const [stockDetails, setStockDetails] = useState<StockDetails | null>(null);
  const [stockDetailsLoading, setStockDetailsLoading] = useState(false);
  const [stockDetailsExpanded, setStockDetailsExpanded] = useState(false);

  const notify = useCallback((tone: ToastMessage["tone"], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Run the 3D AlphaSage arrow-launch intro cleanly on initial page load (~1.85s)
  useEffect(() => {
    const timer = window.setTimeout(() => setSplashMinDone(true), 1850);
    return () => window.clearTimeout(timer);
  }, []);

  // Auto-open the guided onboarding tour once for newly signed-in users
  useEffect(() => {
    if (!authChecked || !authUser || demoMode || (!splashDismissed && !splashMinDone)) return;
    const key = `alphasage.tour.done.${authUser.id}`;
    if (!localStorage.getItem(key)) {
      const timer = window.setTimeout(() => setTourOpen(true), 700);
      return () => window.clearTimeout(timer);
    }
  }, [authChecked, authUser, demoMode, splashDismissed, splashMinDone]);

  // Hydrate saved display preferences
  useEffect(() => {
    try {
      const savedDisplay = localStorage.getItem("alphasage.display");
      if (savedDisplay) {
        const parsed = { ...DEFAULT_PREFS, ...JSON.parse(savedDisplay) } as DisplayPreferences;
        setPreferences(parsed);
        document.documentElement.dataset.theme = parsed.theme;
      }
      const savedCompact = localStorage.getItem("alphasage.compactMode") === "true";
      document.documentElement.dataset.compactMode = savedCompact ? "true" : "false";
      setDisplayName(localStorage.getItem("alphasage.displayName") || "");
      setWaitlistDismissed(localStorage.getItem("alphasage.waitlistDismissed") === "true");
    } catch {
      // Ignore malformed localStorage
    }
    fetch(`${getApiBase()}/config/public`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.external_feedback_url) setExternalFeedbackUrl(data.external_feedback_url);
      })
      .catch(() => undefined);
  }, []);

  const savePreferences = (
    prefs: DisplayPreferences,
    newName: string,
    compactMode: boolean,
    emailUpdates: boolean
  ) => {
    setPreferences(prefs);
    setDisplayName(newName);
    localStorage.setItem("alphasage.display", JSON.stringify(prefs));
    localStorage.setItem("alphasage.displayName", newName);
    localStorage.setItem("alphasage.compactMode", String(compactMode));
    localStorage.setItem("alphasage.emailUpdates", String(emailUpdates));
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.dataset.compactMode = compactMode ? "true" : "false";
  };

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => {
      const nextTheme = prev.theme === "dark" ? "light" : "dark";
      const next = { ...prev, theme: nextTheme } as DisplayPreferences;
      document.documentElement.dataset.theme = nextTheme;
      localStorage.setItem("alphasage.display", JSON.stringify(next));
      return next;
    });
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K Command Palette & g-chord navigation
  useEffect(() => {
    let chordPending = false;
    let chordTimer = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      const target = event.target as HTMLElement | null;
      const typing =
        target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
      if (typing || paletteOpen || (!authUser && !demoMode)) return;

      const key = event.key.toLowerCase();
      if (chordPending) {
        chordPending = false;
        window.clearTimeout(chordTimer);
        const map: Record<string, NavKey> = {
          d: "Dashboard",
          p: "Portfolio",
          m: "Global markets",
          r: "News intelligence",
          w: "Watchlists",
          a: "Alerts",
          h: "System health",
          s: "Settings",
        };
        if (map[key]) {
          event.preventDefault();
          setActive(map[key]);
        }
        return;
      }
      if (key === "g") {
        chordPending = true;
        chordTimer = window.setTimeout(() => {
          chordPending = false;
        }, 900);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(chordTimer);
    };
  }, [authUser, demoMode, paletteOpen]);

  // Auth check
  useEffect(() => {
    apiFetch<AuthUser>("/auth/me")
      .then(setAuthUser)
      .catch(() => setAuthUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const inspectStock = useCallback((symbol: string, name: string, purchasePrice?: number) => {
    setStockDetailsExpanded(false);
    const owned = portfolio?.holdings.find((h) => h.symbol.toUpperCase() === symbol.toUpperCase());
    const positionContext = owned
      ? {
          purchase_price: purchasePrice ?? owned.avg_buy_price ?? null,
          holding_quantity: owned.quantity ?? null,
          holding_invested: owned.invested_value ?? null,
          holding_current_value: owned.current_value ?? null,
          holding_pnl: owned.pnl ?? null,
          holding_pnl_pct: owned.pnl_pct ?? null,
        }
      : { purchase_price: purchasePrice ?? null };
    if (demoMode) {
      setStockDetailsLoading(false);
      setStockDetails({
        ...buildDemoStockDetails(symbol, name, positionContext.purchase_price ?? undefined),
        ...positionContext,
      });
      return;
    }
    setStockDetailsLoading(true);
    setStockDetails({
      symbol,
      name,
      sector: owned?.sector || "Other",
      status: "Loading…",
      price: owned?.current_price ?? null,
      ...positionContext,
    });
    apiFetch<StockDetails>(`/stocks/dashboard?symbol=${encodeURIComponent(symbol)}`)
      .then((data) =>
        setStockDetails({
          ...data,
          symbol,
          name: data.name || name,
          sector: data.sector || owned?.sector || "Other",
          ...positionContext,
        })
      )
      .catch(() =>
        setStockDetails({
          symbol,
          name,
          sector: owned?.sector || "Other",
          status: "Details unavailable",
          price: owned?.current_price ?? null,
          ...positionContext,
        })
      )
      .finally(() => setStockDetailsLoading(false));
  }, [demoMode, portfolio]);

  // Restore saved active page & handle URL query params
  useEffect(() => {
    if (!authUser) return;
    const params = new URLSearchParams(window.location.search);
    const queryView = params.get("view") as NavKey | null;
    if (queryView && NAV_ITEMS.some((i) => i.label === queryView)) {
      setActive(queryView);
    } else if (params.has("guide")) {
      setActive("News intelligence");
    } else if (!demoMode) {
      const saved = window.localStorage.getItem(`alphasage_active_page_${authUser.id}`) as NavKey | null;
      if (saved && NAV_ITEMS.some((i) => i.label === saved)) {
        setActive(saved);
      } else {
        setActive(preferences.workspace || "Dashboard");
      }
    }
    const querySymbol = params.get("symbol");
    if (querySymbol) {
      inspectStock(querySymbol, querySymbol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser, inspectStock]);

  // Keep browser URL & Back/Forward arrows in sync with auth steps, Demo Mode, and active views
  useEffect(() => {
    if (!authChecked) return;
    const params = new URLSearchParams(window.location.search);

    if (!authUser) {
      params.delete("view");
      params.delete("demo");
      if (emailVerificationSent) {
        params.set("auth", "verify");
      } else if (otpSent) {
        params.set("auth", "reset");
      } else if (authMode === "register") {
        params.set("auth", "register");
      } else {
        params.delete("auth");
      }
    } else {
      params.delete("auth");
      if (demoMode) params.set("demo", "1");
      else params.delete("demo");
      params.set("view", active);
    }

    const query = params.toString();
    const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (isPoppingRef.current) {
      isPoppingRef.current = false;
      historyReadyRef.current = true;
      return;
    }

    if (!historyReadyRef.current) {
      historyReadyRef.current = true;
      if (nextUrl !== currentUrl) {
        window.history.replaceState({ alphasage: true }, "", nextUrl);
      }
      return;
    }

    if (nextUrl !== currentUrl) {
      window.history.pushState({ alphasage: true }, "", nextUrl);
    }
  }, [active, authChecked, authMode, authUser, demoMode, emailVerificationSent, otpSent]);

  useEffect(() => {
    const onPopState = () => {
      isPoppingRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const authParam = params.get("auth");
      const viewParam = params.get("view") as NavKey | null;
      const wantsDemo = params.get("demo") === "1";

      // Returning from Demo Mode back to auth screen
      if (demoMode && !wantsDemo) {
        setDemoMode(false);
        setAuthUser(null);
        setPortfolio(null);
        setStockDetails(null);
        setSelectedMarket(null);
        setPortfolioError(null);
      }

      if (!authUser || (demoMode && !wantsDemo)) {
        setAuthError("");
        setAuthNotice("");
        if (authParam === "register") {
          setAuthMode("register");
          setEmailVerificationSent(false);
          setOtpSent(false);
        } else if (authParam === "verify") {
          setEmailVerificationSent(true);
          setOtpSent(false);
        } else if (authParam === "reset") {
          setOtpSent(true);
          setEmailVerificationSent(false);
        } else {
          setAuthMode("login");
          setEmailVerificationSent(false);
          setOtpSent(false);
        }
        return;
      }

      if (viewParam && NAV_ITEMS.some((i) => i.label === viewParam)) {
        setActive(viewParam);
      } else {
        setActive("Dashboard");
      }
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [authUser, demoMode]);

  const enterDemo = useCallback(() => {
    setDemoMode(true);
    setAuthUser(DEMO_USER);
    setPortfolio(DEMO_PORTFOLIO);
    setPortfolioError(null);
    setPortfolioLoading(false);
    setHistoryPoints(DEMO_HISTORY_BY_PERIOD[historyPeriod] || DEMO_HISTORY_BY_PERIOD["6mo"]);
    setHistoryLoading(false);
    setRiskMetrics(DEMO_RISK_METRICS);
    setRiskLoading(false);
    setTransactions(DEMO_TRANSACTIONS);
    setWatchlists(DEMO_WATCHLISTS);
    setWatchlistItems(DEMO_WATCHLIST_ITEMS);
    setWatchlistQuotes(DEMO_WATCHLIST_QUOTES);
    setMarketInstruments(DEMO_MARKETS);
    setMarketsLoading(false);
    setAlerts(DEMO_ALERTS);
    setAlertsLoading(false);
    setDeliveries(DEMO_DELIVERIES);
    setActive("Dashboard");
    notify("info", "Demo Sandbox active — illustrative sample data, zero backend writes.");
  }, [historyPeriod, notify]);

  useEffect(() => {
    if (authUser && !demoMode) {
      window.localStorage.setItem(`alphasage_active_page_${authUser.id}`, active);
    }
  }, [active, authUser, demoMode]);

  const loadPortfolio = useCallback(async (isRefresh = false) => {
    if (demoMode) return;
    if (isRefresh) setPortfolioRefreshing(true);
    else setPortfolioLoading(true);
    setPortfolioError(null);
    try {
      const data = await apiFetch<any>("/portfolio");
      setPortfolio(normalizePortfolio(data));
    } catch (err) {
      setPortfolio(null);
      setPortfolioError(err instanceof Error ? err.message : "API unavailable");
    } finally {
      setPortfolioLoading(false);
      setPortfolioRefreshing(false);
    }
  }, [demoMode]);

  const loadHistory = useCallback(async (period: string) => {
    if (demoMode) {
      setHistoryPoints(DEMO_HISTORY_BY_PERIOD[period] || DEMO_HISTORY_BY_PERIOD["6mo"]);
      return;
    }
    setHistoryLoading(true);
    try {
      const data = await apiFetch<{ points: PortfolioHistoryPoint[] }>(
        `/portfolio/history?period=${encodeURIComponent(period)}`
      );
      setHistoryPoints(data.points || []);
    } catch {
      setHistoryPoints([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [demoMode]);

  const loadRisk = useCallback(async () => {
    if (demoMode) return;
    setRiskLoading(true);
    try {
      const data = await apiFetch<{ metrics: RiskMetric[] }>("/portfolio/risk");
      setRiskMetrics(data.metrics || []);
    } catch {
      setRiskMetrics([]);
    } finally {
      setRiskLoading(false);
    }
  }, [demoMode]);

  const loadTransactions = useCallback(async () => {
    if (demoMode) return;
    try {
      setTransactions(await apiFetch<Transaction[]>("/portfolio/transactions"));
    } catch {
      setTransactions([]);
    }
  }, [demoMode]);

  const loadWatchlists = useCallback(async () => {
    if (demoMode) return;
    try {
      const lists = await apiFetch<Watchlist[]>("/watchlists");
      setWatchlists(lists);
      if (lists[0]) {
        const items = await apiFetch<WatchlistItem[]>(`/watchlists/${lists[0].id}/items`);
        setWatchlistItems(items);
      } else {
        setWatchlistItems([]);
      }
    } catch {
      setWatchlists([]);
      setWatchlistItems([]);
    }
  }, [demoMode]);

  const loadMarkets = useCallback(async () => {
    if (demoMode) return;
    setMarketsLoading(true);
    try {
      setMarketInstruments(await apiFetch<MarketInstrument[]>("/market-overview"));
    } catch {
      setMarketInstruments([]);
    } finally {
      setMarketsLoading(false);
    }
  }, [demoMode]);

  const loadAlerts = useCallback(async () => {
    if (demoMode) return;
    setAlertsLoading(true);
    try {
      setAlerts(await apiFetch<AlertRule[]>("/alerts"));
    } catch {
      setAlerts([]);
    } finally {
      setAlertsLoading(false);
    }
  }, [demoMode]);

  const loadDeliveries = useCallback(async () => {
    if (demoMode) return;
    setDeliveriesLoading(true);
    try {
      setDeliveries(await apiFetch<AlertDelivery[]>("/alerts/deliveries"));
    } catch {
      setDeliveries([]);
    } finally {
      setDeliveriesLoading(false);
    }
  }, [demoMode]);

  // Load workspace data when authenticated
  useEffect(() => {
    if (!authUser || demoMode) return;
    loadPortfolio();
    loadTransactions();
    loadWatchlists();
    loadMarkets();
    loadRisk();
    loadDeliveries();
    const timer = window.setInterval(loadDeliveries, 30000);
    return () => window.clearInterval(timer);
  }, [authUser, demoMode, loadPortfolio, loadTransactions, loadWatchlists, loadMarkets, loadRisk, loadDeliveries]);

  useEffect(() => {
    if (!authUser) return;
    loadHistory(historyPeriod);
  }, [authUser, historyPeriod, loadHistory]);

  useEffect(() => {
    if (authUser && !demoMode && active === "Alerts") loadAlerts();
  }, [authUser, demoMode, active, loadAlerts]);

  useEffect(() => {
    if (demoMode) return;
    if (!watchlistItems.length) {
      setWatchlistQuotes({});
      return;
    }
    Promise.all(
      watchlistItems.map((item) =>
        apiFetch<StockDetails>(`/stocks/details?symbol=${encodeURIComponent(item.symbol)}`)
          .then((q) => ({ ...q, symbol: item.symbol }))
          .catch(() => ({ symbol: item.symbol, name: item.symbol, sector: "Other", status: "Unavailable" }))
      )
    ).then((quotes) => setWatchlistQuotes(Object.fromEntries(quotes.map((q) => [q.symbol, q]))));
  }, [demoMode, watchlistItems]);

  const openMarketDetails = (instrument: MarketInstrument) => {
    setActive("Global markets");
    if (demoMode) {
      setSelectedMarketLoading(false);
      setSelectedMarket(buildDemoStockDetails(instrument.symbol, instrument.name, instrument.price ?? undefined));
      return;
    }
    setSelectedMarketLoading(true);
    setSelectedMarket({ symbol: instrument.symbol, name: instrument.name, sector: instrument.region, status: "Loading…" });
    apiFetch<StockDetails>(`/stocks/dashboard?symbol=${encodeURIComponent(instrument.symbol)}`)
      .then((data) => setSelectedMarket({ ...data, symbol: instrument.symbol, name: instrument.name, sector: instrument.region }))
      .catch(() => setSelectedMarket({ symbol: instrument.symbol, name: instrument.name, sector: instrument.region, status: "Unavailable" }))
      .finally(() => setSelectedMarketLoading(false));
  };

  // Portfolio handlers (Demo Mode mutates ONLY local React state — zero backend writes)
  const handleAddHolding = async (payload: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number }) => {
    if (demoMode) {
      setPortfolio((prev) => {
        if (!prev) return prev;
        const invested = payload.quantity * payload.avg_buy_price;
        const nextHoldings = [
          ...prev.holdings.filter((h) => h.symbol !== payload.symbol),
          {
            ...payload,
            current_price: payload.avg_buy_price,
            invested_value: invested,
            current_value: invested,
            pnl: 0,
            pnl_pct: 0,
            price: `₹${payload.avg_buy_price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
            return: "0.00%",
            tone: "positive" as const,
            weight: "—",
          },
        ];
        const total = nextHoldings.reduce((s, h) => s + (h.current_value ?? 0), 0);
        return {
          ...prev,
          holdings: nextHoldings.map((h) => ({
            ...h,
            weight: total > 0 ? `${(((h.current_value ?? 0) / total) * 100).toFixed(1)}%` : "—",
          })),
          summary: {
            ...prev.summary,
            total_value: total,
            holdings_count: nextHoldings.length,
          },
        };
      });
      notify("success", `${payload.symbol} added locally in Demo Sandbox.`);
      return;
    }
    try {
      const data = await apiFetch<any>("/portfolio/holdings", {
        method: "POST",
        body: JSON.stringify({ ...payload, buy_date: new Date().toISOString().slice(0, 10) }),
      });
      setPortfolio(normalizePortfolio(data));
      loadTransactions();
      loadRisk();
      loadHistory(historyPeriod);
      notify("success", `${payload.symbol} added to your portfolio.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to add holding.");
    }
  };

  const handleUpdateHolding = async (
    symbol: string,
    payload: { name: string; sector: string; quantity: number; avg_buy_price: number }
  ) => {
    if (demoMode) {
      setPortfolio((prev) => {
        if (!prev) return prev;
        const nextHoldings = prev.holdings.map((h) => {
          if (h.symbol !== symbol) return h;
          const invested = payload.quantity * payload.avg_buy_price;
          const currentPrice = h.current_price ?? payload.avg_buy_price;
          const currentVal = payload.quantity * currentPrice;
          const pnl = currentVal - invested;
          const pnlPct = invested ? (pnl / invested) * 100 : 0;
          return {
            ...h,
            name: payload.name,
            sector: payload.sector,
            quantity: payload.quantity,
            avg_buy_price: payload.avg_buy_price,
            invested_value: invested,
            current_value: currentVal,
            pnl,
            pnl_pct: pnlPct,
            return: `${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}%`,
            tone: pnlPct < 0 ? ("negative" as const) : ("positive" as const),
          };
        });
        const total = nextHoldings.reduce((s, h) => s + (h.current_value ?? 0), 0);
        const totalInvested = nextHoldings.reduce((s, h) => s + (h.invested_value ?? 0), 0);
        const totalPnl = total - totalInvested;
        return {
          ...prev,
          holdings: nextHoldings.map((h) => ({
            ...h,
            weight: total > 0 ? `${(((h.current_value ?? 0) / total) * 100).toFixed(1)}%` : "—",
          })),
          summary: {
            ...prev.summary,
            total_value: total,
            total_invested: totalInvested,
            total_pnl: totalPnl,
            return_pct: totalInvested ? (totalPnl / totalInvested) * 100 : null,
          },
        };
      });
      notify("success", `${symbol} updated locally in Demo Sandbox.`);
      return;
    }
    try {
      const data = await apiFetch<any>(`/portfolio/holdings/${encodeURIComponent(symbol)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setPortfolio(normalizePortfolio(data));
      loadRisk();
      loadHistory(historyPeriod);
      notify("success", `${symbol} updated.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to update holding.");
    }
  };

  // Optimistic removal with automatic rollback on API failure
  const handleRemoveHolding = async (symbol: string) => {
    const snapshot = portfolio;
    setPortfolio((prev) =>
      prev
        ? {
            ...prev,
            holdings: prev.holdings.filter((h) => h.symbol !== symbol),
            summary: { ...prev.summary, holdings_count: Math.max(0, (prev.holdings.length || 1) - 1) },
          }
        : prev
    );
    if (demoMode) {
      notify("info", `Removed ${symbol} locally in Demo Sandbox.`);
      return;
    }
    try {
      const data = await apiFetch<any>(`/portfolio/holdings/${encodeURIComponent(symbol)}`, { method: "DELETE" });
      setPortfolio(normalizePortfolio(data));
      loadRisk();
      loadHistory(historyPeriod);
      notify("info", `Removed ${symbol}.`);
    } catch (err) {
      setPortfolio(snapshot);
      notify("error", err instanceof Error ? err.message : "Failed to remove — restored.");
    }
  };

  const handleImportCsv = async (
    imported: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number; buy_date: string }[]
  ) => {
    if (demoMode) {
      notify("info", "CSV import is disabled in Demo Sandbox (no backend writes).");
      return;
    }
    try {
      const data = await apiFetch<any>("/portfolio/import", {
        method: "POST",
        body: JSON.stringify({ holdings: imported }),
      });
      setPortfolio(normalizePortfolio(data));
      loadTransactions();
      loadRisk();
      loadHistory(historyPeriod);
      notify("success", `Imported ${imported.length} holding(s).`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "CSV import failed.");
    }
  };

  const handleAddTransaction = async (payload: { symbol: string; side: "BUY" | "SELL"; quantity: number; price: number; executed_at: string }) => {
    if (demoMode) {
      setTransactions((prev) => [{ id: `dtx-${Date.now()}`, ...payload }, ...prev]);
      notify("success", `${payload.side} ${payload.symbol} logged locally in Demo Sandbox.`);
      return;
    }
    try {
      await apiFetch("/portfolio/transactions", { method: "POST", body: JSON.stringify(payload) });
      await Promise.all([loadPortfolio(true), loadTransactions(), loadRisk(), loadHistory(historyPeriod)]);
      notify("success", `${payload.side} ${payload.symbol} logged.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Transaction failed.");
    }
  };

  const handleRemoveTransaction = async (id: string) => {
    const snapshot = transactions;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (demoMode) {
      notify("info", "Transaction removed locally in Demo Sandbox.");
      return;
    }
    try {
      await apiFetch(`/portfolio/transactions/${encodeURIComponent(id)}`, { method: "DELETE" });
      notify("info", "Transaction removed.");
    } catch (err) {
      setTransactions(snapshot);
      notify("error", err instanceof Error ? err.message : "Failed to remove — restored.");
    }
  };

  // Watchlist handlers
  const handleCreateWatchlist = async (name: string) => {
    if (demoMode) {
      setWatchlists((prev) => [...prev, { id: `dwl-${Date.now()}`, name }]);
      notify("success", `Watchlist "${name}" created locally in Demo Sandbox.`);
      return;
    }
    try {
      const created = await apiFetch<Watchlist>("/watchlists", { method: "POST", body: JSON.stringify({ name }) });
      setWatchlists((prev) => [...prev, created]);
      notify("success", `Watchlist "${name}" created.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to create watchlist.");
    }
  };

  const handleAddWatchlistSymbol = async (symbol: string) => {
    if (demoMode) {
      if (watchlistItems.some((i) => i.symbol === symbol)) {
        notify("info", `${symbol} is already in your demo watchlist.`);
        return;
      }
      setWatchlistItems((prev) => [...prev, { id: `dwli-${Date.now()}`, symbol, created_at: new Date().toISOString() }]);
      setWatchlistQuotes((prev) => ({
        ...prev,
        [symbol]: prev[symbol] || { symbol, name: symbol, sector: "Other", price: 1450, change_pct: 0.85, status: "Illustrative sample" },
      }));
      notify("success", `${symbol} added locally in Demo Sandbox.`);
      return;
    }
    const wl = watchlists[0];
    if (!wl) {
      notify("info", "Create a watchlist first.");
      return;
    }
    try {
      const item = await apiFetch<{ id: string; symbol: string }>(`/watchlists/${wl.id}/items`, {
        method: "POST",
        body: JSON.stringify({ symbol }),
      });
      setWatchlistItems((prev) => [...prev, { ...item, created_at: new Date().toISOString() }]);
      notify("success", `${symbol} added to watchlist.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Symbol already in watchlist.");
    }
  };

  const handleRemoveWatchlistSymbol = async (symbol: string) => {
    const snapshot = watchlistItems;
    setWatchlistItems((prev) => prev.filter((i) => i.symbol !== symbol));
    if (demoMode) {
      notify("info", `Removed ${symbol} locally in Demo Sandbox.`);
      return;
    }
    const wl = watchlists[0];
    if (!wl) return;
    try {
      await apiFetch(`/watchlists/${wl.id}/items/${encodeURIComponent(symbol)}`, { method: "DELETE" });
      notify("info", `Removed ${symbol} from watchlist.`);
    } catch (err) {
      setWatchlistItems(snapshot);
      notify("error", err instanceof Error ? err.message : "Failed to remove — restored.");
    }
  };

  const handleRefreshWatchlists = async () => {
    if (demoMode) {
      notify("info", "Demo quotes are illustrative sample values.");
      return;
    }
    setWatchlistRefreshing(true);
    try {
      const refreshed = await Promise.all(
        watchlistItems.map((item) =>
          apiFetch<StockDetails>(`/stocks/refresh?symbol=${encodeURIComponent(item.symbol)}`, { method: "POST" })
            .then((q) => ({ ...q, symbol: item.symbol }))
            .catch(() => ({ symbol: item.symbol, name: item.symbol, sector: "Other", status: "Unavailable" }))
        )
      );
      setWatchlistQuotes(Object.fromEntries(refreshed.map((q) => [q.symbol, q])));
      notify("success", "Watchlist quotes refreshed.");
    } finally {
      setWatchlistRefreshing(false);
    }
  };

  // Alert handlers
  const handleCreateAlert = async (payload: { symbol: string; rule: AlertRule["rule"]; threshold: number; cooldown_minutes: number }) => {
    if (demoMode) {
      setAlerts((prev) => [{ id: `da-${Date.now()}`, ...payload, active: true, last_triggered_at: null }, ...prev]);
      notify("success", `Alert created locally for ${payload.symbol} (Demo Sandbox).`);
      return;
    }
    try {
      const created = await apiFetch<AlertRule>("/alerts", { method: "POST", body: JSON.stringify(payload) });
      setAlerts((prev) => [created, ...prev]);
      notify("success", `Alert created for ${payload.symbol}.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to create alert.");
    }
  };

  const handleEvaluateAlerts = async () => {
    if (demoMode) {
      notify("info", `${alerts.length} demo rule(s) evaluated locally (no emails sent).`);
      return;
    }
    try {
      const data = await apiFetch<{ results?: { status: string; message?: string }[] }>("/alerts/evaluate", { method: "POST" });
      const triggered = (data.results || []).filter((r) => r.status === "sent" || r.status === "evaluated");
      if (browserNotifications && triggered.length && "Notification" in window && Notification.permission === "granted") {
        new Notification("AlphaSage alert", { body: triggered[0].message || "Alert triggered." });
      }
      loadDeliveries();
      notify("info", `${data.results?.length || 0} alert condition(s) evaluated.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Alert evaluation failed.");
    }
  };

  const handleRemoveAlert = async (id: string) => {
    const snapshot = alerts;
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    if (demoMode) {
      notify("info", "Alert deleted locally in Demo Sandbox.");
      return;
    }
    try {
      await apiFetch(`/alerts/${encodeURIComponent(id)}`, { method: "DELETE" });
      notify("info", "Alert deleted.");
    } catch (err) {
      setAlerts(snapshot);
      notify("error", err instanceof Error ? err.message : "Failed to delete — restored.");
    }
  };

  const handleEnableNotifications = () => {
    if (!("Notification" in window)) {
      notify("error", "Browser notifications are not supported here.");
      return;
    }
    Notification.requestPermission().then((permission) => {
      setBrowserNotifications(permission === "granted");
      notify(permission === "granted" ? "success" : "info", permission === "granted" ? "Browser notifications enabled." : "Notifications were not enabled.");
    });
  };

  // Auth handlers
  const submitAuth = async () => {
    setAuthError("");
    setAuthNotice("");
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === "login" ? "/auth/login" : "/auth/register";
      const user = await apiFetch<AuthUser>(endpoint, { method: "POST", body: JSON.stringify(authForm) });
      if (authMode === "register") {
        setEmailVerificationSent(true);
        setAuthNotice("We sent a 6-digit verification code to your email.");
      } else {
        setAuthUser(user);
        setAuthForm({ email: "", password: "", display_name: "" });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const verifyEmail = async () => {
    setAuthError("");
    setAuthSubmitting(true);
    try {
      const user = await apiFetch<AuthUser>("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email: authForm.email, otp: verificationOtp }),
      });
      setAuthUser(user);
      setEmailVerificationSent(false);
      setVerificationOtp("");
      setAuthForm({ email: "", password: "", display_name: "" });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const requestReset = async (email: string) => {
    if (!email.trim()) {
      setAuthError("Enter your email address first.");
      return;
    }
    setAuthError("");
    setAuthNotice("");
    setAuthSubmitting(true);
    try {
      const body = await apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setAuthNotice(body.message);
      setOtpSent(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Unable to send reset email.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const submitOtpReset = async () => {
    setAuthError("");
    setAuthSubmitting(true);
    try {
      const body = await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email: authForm.email, otp: resetOtp, password: resetPassword }),
      });
      setAuthNotice(body.message);
      setOtpSent(false);
      setResetOtp("");
      setResetPassword("");
      setAuthMode("login");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setAuthSubmitting(false);
    }
  };

  const signOut = async () => {
    if (!demoMode) {
      await apiFetch("/auth/logout", { method: "POST" }).catch(() => undefined);
    }
    setDemoMode(false);
    setAuthUser(null);
    setPortfolio(null);
    setStockDetails(null);
    setSelectedMarket(null);
    setPortfolioError(null);
  };

  const showSplash = !splashDismissed && (!authChecked || !splashMinDone);

  if (!authChecked) {
    return (
      <MotionConfig reducedMotion="user">
        <AlphaSageSplash visible={true} onDone={() => setSplashDismissed(true)} />
      </MotionConfig>
    );
  }

  if (!authUser) {
    return (
      <MotionConfig reducedMotion="user">
        <AlphaSageSplash visible={showSplash} onDone={() => setSplashDismissed(true)} />
        <AuthShowcase
          mode={authMode}
          form={authForm}
          error={authError}
          notice={authNotice}
          otpSent={otpSent}
          emailVerificationSent={emailVerificationSent}
          otp={resetOtp}
          verificationOtp={verificationOtp}
          resetPassword={resetPassword}
          submitting={authSubmitting}
          onOtpChange={setResetOtp}
          onVerificationOtpChange={setVerificationOtp}
          onResetPasswordChange={setResetPassword}
          onModeChange={(m) => {
            setAuthMode(m);
            setAuthError("");
            setAuthNotice("");
            setOtpSent(false);
            setEmailVerificationSent(false);
          }}
          onChange={setAuthForm}
          onSubmit={submitAuth}
          onForgot={requestReset}
          onOtpSubmit={submitOtpReset}
          onVerifyEmail={verifyEmail}
          onBack={() => {
            setAuthError("");
            setAuthNotice("");
            setOtpSent(false);
            setEmailVerificationSent(false);
            setAuthMode("login");
          }}
          onGoogle={() => {
            window.location.assign(`${getApiBase()}/auth/google/start`);
          }}
          onEnterDemo={enterDemo}
        />
      </MotionConfig>
    );
  }

  const effectiveName = displayName || authUser.display_name || authUser.email;
  const avatarLetter = (effectiveName.trim()[0] || "A").toUpperCase();

  const renderNavList = (layoutIdPrefix: string) =>
    (["Platform", "Markets", "Account"] as const).map((group) => (
      <div key={group}>
        <div className="sidebar-label">{group}</div>
        {NAV_ITEMS.filter((item) => item.group === group).map(({ label, icon: Icon, badge }) => {
          const isActive = active === label;
          return (
            <button
              key={label}
              data-tour={
                label === "Portfolio"
                  ? "nav-portfolio"
                  : label === "News intelligence"
                    ? "nav-research"
                    : undefined
              }
              className={`nav-item${isActive ? " active" : ""}`}
              onClick={() => {
                setActive(label);
                setMobileMenuOpen(false);
              }}
            >
              {isActive && (
                <motion.span
                  layoutId={`${layoutIdPrefix}-active-pill`}
                  className="nav-active-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon size={17} />
              <span>{label}</span>
              {badge && <span className="nav-badge">{badge}</span>}
            </button>
          );
        })}
      </div>
    ));

  return (
    <MotionConfig reducedMotion="user">
      <AlphaSageSplash visible={showSplash} onDone={() => setSplashDismissed(true)} />
      <AuroraBackdrop />
      <ToastStack toasts={toasts} />

      <main className="app-shell">
        <aside className="sidebar" data-tour="sidebar">
          <div className="brand">
            <div className="brand-mark">
              <AlphaSageLogo size={38} />
            </div>
            <div>
              <strong>AlphaSage</strong>
              <span>INVESTMENT INTELLIGENCE</span>
            </div>
          </div>

          {renderNavList("desktop")}

          <div className="sidebar-spacer" />

          <div className="early-access" style={{ display: waitlistDismissed ? "none" : undefined }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="eyebrow">
                <Sparkles size={12} /> Early Access
              </div>
              <button
                type="button"
                aria-label="Dismiss early access card"
                onClick={() => {
                  setWaitlistDismissed(true);
                  localStorage.setItem("alphasage.waitlistDismissed", "true");
                }}
                style={{ border: 0, background: "transparent", color: "var(--muted)", padding: 0 }}
              >
                <X size={13} />
              </button>
            </div>
            <strong>Pro Alerts &amp; Deep-Dives</strong>
            <p>Vote on what we ship next — unlimited AI, smart alerts, or risk exports.</p>
            <button className="text-link-inline" onClick={() => setWaitlistOpen(true)}>
              Join waitlist →
            </button>
          </div>

          <button
            type="button"
            className="sidebar-feedback-btn"
            onClick={() => setFeedbackOpen(true)}
          >
            <MessageSquarePlus size={15} /> Send feedback
          </button>

          {!demoMode && authUser.is_admin && (
            <a
              href="/admin"
              className="sidebar-feedback-btn"
              style={{ textDecoration: "none", borderColor: "var(--glass-border-strong)", color: "var(--accent)" }}
            >
              <ShieldCheck size={15} /> Admin Inbox
            </a>
          )}

          <div className="guest-card">
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <span className="status-dot" style={demoMode ? { background: "var(--warning)" } : undefined} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {demoMode ? "Demo Sandbox" : effectiveName}
              </span>
            </div>
            <p>
              {demoMode
                ? "Illustrative sample data only. Changes stay local and never touch the DB."
                : "Session synced securely with FastAPI backend."}
            </p>
            <button className="text-link-inline" onClick={signOut}>
              <LogOut size={13} /> {demoMode ? "Exit demo / Sign in" : "Sign out"}
            </button>
          </div>
        </aside>

        <AnimatePresence>
          {mobileMenuOpen && (
            <>
              <motion.div
                className="drawer-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.aside
                className="mobile-drawer"
                initial={{ x: -310 }}
                animate={{ x: 0 }}
                exit={{ x: -310 }}
                transition={{ type: "spring", stiffness: 360, damping: 34 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div className="brand" style={{ borderBottom: 0, padding: "4px 6px" }}>
                    <div className="brand-mark">
                      <AlphaSageLogo size={34} />
                    </div>
                    <div>
                      <strong>AlphaSage</strong>
                      <span>INTELLIGENCE</span>
                    </div>
                  </div>
                  <button className="icon-button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                    <X size={16} />
                  </button>
                </div>
                {renderNavList("mobile")}
                <div className="sidebar-spacer" />
                <button
                  type="button"
                  className="sidebar-feedback-btn"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setFeedbackOpen(true);
                  }}
                >
                  <MessageSquarePlus size={15} /> Send feedback
                </button>
                {!demoMode && authUser.is_admin && (
                  <a
                    href="/admin"
                    className="sidebar-feedback-btn"
                    style={{ textDecoration: "none", borderColor: "var(--glass-border-strong)", color: "var(--accent)" }}
                  >
                    <ShieldCheck size={15} /> Admin Inbox
                  </a>
                )}
                <div className="guest-card">
                  <strong>{effectiveName}</strong>
                  <p>Secure session active</p>
                  <button className="text-link-inline" onClick={signOut}>
                    <LogOut size={13} /> Sign out
                  </button>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <section className="content">
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button mobile-menu-btn"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu size={18} />
              </button>
              <div className="breadcrumbs">
                <span>Workspace</span>
                <b>/</b>
                <strong>{active}</strong>
              </div>
            </div>

            <div className="top-actions">
              <button
                className="cmd-trigger"
                data-tour="search"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
              >
                <Command size={13} />
                <span className="hide-mobile">Search…</span>
                <kbd className="palette-kbd hide-mobile">Ctrl K</kbd>
              </button>

              <button
                className="tour-trigger"
                data-tour="tour-btn"
                onClick={() => setTourOpen(true)}
                aria-label="Start guided tour"
                title="Replay guided tour"
              >
                <Compass size={14} />
                <span className="hide-mobile">Tour</span>
              </button>

              <button
                className="icon-button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                title={preferences.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              >
                {preferences.theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <div className="notification-wrap">
                <button
                  className={`icon-button${bellOpen ? " active" : ""}`}
                  onClick={() => {
                    const next = !bellOpen;
                    setBellOpen(next);
                    if (next) loadDeliveries();
                  }}
                  aria-label="Open notifications"
                >
                  <Bell size={16} />
                </button>
                <AnimatePresence>
                  {bellOpen && (
                    <motion.div
                      className="notification-popover"
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: EASE_PREMIUM }}
                    >
                      <div className="notification-header">
                        <strong>Notifications</strong>
                        <small className="muted">Alert activity</small>
                      </div>
                      {deliveriesLoading ? (
                        <div className="activity-empty" style={{ margin: 12 }}>Loading…</div>
                      ) : deliveries.length === 0 ? (
                        <div className="activity-empty" style={{ margin: 12 }}>No alert activity yet.</div>
                      ) : (
                        <div className="notification-list">
                          {deliveries.slice(0, 8).map((d) => (
                            <div className="notification-item" key={d.id}>
                              <span className={`notification-status ${d.status}`} />
                              <div>
                                <strong>{d.message}</strong>
                                <small>
                                  {d.status} · {new Date(d.created_at).toLocaleString()}
                                </small>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <button
                        className="notification-link"
                        onClick={() => {
                          setBellOpen(false);
                          setActive("Alerts");
                        }}
                      >
                        Open Alerts
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button
                className="avatar"
                onClick={() => setActive("Settings")}
                title={`Settings (${effectiveName})`}
                aria-label="Open profile settings"
              >
                {avatarLetter}
              </button>
            </div>
          </header>

          {demoMode && (
            <div className="demo-banner" role="status">
              <div style={{ display: "flex", alignItems: "center", gap: 9, flexWrap: "wrap" }}>
                <span className="demo-pill">DEMO SANDBOX</span>
                <span>
                  Illustrative sample data only — zero backend or DB writes. For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.
                </span>
              </div>
              <button className="secondary compact" onClick={signOut}>
                Sign in / Exit demo
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: EASE_PREMIUM }}
            >
              {active === "Dashboard" && (
                <DashboardView
                  displayName={displayName || authUser.display_name || ""}
                  portfolio={portfolio}
                  portfolioLoading={portfolioLoading}
                  historyPoints={historyPoints}
                  historyPeriod={historyPeriod}
                  historyLoading={historyLoading}
                  onHistoryPeriodChange={setHistoryPeriod}
                  watchlistItems={watchlistItems}
                  marketInstruments={marketInstruments}
                  marketsLoading={marketsLoading}
                  currency={preferences.currency}
                  onNavigate={setActive}
                  onSelectMarket={openMarketDetails}
                />
              )}
              {active === "Portfolio" && (
                <PortfolioView
                  portfolio={portfolio}
                  loading={portfolioLoading}
                  refreshing={portfolioRefreshing}
                  riskMetrics={riskMetrics}
                  riskLoading={riskLoading}
                  transactions={transactions}
                  watchlists={watchlists}
                  watchlistItems={watchlistItems}
                  watchlistQuotes={watchlistQuotes}
                  historyPoints={historyPoints}
                  historyPeriod={historyPeriod}
                  historyLoading={historyLoading}
                  currency={preferences.currency}
                  error={portfolioError}
                  demoMode={demoMode}
                  onHistoryPeriodChange={setHistoryPeriod}
                  onRefresh={() => {
                    loadPortfolio(true);
                    loadRisk();
                    loadHistory(historyPeriod);
                  }}
                  onAddHolding={handleAddHolding}
                  onUpdateHolding={handleUpdateHolding}
                  onRemoveHolding={handleRemoveHolding}
                  onImportCsv={handleImportCsv}
                  onAddTransaction={handleAddTransaction}
                  onRemoveTransaction={handleRemoveTransaction}
                  onCreateWatchlist={handleCreateWatchlist}
                  onAddWatchlistSymbol={handleAddWatchlistSymbol}
                  onRemoveWatchlistSymbol={handleRemoveWatchlistSymbol}
                  onInspectStock={inspectStock}
                  onNavigate={setActive}
                  onNotify={notify}
                />
              )}
              {active === "Watchlists" && (
                <WatchlistsView
                  watchlists={watchlists}
                  items={watchlistItems}
                  quotes={watchlistQuotes}
                  refreshing={watchlistRefreshing}
                  onCreate={handleCreateWatchlist}
                  onAdd={handleAddWatchlistSymbol}
                  onRemove={handleRemoveWatchlistSymbol}
                  onViewStock={(symbol, name) => {
                    const avg = portfolio?.holdings.find((h) => h.symbol === symbol)?.avg_buy_price;
                    inspectStock(symbol, name, avg);
                  }}
                  onRefresh={handleRefreshWatchlists}
                />
              )}
              {active === "Global markets" && (
                <MarketsView
                  instruments={marketInstruments}
                  loading={marketsLoading}
                  selected={selectedMarket}
                  selectedLoading={selectedMarketLoading}
                  onSelect={openMarketDetails}
                  onBack={() => setSelectedMarket(null)}
                  onRefresh={loadMarkets}
                />
              )}
              {active === "Alerts" && (
                <AlertsView
                  alerts={alerts}
                  loading={alertsLoading}
                  browserNotifications={browserNotifications}
                  onEnableNotifications={handleEnableNotifications}
                  onCreate={handleCreateAlert}
                  onEvaluate={handleEvaluateAlerts}
                  onRemove={handleRemoveAlert}
                />
              )}
              {active === "News intelligence" && <ResearchView notify={notify} demoMode={demoMode} />}
              {active === "Scanner" && (
                <ScannerView onInspectStock={(symbol, name) => inspectStock(symbol, name)} />
              )}
              {active === "Blog" && <BlogView />}
              {active === "Data coverage" && <DataCoverageView />}
              {active === "System health" && <SystemHealthView demoMode={demoMode} />}
              {active === "Pricing" && (
                <PricingView onNotify={notify} onOpenWaitlist={() => setWaitlistOpen(true)} />
              )}
              {active === "Settings" && (
                <SettingsView
                  preferences={preferences}
                  userEmail={authUser.email}
                  demoMode={demoMode}
                  onSavePreferences={savePreferences}
                  onAccountDeleted={() => {
                    window.localStorage.removeItem(`alphasage_active_page_${authUser.id}`);
                    setDemoMode(false);
                    setAuthUser(null);
                    setPortfolio(null);
                    setHistoryPoints([]);
                    setRiskMetrics([]);
                    setTransactions([]);
                    setWatchlists([]);
                    setWatchlistItems([]);
                    setWatchlistQuotes({});
                    setAlerts([]);
                    setDeliveries([]);
                    setStockDetails(null);
                    setSelectedMarket(null);
                    setPortfolioError(null);
                    setAuthMode("login");
                    setAuthNotice("Your account has been permanently deleted.");
                  }}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <footer className="app-footer">
            <span>
              For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.
            </span>
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              <button className="text-link-inline" onClick={() => setFeedbackOpen(true)}>
                Send feedback
              </button>
              <button className="text-link-inline" onClick={() => setWaitlistOpen(true)}>
                Early access waitlist
              </button>
            </div>
          </footer>
        </section>

        <StockPreviewDrawer
          details={stockDetails}
          loading={stockDetailsLoading}
          expanded={stockDetailsExpanded}
          onExpand={() => setStockDetailsExpanded((v) => !v)}
          onClose={() => {
            setStockDetails(null);
            setStockDetailsExpanded(false);
          }}
        />

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onNavigate={setActive}
          onToggleTheme={toggleTheme}
          theme={preferences.theme}
          onInspectStock={(symbol, name) => inspectStock(symbol, name)}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onOpenWaitlist={() => setWaitlistOpen(true)}
        />

        <GuidedTour
          open={tourOpen}
          onClose={() => {
            setTourOpen(false);
            if (authUser && !demoMode) {
              localStorage.setItem(`alphasage.tour.done.${authUser.id}`, "true");
            }
          }}
          onComplete={() => {
            setTourOpen(false);
            if (authUser && !demoMode) {
              localStorage.setItem(`alphasage.tour.done.${authUser.id}`, "true");
            }
            notify("success", "Tour complete! Click Tour anytime in the top bar for a refresher.");
          }}
          onNavigate={setActive}
        />

        <FeedbackModal
          open={feedbackOpen}
          activePage={active}
          externalUrl={externalFeedbackUrl}
          demoMode={demoMode}
          onClose={() => setFeedbackOpen(false)}
          onNotify={notify}
        />

        <WaitlistModal
          open={waitlistOpen}
          demoMode={demoMode}
          onClose={() => setWaitlistOpen(false)}
          onNotify={notify}
        />
      </main>
    </MotionConfig>
  );
}
