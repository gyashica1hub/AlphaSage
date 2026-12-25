"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Database,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Newspaper,
  Search,
  Settings,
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
  AuroraBackdrop,
  EASE_PREMIUM,
  LoadingScreen,
  ToastStack,
} from "../components/ui/MotionPrimitives";
import { AuthShowcase } from "../components/auth/AuthShowcase";
import { StockPreviewDrawer } from "../components/ui/StockPreviewDrawer";
import { DashboardView } from "../components/views/DashboardView";
import { PortfolioView } from "../components/views/PortfolioView";
import { MarketsView } from "../components/views/MarketsView";
import { ResearchView } from "../components/views/ResearchView";
import { AlertsView, WatchlistsView } from "../components/views/WatchlistsAndAlertsView";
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
    } catch {
      // Ignore malformed localStorage
    }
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

  const toggleTheme = () => {
    const nextTheme = preferences.theme === "dark" ? "light" : "dark";
    const next = { ...preferences, theme: nextTheme } as DisplayPreferences;
    setPreferences(next);
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("alphasage.display", JSON.stringify(next));
  };

  // Auth check
  useEffect(() => {
    apiFetch<AuthUser>("/auth/me")
      .then(setAuthUser)
      .catch(() => setAuthUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  const inspectStock = useCallback((symbol: string, name: string, purchasePrice?: number) => {
    setStockDetailsExpanded(false);
    setStockDetailsLoading(true);
    setStockDetails({ symbol, name, sector: "Other", status: "Loading…", purchase_price: purchasePrice ?? null });
    apiFetch<StockDetails>(`/stocks/dashboard?symbol=${encodeURIComponent(symbol)}`)
      .then((data) =>
        setStockDetails({
          ...data,
          symbol,
          name: data.name || name,
          sector: data.sector || "Other",
          purchase_price: purchasePrice ?? null,
        })
      )
      .catch(() =>
        setStockDetails({ symbol, name, sector: "Other", status: "Details unavailable", purchase_price: purchasePrice ?? null })
      )
      .finally(() => setStockDetailsLoading(false));
  }, []);

  // Restore saved active page & handle URL query params
  useEffect(() => {
    if (!authUser) return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("guide")) {
      setActive("News intelligence");
    } else {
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

  useEffect(() => {
    if (authUser) {
      window.localStorage.setItem(`alphasage_active_page_${authUser.id}`, active);
    }
  }, [active, authUser]);

  const loadPortfolio = useCallback(async (isRefresh = false) => {
    if (isRefresh) setPortfolioRefreshing(true);
    else setPortfolioLoading(true);
    try {
      const data = await apiFetch<any>("/portfolio");
      setPortfolio(normalizePortfolio(data));
    } catch {
      setPortfolio(null);
    } finally {
      setPortfolioLoading(false);
      setPortfolioRefreshing(false);
    }
  }, []);

  const loadHistory = useCallback(async (period: string) => {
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
  }, []);

  const loadRisk = useCallback(async () => {
    setRiskLoading(true);
    try {
      const data = await apiFetch<{ metrics: RiskMetric[] }>("/portfolio/risk");
      setRiskMetrics(data.metrics || []);
    } catch {
      setRiskMetrics([]);
    } finally {
      setRiskLoading(false);
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    try {
      setTransactions(await apiFetch<Transaction[]>("/portfolio/transactions"));
    } catch {
      setTransactions([]);
    }
  }, []);

  const loadWatchlists = useCallback(async () => {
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
  }, []);

  const loadMarkets = useCallback(async () => {
    setMarketsLoading(true);
    try {
      setMarketInstruments(await apiFetch<MarketInstrument[]>("/market-overview"));
    } catch {
      setMarketInstruments([]);
    } finally {
      setMarketsLoading(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);
    try {
      setAlerts(await apiFetch<AlertRule[]>("/alerts"));
    } catch {
      setAlerts([]);
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  const loadDeliveries = useCallback(async () => {
    setDeliveriesLoading(true);
    try {
      setDeliveries(await apiFetch<AlertDelivery[]>("/alerts/deliveries"));
    } catch {
      setDeliveries([]);
    } finally {
      setDeliveriesLoading(false);
    }
  }, []);

  // Load workspace data when authenticated
  useEffect(() => {
    if (!authUser) return;
    loadPortfolio();
    loadTransactions();
    loadWatchlists();
    loadMarkets();
    loadRisk();
    loadDeliveries();
    const timer = window.setInterval(loadDeliveries, 30000);
    return () => window.clearInterval(timer);
  }, [authUser, loadPortfolio, loadTransactions, loadWatchlists, loadMarkets, loadRisk, loadDeliveries]);

  useEffect(() => {
    if (!authUser) return;
    loadHistory(historyPeriod);
  }, [authUser, historyPeriod, loadHistory]);

  useEffect(() => {
    if (authUser && active === "Alerts") loadAlerts();
  }, [authUser, active, loadAlerts]);

  useEffect(() => {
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
  }, [watchlistItems]);

  const openMarketDetails = (instrument: MarketInstrument) => {
    setActive("Global markets");
    setSelectedMarketLoading(true);
    setSelectedMarket({ symbol: instrument.symbol, name: instrument.name, sector: instrument.region, status: "Loading…" });
    apiFetch<StockDetails>(`/stocks/dashboard?symbol=${encodeURIComponent(instrument.symbol)}`)
      .then((data) => setSelectedMarket({ ...data, symbol: instrument.symbol, name: instrument.name, sector: instrument.region }))
      .catch(() => setSelectedMarket({ symbol: instrument.symbol, name: instrument.name, sector: instrument.region, status: "Unavailable" }))
      .finally(() => setSelectedMarketLoading(false));
  };

  // Portfolio handlers
  const handleAddHolding = async (payload: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number }) => {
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

  const handleRemoveHolding = async (symbol: string) => {
    try {
      const data = await apiFetch<any>(`/portfolio/holdings/${encodeURIComponent(symbol)}`, { method: "DELETE" });
      setPortfolio(normalizePortfolio(data));
      loadRisk();
      loadHistory(historyPeriod);
      notify("info", `Removed ${symbol}.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to remove holding.");
    }
  };

  const handleImportCsv = async (
    imported: { symbol: string; name: string; sector: string; quantity: number; avg_buy_price: number; buy_date: string }[]
  ) => {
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
    try {
      await apiFetch("/portfolio/transactions", { method: "POST", body: JSON.stringify(payload) });
      await Promise.all([loadPortfolio(true), loadTransactions(), loadRisk(), loadHistory(historyPeriod)]);
      notify("success", `${payload.side} ${payload.symbol} logged.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Transaction failed.");
    }
  };

  const handleRemoveTransaction = async (id: string) => {
    try {
      await apiFetch(`/portfolio/transactions/${encodeURIComponent(id)}`, { method: "DELETE" });
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      notify("info", "Transaction removed.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to remove transaction.");
    }
  };

  // Watchlist handlers
  const handleCreateWatchlist = async (name: string) => {
    try {
      const created = await apiFetch<Watchlist>("/watchlists", { method: "POST", body: JSON.stringify({ name }) });
      setWatchlists((prev) => [...prev, created]);
      notify("success", `Watchlist "${name}" created.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to create watchlist.");
    }
  };

  const handleAddWatchlistSymbol = async (symbol: string) => {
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
    const wl = watchlists[0];
    if (!wl) return;
    try {
      await apiFetch(`/watchlists/${wl.id}/items/${encodeURIComponent(symbol)}`, { method: "DELETE" });
      setWatchlistItems((prev) => prev.filter((i) => i.symbol !== symbol));
      notify("info", `Removed ${symbol} from watchlist.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to remove symbol.");
    }
  };

  const handleRefreshWatchlists = async () => {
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
    try {
      const created = await apiFetch<AlertRule>("/alerts", { method: "POST", body: JSON.stringify(payload) });
      setAlerts((prev) => [created, ...prev]);
      notify("success", `Alert created for ${payload.symbol}.`);
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to create alert.");
    }
  };

  const handleEvaluateAlerts = async () => {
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
    try {
      await apiFetch(`/alerts/${encodeURIComponent(id)}`, { method: "DELETE" });
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      notify("info", "Alert deleted.");
    } catch (err) {
      notify("error", err instanceof Error ? err.message : "Unable to remove alert.");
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
    await apiFetch("/auth/logout", { method: "POST" }).catch(() => undefined);
    setAuthUser(null);
    setPortfolio(null);
    setStockDetails(null);
  };

  if (!authChecked) {
    return (
      <MotionConfig reducedMotion="user">
        <LoadingScreen />
      </MotionConfig>
    );
  }

  if (!authUser) {
    return (
      <MotionConfig reducedMotion="user">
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
          onGoogle={() => {
            window.location.assign(`${getApiBase()}/auth/google/start`);
          }}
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
      <AuroraBackdrop />
      <ToastStack toasts={toasts} />

      <main className="app-shell">
        <aside className="sidebar">
          <div className="brand">
            <div className="brand-mark">
              <Sparkles size={18} />
            </div>
            <div>
              <strong>AlphaSage</strong>
              <span>INVESTMENT INTELLIGENCE</span>
            </div>
          </div>

          {renderNavList("desktop")}

          <div className="sidebar-spacer" />

          <div className="early-access">
            <div className="eyebrow">
              <Sparkles size={12} /> Research Edge
            </div>
            <strong>Source-linked AI</strong>
            <p>Ask questions strictly over your saved filings and market headlines.</p>
            <button className="text-link-inline" onClick={() => setActive("News intelligence")}>
              Open AI supervisor →
            </button>
          </div>

          <div className="guest-card">
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 600 }}>
              <span className="status-dot" />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {effectiveName}
              </span>
            </div>
            <p>Session synced securely with FastAPI backend.</p>
            <button className="text-link-inline" onClick={signOut}>
              <LogOut size={13} /> Sign out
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
                      <Sparkles size={17} />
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
                  onHistoryPeriodChange={setHistoryPeriod}
                  onRefresh={() => {
                    loadPortfolio(true);
                    loadRisk();
                    loadHistory(historyPeriod);
                  }}
                  onAddHolding={handleAddHolding}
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
              {active === "News intelligence" && <ResearchView notify={notify} />}
              {active === "Scanner" && (
                <ScannerView onInspectStock={(symbol, name) => inspectStock(symbol, name)} />
              )}
              {active === "Blog" && <BlogView />}
              {active === "Data coverage" && <DataCoverageView />}
              {active === "Pricing" && <PricingView onNotify={notify} />}
              {active === "Settings" && (
                <SettingsView
                  preferences={preferences}
                  onSavePreferences={savePreferences}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>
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
      </main>
    </MotionConfig>
  );
}
