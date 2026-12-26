"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";
import { getApiBase } from "../../lib/api";
import { AlphaSageLogo } from "../../components/ui/AlphaSageLogo";
import {
  AuroraBackdrop,
  EASE_PREMIUM,
  FadeIn,
  SpotlightCard,
  StaggerGrid,
  StaggerItem,
  ToastStack,
} from "../../components/ui/MotionPrimitives";
import type { ToastMessage } from "../../lib/types";

type FeedbackRow = {
  id: string;
  category: "bug" | "ux" | "feature" | "other";
  message: string;
  page?: string | null;
  status: "new" | "reviewed" | "done";
  created_at: string;
};

type WaitlistRow = {
  id: string;
  email: string;
  feature_interest: string;
  note?: string | null;
  created_at: string;
};

type UserRow = {
  id: string;
  display_name?: string | null;
  email: string;
  email_verified: boolean;
  created_at: string;
  last_active_at?: string | null;
  holdings_count: number;
  watchlists_count: number;
  alerts_count: number;
};

type PlatformStats = {
  total_users: number;
  verified_users: number;
  new_users_7d: number;
  active_users_24h: number;
  active_users_7d: number;
  holdings_count: number;
  watchlists_count: number;
  alerts_count: number;
  research_docs_count: number;
};

type AdminSummary = {
  counts: {
    demo_opens: number;
    signups: number;
    ai_runs: number;
    feedback_submissions: number;
    waitlist_signups: number;
  };
  platform_stats?: PlatformStats;
  users?: UserRow[];
  waitlist_feature_breakdown: Record<string, number>;
  recent_feedback: FeedbackRow[];
  waitlist_entries: WaitlistRow[];
};

const FEATURE_LABELS: Record<string, string> = {
  unlimited_ai: "Unlimited AI Deep-Dives",
  smart_alerts: "Smart Alerts",
  risk_exports: "Portfolio Risk Exports",
  other: "Other",
};

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminInboxPage() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [tab, setTab] = useState<"users" | "feedback" | "waitlist">("users");
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<"loading" | "ok" | "unauthorized" | "forbidden" | "disabled">("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((tone: ToastMessage["tone"], text: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3400);
  }, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("alphasage.display");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.theme === "light" || parsed?.theme === "dark") {
          setTheme(parsed.theme);
          document.documentElement.dataset.theme = parsed.theme;
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
  };

  const fetchSummary = useCallback(async (overrideToken?: string) => {
    setLoading(true);
    setErrorMessage("");
    const useToken = overrideToken ?? token;
    try {
      const headers: Record<string, string> = {};
      if (useToken.trim()) headers["X-Admin-Token"] = useToken.trim();
      const res = await fetch(`${getApiBase()}/admin/validation-summary`, {
        credentials: "include",
        headers,
        cache: "no-store",
      });
      if (res.status === 503) {
        setAuthState("disabled");
        setSummary(null);
        return;
      }
      if (res.status === 401) {
        setAuthState("unauthorized");
        setSummary(null);
        return;
      }
      if (res.status === 403) {
        setAuthState("forbidden");
        setSummary(null);
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Error ${res.status}`);
      }
      const data = (await res.json()) as AdminSummary;
      setSummary(data);
      setAuthState("ok");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not reach backend API.");
      setAuthState("unauthorized");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleTokenUnlock = (event: FormEvent) => {
    event.preventDefault();
    if (!tokenInput.trim()) return;
    setToken(tokenInput.trim());
    fetchSummary(tokenInput.trim());
  };

  const updateFeedbackStatus = async (id: string, nextStatus: FeedbackRow["status"]) => {
    if (!summary) return;
    const prevRows = summary.recent_feedback;
    setSummary({
      ...summary,
      recent_feedback: summary.recent_feedback.map((r) => (r.id === id ? { ...r, status: nextStatus } : r)),
    });
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token.trim()) headers["X-Admin-Token"] = token.trim();
      const res = await fetch(`${getApiBase()}/admin/feedback/${encodeURIComponent(id)}`, {
        method: "PATCH",
        credentials: "include",
        headers,
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      notify("success", `Marked as ${nextStatus}.`);
    } catch {
      setSummary((curr) => (curr ? { ...curr, recent_feedback: prevRows } : curr));
      notify("error", "Could not save status — restored.");
    }
  };

  const filteredFeedback = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (summary?.recent_feedback || []).filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (q && !`${item.message} ${item.page || ""} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categoryFilter, search, statusFilter, summary]);

  const filteredWaitlist = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (summary?.waitlist_entries || []).filter((item) => {
      if (!q) return true;
      return `${item.email} ${item.feature_interest} ${item.note || ""}`.toLowerCase().includes(q);
    });
  }, [search, summary]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (summary?.users || []).filter((item) => {
      if (!q) return true;
      return `${item.display_name || ""} ${item.email}`.toLowerCase().includes(q);
    });
  }, [search, summary]);

  const handleExport = () => {
    if (tab === "users") {
      downloadCsv(
        "alphasage-users.csv",
        ["display_name", "email", "verified", "holdings", "watchlists", "alerts", "joined_at", "last_active_at"],
        filteredUsers.map((u) => [
          u.display_name || "",
          u.email,
          u.email_verified ? "yes" : "no",
          u.holdings_count,
          u.watchlists_count,
          u.alerts_count,
          u.created_at,
          u.last_active_at || "",
        ])
      );
    } else if (tab === "feedback") {
      downloadCsv(
        "alphasage-anonymous-feedback.csv",
        ["id", "category", "status", "page", "message", "created_at"],
        filteredFeedback.map((f) => [f.id, f.category, f.status, f.page || "", f.message, f.created_at])
      );
    } else {
      downloadCsv(
        "alphasage-waitlist.csv",
        ["email", "feature_interest", "note", "created_at"],
        filteredWaitlist.map((w) => [w.email, w.feature_interest, w.note || "", w.created_at])
      );
    }
    notify("success", "CSV exported.");
  };

  const platformKpis = summary?.platform_stats
    ? [
        {
          label: "Total users",
          value: summary.platform_stats.total_users,
          hint: `${summary.platform_stats.verified_users} verified accounts`,
        },
        {
          label: "Active (24h)",
          value: summary.platform_stats.active_users_24h,
          hint: `${summary.platform_stats.active_users_7d} active in last 7d`,
        },
        {
          label: "New (7d)",
          value: summary.platform_stats.new_users_7d,
          hint: "Joined in past week",
        },
        {
          label: "Holdings tracked",
          value: summary.platform_stats.holdings_count,
          hint: `${summary.platform_stats.watchlists_count} watchlists`,
        },
        {
          label: "Alerts & docs",
          value: summary.platform_stats.alerts_count + summary.platform_stats.research_docs_count,
          hint: `${summary.platform_stats.alerts_count} alerts • ${summary.platform_stats.research_docs_count} docs`,
        },
      ]
    : [];

  const kpis = summary
    ? [
        { label: "demo_opens", value: summary.counts.demo_opens, hint: "Opt-in demo counter" },
        { label: "signups", value: summary.counts.signups, hint: "Cumulative signups" },
        { label: "ai_runs", value: summary.counts.ai_runs, hint: "Supervisor analyses" },
        { label: "feedback_submissions", value: summary.counts.feedback_submissions, hint: "100% anonymous notes" },
        { label: "waitlist_signups", value: summary.counts.waitlist_signups, hint: "Unique emails" },
      ]
    : [];

  return (
    <MotionConfig reducedMotion="user">
      <AuroraBackdrop />
      <ToastStack toasts={toasts} />

      <main className="admin-shell">
        <header className="admin-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Link href="/" className="secondary compact" style={{ textDecoration: "none" }}>
              <ArrowLeft size={14} /> App
            </Link>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <AlphaSageLogo size={30} />
              <div>
                <strong style={{ display: "block", fontSize: 15 }}>AlphaSage Admin Inbox</strong>
                <span className="muted mono" style={{ fontSize: 10 }}>PRIVATE • ANONYMOUS FEEDBACK</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {authState === "ok" && (
              <>
                <button className="secondary compact" onClick={() => fetchSummary()} disabled={loading}>
                  <RefreshCw size={14} /> Refresh
                </button>
                <button className="primary compact" onClick={handleExport}>
                  <Download size={14} /> Export CSV
                </button>
              </>
            )}
          </div>
        </header>

        {authState !== "ok" ? (
          <FadeIn className="admin-gate-wrap">
            <section className="auth-gate-card" style={{ maxWidth: 460 }}>
              <div className="kicker" style={{ marginBottom: 6 }}>
                <Lock size={12} /> Protected Area
              </div>
              <h2>
                {authState === "loading"
                  ? "Checking admin access…"
                  : authState === "disabled"
                    ? "Admin Inbox disabled"
                    : authState === "forbidden"
                      ? "Access denied (403)"
                      : "Admin authentication required"}
              </h2>
              <p className="auth-gate-copy">
                {authState === "disabled"
                  ? "Set ADMIN_EMAIL (or ADMIN_METRICS_TOKEN) in your backend .env file and restart FastAPI."
                  : authState === "forbidden"
                    ? "Your signed-in account is not in the ADMIN_EMAIL allowlist. Sign in with an admin account or enter your admin token."
                    : "Sign in with an email listed in ADMIN_EMAIL, or paste your ADMIN_METRICS_TOKEN below to unlock."}
              </p>

              {authState !== "loading" && authState !== "disabled" && (
                <form onSubmit={handleTokenUnlock} style={{ display: "grid", gap: 12 }}>
                  <label style={{ display: "grid", gap: 6 }}>
                    Admin token
                    <input
                      type="password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="Paste ADMIN_METRICS_TOKEN"
                    />
                  </label>
                  {errorMessage && <p className="auth-error">{errorMessage}</p>}
                  <button className="primary" type="submit" disabled={loading}>
                    <ShieldCheck size={15} /> Unlock Admin Inbox
                  </button>
                </form>
              )}
            </section>
          </FadeIn>
        ) : (
          <div className="admin-content">
            <div className="anon-badge" style={{ width: "max-content", maxWidth: "100%" }}>
              <Lock size={13} />
              <span>
                Privacy-by-design: Feedback entries store zero user IDs, emails, names, IPs, or session identifiers. Waitlist emails live in a strictly separate table.
              </span>
            </div>

            {platformKpis.length > 0 && (
              <>
                <div className="kicker" style={{ marginBottom: -8 }}>Live Platform Usage</div>
                <StaggerGrid className="admin-kpi-grid">
                  {platformKpis.map((kpi) => (
                    <StaggerItem key={kpi.label}>
                      <SpotlightCard className="metric-card">
                        <span className="mono" style={{ fontSize: 10.5 }}>{kpi.label}</span>
                        <strong>{kpi.value}</strong>
                        <small>{kpi.hint}</small>
                      </SpotlightCard>
                    </StaggerItem>
                  ))}
                </StaggerGrid>
              </>
            )}

            <div className="kicker" style={{ marginBottom: -8 }}>Validation Counters</div>
            <StaggerGrid className="admin-kpi-grid">
              {kpis.map((kpi) => (
                <StaggerItem key={kpi.label}>
                  <SpotlightCard className="metric-card">
                    <span className="mono" style={{ fontSize: 10.5 }}>{kpi.label}</span>
                    <strong>{kpi.value}</strong>
                    <small>{kpi.hint}</small>
                  </SpotlightCard>
                </StaggerItem>
              ))}
            </StaggerGrid>

            <div className="admin-toolbar">
              <div className="research-tabs" style={{ marginTop: 0 }}>
                <button
                  className={tab === "users" ? "active" : ""}
                  onClick={() => setTab("users")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
                >
                  <Users size={14} /> Users ({summary?.platform_stats?.total_users ?? summary?.users?.length ?? 0})
                </button>
                <button
                  className={tab === "feedback" ? "active" : ""}
                  onClick={() => setTab("feedback")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
                >
                  <MessageSquare size={14} /> Anonymous Feedback ({summary?.recent_feedback.length || 0})
                </button>
                <button
                  className={tab === "waitlist" ? "active" : ""}
                  onClick={() => setTab("waitlist")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
                >
                  <Mail size={14} /> Waitlist ({summary?.waitlist_entries.length || 0})
                </button>
              </div>

              <div className="admin-filters">
                <div className="stock-search-control" style={{ minWidth: 200 }}>
                  <Search size={14} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={
                      tab === "users"
                        ? "Search name or email…"
                        : tab === "feedback"
                          ? "Search feedback…"
                          : "Search email or note…"
                    }
                  />
                </div>
                {tab === "feedback" && (
                  <>
                    <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                      <option value="all">All categories</option>
                      <option value="bug">Bug</option>
                      <option value="ux">UX</option>
                      <option value="feature">Feature</option>
                      <option value="other">Other</option>
                    </select>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                      <option value="all">All statuses</option>
                      <option value="new">New</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="done">Done</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {tab === "users" ? (
                <motion.section
                  key="users-tab"
                  className="admin-table-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                >
                  {filteredUsers.length === 0 ? (
                    <div className="activity-empty" style={{ margin: 18 }}>
                      No registered users match the current search.
                    </div>
                  ) : (
                    <div className="admin-table-scroll">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Status</th>
                            <th>Usage</th>
                            <th>Joined</th>
                            <th>Last Active</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((u) => (
                            <tr key={u.id}>
                              <td style={{ fontWeight: 600 }}>{u.display_name || "—"}</td>
                              <td className="mono">{u.email}</td>
                              <td>
                                <span className={`sentiment-pill ${u.email_verified ? "positive" : "neutral"}`}>
                                  {u.email_verified ? "Verified" : "Pending"}
                                </span>
                              </td>
                              <td className="mono muted" style={{ whiteSpace: "nowrap" }}>
                                {u.holdings_count}H • {u.watchlists_count}W • {u.alerts_count}A
                              </td>
                              <td className="mono muted" style={{ whiteSpace: "nowrap" }}>
                                {new Date(u.created_at).toLocaleString()}
                              </td>
                              <td className="mono muted" style={{ whiteSpace: "nowrap" }}>
                                {u.last_active_at ? new Date(u.last_active_at).toLocaleString() : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.section>
              ) : tab === "feedback" ? (
                <motion.section
                  key="feedback-tab"
                  className="admin-table-card"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                >
                  {filteredFeedback.length === 0 ? (
                    <div className="activity-empty" style={{ margin: 18 }}>
                      No anonymous feedback matches the current filter.
                    </div>
                  ) : (
                    <div className="admin-table-scroll">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Category</th>
                            <th>Message</th>
                            <th>Page</th>
                            <th>Submitted</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredFeedback.map((row) => (
                            <tr key={row.id}>
                              <td>
                                <span className={`cat-pill ${row.category}`}>{row.category}</span>
                              </td>
                              <td className="admin-msg-cell">{row.message}</td>
                              <td className="mono muted">{row.page || "—"}</td>
                              <td className="mono muted" style={{ whiteSpace: "nowrap" }}>
                                {new Date(row.created_at).toLocaleString()}
                              </td>
                              <td>
                                <select
                                  aria-label="Feedback status"
                                  className={`admin-status-select ${row.status}`}
                                  value={row.status}
                                  onChange={(e) =>
                                    updateFeedbackStatus(row.id, e.target.value as FeedbackRow["status"])
                                  }
                                >
                                  <option value="new">New</option>
                                  <option value="reviewed">Reviewed</option>
                                  <option value="done">Done</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </motion.section>
              ) : (
                <motion.section
                  key="waitlist-tab"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE_PREMIUM }}
                >
                  {Object.keys(summary?.waitlist_feature_breakdown || {}).length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                      {Object.entries(summary!.waitlist_feature_breakdown).map(([feat, count]) => (
                        <span key={feat} className="sentiment-pill neutral" style={{ fontSize: 11.5, padding: "5px 12px" }}>
                          {FEATURE_LABELS[feat] || feat}: <strong>{count}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="admin-table-card">
                    {filteredWaitlist.length === 0 ? (
                      <div className="activity-empty" style={{ margin: 18 }}>
                        No waitlist signups yet.
                      </div>
                    ) : (
                      <div className="admin-table-scroll">
                        <table className="admin-table">
                          <thead>
                            <tr>
                              <th>Email</th>
                              <th>Requested Feature</th>
                              <th>Note</th>
                              <th>Joined</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredWaitlist.map((row) => (
                              <tr key={row.id}>
                                <td className="mono" style={{ fontWeight: 600 }}>{row.email}</td>
                                <td>
                                  <span className="sentiment-pill positive">
                                    {FEATURE_LABELS[row.feature_interest] || row.feature_interest}
                                  </span>
                                </td>
                                <td className="muted">{row.note || "—"}</td>
                                <td className="mono muted" style={{ whiteSpace: "nowrap" }}>
                                  {new Date(row.created_at).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>
    </MotionConfig>
  );
}
