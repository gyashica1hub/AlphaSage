"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, KeyRound, Search, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import type { DisplayPreferences, NavKey, StockOption } from "../../lib/types";
import { apiFetch } from "../../lib/api";
import { FadeIn, ModalShell, ScrollReveal, SpotlightCard, StaggerGrid, StaggerItem } from "../ui/MotionPrimitives";

export function ScannerView({
  onInspectStock,
}: {
  onInspectStock: (symbol: string, name: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StockOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const search = () => {
    if (!query.trim()) return;
    setLoading(true);
    setSearched(true);
    apiFetch<{ results: StockOption[] }>(`/stocks/search?q=${encodeURIComponent(query.trim())}`)
      .then((data) => setResults(data.results || []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Discovery Workspace</div>
          <h1>Stock scanner.</h1>
          <p>Search NSE &amp; US companies by ticker or name and open instant candlestick + risk research.</p>
        </div>
        <button className="primary" onClick={search} disabled={loading}>
          <Search size={15} /> {loading ? "Scanning…" : "Run scan"}
        </button>
      </FadeIn>
      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          <strong>Discovery tool.</strong> Search results identify instruments; they are not recommendations.
        </span>
      </div>
      <section className="scanner-card">
        <div className="scanner-search">
          <Search size={17} style={{ color: "var(--muted)" }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            placeholder="Try RELIANCE, Infosys, TCS, AAPL, NVDA…"
          />
          <button className="primary compact" onClick={search}>
            Search
          </button>
        </div>
        <div className="scanner-filters">
          <span>Universe: NSE equity + US equities</span>
          <span>Live chart + baseline forecast preview</span>
          <span>{loading ? "Scanning…" : `${results.length} result(s)`}</span>
        </div>
      </section>
      <section className="scanner-results">
        {!searched ? (
          <div className="activity-empty">Enter a symbol or company name above to scan the available universe.</div>
        ) : loading ? (
          <div className="activity-empty">Searching instruments…</div>
        ) : results.length === 0 ? (
          <div className="activity-empty">No matching instruments found.</div>
        ) : (
          results.map((stock) => (
            <SpotlightCard key={`${stock.symbol}-${stock.name}`}>
              <div className="scanner-row">
                <div>
                  <strong style={{ display: "block", fontSize: 13 }}>{stock.name}</strong>
                  <small className="mono muted">{stock.symbol}</small>
                </div>
                <span className="muted hide-mobile" style={{ fontSize: 12 }}>{stock.sector || "Other"}</span>
                <em className="mono muted hide-mobile" style={{ fontStyle: "normal", fontSize: 11 }}>{stock.exchange || "NSE"}</em>
                <button className="text-action" onClick={() => onInspectStock(stock.symbol, stock.name)}>
                  Open research <ArrowUpRight size={14} />
                </button>
              </div>
            </SpotlightCard>
          ))
        )}
      </section>
    </>
  );
}

const BLOG_POSTS: [string, string, string, string, string[]][] = [
  [
    "Portfolio",
    "How to build a portfolio you can actually understand",
    "Allocation, cost basis, returns, and risk together in one repeatable workflow.",
    "8 min read",
    [
      "Record every position with symbol, quantity, purchase price, and date to maintain an honest cost basis.",
      "Group holdings by sector and review concentration before adding new positions.",
      "Compare results against a relevant benchmark and review on a calm schedule rather than reacting to daily noise.",
    ],
  ],
  [
    "Markets",
    "Why prices can be delayed—and how to read freshness",
    "A practical guide to timestamps, delayed quotes, and provider transparency.",
    "6 min read",
    [
      "Always check the provider label, market status, and timestamp beside displayed numbers.",
      "Historical OHLC charts can contain missing sessions or dividend/split adjustments.",
    ],
  ],
  [
    "Education",
    "Watchlist vs portfolio: what belongs where?",
    "Keep ideas separate from real capital exposure for clearer decisions.",
    "5 min read",
    [
      "Use watchlists for discovery and monitoring catalysts. Move symbols into a portfolio only when tracking a real transaction.",
    ],
  ],
  [
    "Research",
    "A better way to research a company before buying",
    "Move from headline discovery to source-backed notes and risk checks.",
    "9 min read",
    [
      "Start with the business model, inspect primary filings, weigh valuation vs quality, and write down what would invalidate your thesis.",
    ],
  ],
  [
    "Risk",
    "Diversification is more than owning many stocks",
    "Understand sector concentration, volatility, drawdown, and correlation.",
    "7 min read",
    [
      "Owning ten companies driven by the same macro factor can still behave like one concentrated bet.",
    ],
  ],
  [
    "Markets",
    "How currency changes international returns",
    "Separate local company performance from FX movement on global assets.",
    "6 min read",
    [
      "Track the security currency and reporting currency separately so gains aren't distorted by exchange-rate shifts.",
    ],
  ],
];

export function BlogView() {
  const [topic, setTopic] = useState("All topics");
  const [selected, setSelected] = useState<(typeof BLOG_POSTS)[number] | null>(null);
  const topics = ["All topics", "Portfolio", "Markets", "Risk", "Research", "Education"];
  const visible = topic === "All topics" ? BLOG_POSTS : BLOG_POSTS.filter((p) => p[0] === topic);

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">AlphaSage Learning</div>
          <h1>Research, explained.</h1>
          <p>Clear, practical guides for calmer portfolio decisions and disciplined market research.</p>
        </div>
      </FadeIn>

      <div className="blog-topic-row">
        {topics.map((t) => (
          <button key={t} className={topic === t ? "active" : ""} onClick={() => setTopic(t)}>
            {t}
          </button>
        ))}
      </div>

      <FadeIn delay={0.08}>
        <section className="blog-feature">
          <div>
            <div className="kicker">Featured Guide · Research Workflow</div>
            <h2>Turn market noise into a repeatable research process.</h2>
            <p>
              Combine live headlines, cited sources, portfolio context, and transparent baseline indicators before acting.
            </p>
            <button className="hero-action" onClick={() => setSelected(BLOG_POSTS[3])}>
              Read featured guide <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="blog-feature-art">
            <Sparkles size={28} />
            <span>READ<br />WITH<br />CONTEXT</span>
          </div>
        </section>
      </FadeIn>

      <ScrollReveal className="activity-section">
        <div className="section-heading">
          <div>
            <div className="kicker">Latest Insights</div>
            <h2>{topic === "All topics" ? "Ideas worth your time" : `${topic} guides`}</h2>
          </div>
          <span>{visible.length} article(s)</span>
        </div>
        <div className="blog-grid">
          {visible.map((post) => (
            <SpotlightCard key={post[1]} className="blog-card" role="button" tabIndex={0} onClick={() => setSelected(post)}>
              <div className="blog-card-top">
                <span>{post[0]}</span>
                <small>{post[3]}</small>
              </div>
              <h3>{post[1]}</h3>
              <p>{post[2]}</p>
              <span className="text-action" style={{ alignSelf: "end" }}>
                Read article <ArrowUpRight size={14} />
              </span>
            </SpotlightCard>
          ))}
        </div>
      </ScrollReveal>

      <ModalShell open={Boolean(selected)} onClose={() => setSelected(null)} className="news-detail-modal">
        {selected && (
          <>
            <div className="modal-header">
              <div>
                <div className="kicker">{selected[0]} · {selected[3]}</div>
                <h2>{selected[1]}</h2>
              </div>
              <button className="icon-button" onClick={() => setSelected(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
              {selected[4].map((p) => (
                <p key={p} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.8, color: "var(--text-secondary)" }}>
                  {p}
                </p>
              ))}
            </div>
          </>
        )}
      </ModalShell>
    </>
  );
}

export function DataCoverageView() {
  const markets = [
    ["India", "NSE · BSE", "INR", "Delayed quotes · EOD history"],
    ["United States", "NYSE · NASDAQ", "USD", "Delayed quotes · EOD history"],
    ["United Kingdom", "LSE", "GBP", "EOD history"],
    ["Japan", "TSE", "JPY", "EOD history"],
    ["Europe", "XETRA · Euronext", "EUR", "EOD history"],
    ["Asia-Pacific", "HKEX · SGX · ASX", "Local", "Coverage varies by exchange"],
  ];

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">Data Transparency</div>
          <h1>Know your coverage.</h1>
          <p>Understand which markets, provider fallbacks, quote speeds, and analytics fields AlphaSage supports.</p>
        </div>
      </FadeIn>
      <StaggerGrid className="coverage-summary">
        <StaggerItem>
          <SpotlightCard>
            <strong>3-Tier</strong>
            <span>Provider fallback (Indian API → Finnhub → Yahoo Finance)</span>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard>
            <strong>EOD + 1D</strong>
            <span>Historical OHLCV &amp; intraday bars where supported</span>
          </SpotlightCard>
        </StaggerItem>
        <StaggerItem>
          <SpotlightCard>
            <strong>Zero</strong>
            <span>Fabricated quotes—unavailable data is reported honestly</span>
          </SpotlightCard>
        </StaggerItem>
      </StaggerGrid>
      <ScrollReveal>
        <section className="coverage-card">
          <div className="section-heading" style={{ marginTop: 0 }}>
            <div>
              <div className="kicker">Market Coverage</div>
              <h2>Supported market groups</h2>
            </div>
          </div>
          <div className="coverage-grid">
            {markets.map(([name, ex, curr, status]) => (
              <article key={name}>
                <h3 style={{ margin: 0 }}>{name}</h3>
                <p>{ex}</p>
                <span>{curr}</span>
                <small>{status}</small>
              </article>
            ))}
          </div>
        </section>
      </ScrollReveal>
    </>
  );
}

export function PricingView({
  onNotify,
  onOpenWaitlist,
}: {
  onNotify: (tone: "success" | "info", text: string) => void;
  onOpenWaitlist: () => void;
}) {
  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">AlphaSage Plans</div>
          <h1>Research that scales.</h1>
          <p>Start free with full portfolio, watchlist, alert, and cited research tracking.</p>
        </div>
      </FadeIn>
      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          <strong>No payment required today.</strong> Pro features will be announced before any billing begins.
        </span>
      </div>
      <div className="pricing-grid">
        <SpotlightCard className="pricing-card">
          <div className="kicker">Free Research</div>
          <h2>$0</h2>
          <p className="muted" style={{ fontSize: 13 }}>Complete personal research workspace.</p>
          <ul>
            {["Portfolio & transaction tracking", "Watchlists & custom alerts", "Global market charts & indicators", "Source-linked news & notes"].map((f) => (
              <li key={f} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Check size={15} className="positive" /> {f}
              </li>
            ))}
          </ul>
          <button className="secondary" onClick={() => onNotify("info", "You are already on the Free Research plan.")}>
            Current plan
          </button>
        </SpotlightCard>
        <SpotlightCard className="pricing-card featured">
          <div className="kicker">Pro Research</div>
          <h2>Coming soon</h2>
          <p className="muted" style={{ fontSize: 13 }}>For multi-market investors and deeper workflows.</p>
          <ul>
            {["Unlimited AI deep-dives", "Smart price & volatility alerts", "Portfolio risk PDF/CSV exports", "Priority provider coverage"].map((f) => (
              <li key={f} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Sparkles size={15} style={{ color: "var(--accent)" }} /> {f}
              </li>
            ))}
          </ul>
          <button className="primary" onClick={onOpenWaitlist}>
            Join early access waitlist
          </button>
        </SpotlightCard>
      </div>
    </>
  );
}

export function SettingsView({
  preferences,
  userEmail,
  demoMode,
  onSavePreferences,
  onAccountDeleted,
  onNotify,
}: {
  preferences: DisplayPreferences;
  userEmail: string;
  demoMode: boolean;
  onSavePreferences: (prefs: DisplayPreferences, displayName: string, compactMode: boolean, emailUpdates: boolean) => void;
  onAccountDeleted: () => void;
  onNotify: (tone: "success" | "info" | "error", text: string) => void;
}) {
  const [displayName, setDisplayName] = useState("");
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [prefs, setPrefs] = useState<DisplayPreferences>(preferences);

  // Change password (OTP-verified)
  const [pwOtpSent, setPwOtpSent] = useState(false);
  const [pwOtp, setPwOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwNotice, setPwNotice] = useState("");

  // Delete account (OTP-verified)
  const [delOtpSent, setDelOtpSent] = useState(false);
  const [delOtp, setDelOtp] = useState("");
  const [delConfirmText, setDelConfirmText] = useState("");
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [delNotice, setDelNotice] = useState("");

  const requestPasswordOtp = async () => {
    setPwError("");
    setPwNotice("");
    setPwBusy(true);
    try {
      const res = await apiFetch<{ message: string }>("/account/password/request-otp", { method: "POST" });
      setPwOtpSent(true);
      setPwNotice(res.message);
      onNotify("info", "Verification code sent to your email.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Could not send verification code.");
    } finally {
      setPwBusy(false);
    }
  };

  const confirmPasswordChange = async () => {
    setPwError("");
    setPwNotice("");
    if (!/^\d{6}$/.test(pwOtp.trim())) {
      setPwError("Enter the 6-digit code sent to your email.");
      return;
    }
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }
    setPwBusy(true);
    try {
      const res = await apiFetch<{ message: string }>("/account/password/confirm", {
        method: "POST",
        body: JSON.stringify({ otp: pwOtp.trim(), new_password: newPassword }),
      });
      setPwOtpSent(false);
      setPwOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setPwNotice(res.message);
      onNotify("success", "Password updated successfully.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setPwBusy(false);
    }
  };

  const requestDeleteOtp = async () => {
    setDelError("");
    setDelNotice("");
    setDelBusy(true);
    try {
      const res = await apiFetch<{ message: string }>("/account/delete/request-otp", { method: "POST" });
      setDelOtpSent(true);
      setDelNotice(res.message);
      onNotify("info", "Deletion confirmation OTP sent to your email.");
    } catch (err) {
      setDelError(err instanceof Error ? err.message : "Could not send deletion code.");
    } finally {
      setDelBusy(false);
    }
  };

  const confirmAccountDelete = async () => {
    setDelError("");
    setDelNotice("");
    if (!/^\d{6}$/.test(delOtp.trim())) {
      setDelError("Enter the 6-digit code sent to your email.");
      return;
    }
    if (delConfirmText.trim().toUpperCase() !== "DELETE") {
      setDelError("Type DELETE to confirm permanent account deletion.");
      return;
    }
    setDelBusy(true);
    try {
      await apiFetch("/account/delete/confirm", {
        method: "POST",
        body: JSON.stringify({ otp: delOtp.trim(), confirmation: delConfirmText.trim() }),
      });
      onNotify("info", "Your AlphaSage account has been permanently deleted.");
      onAccountDeleted();
    } catch (err) {
      setDelError(err instanceof Error ? err.message : "Could not delete account.");
      setDelBusy(false);
    }
  };

  useEffect(() => {
    setDisplayName(localStorage.getItem("alphasage.displayName") || "");
    setEmailUpdates(localStorage.getItem("alphasage.emailUpdates") !== "false");
    setCompactMode(localStorage.getItem("alphasage.compactMode") === "true");
    setPrefs(preferences);
  }, [preferences]);

  const handleSave = () => {
    onSavePreferences(prefs, displayName.trim(), compactMode, emailUpdates);
    onNotify("success", "Workspace preferences saved.");
  };

  const handleReset = () => {
    const defaults: DisplayPreferences = {
      theme: "dark",
      workspace: "Dashboard",
      currency: "INR (₹)",
      timezone: "Asia/Kolkata",
      sound: false,
    };
    setDisplayName("");
    setEmailUpdates(true);
    setCompactMode(false);
    setPrefs(defaults);
    onSavePreferences(defaults, "", false, true);
    onNotify("info", "Preferences reset to defaults.");
  };

  return (
    <FadeIn>
      <div className="page-header">
        <div>
          <div className="kicker">Workspace Settings</div>
          <h1>Make AlphaSage yours.</h1>
          <p>Customize theme, currency, landing view, and compact data layout.</p>
        </div>
        <button className="primary" onClick={handleSave}>
          Save changes
        </button>
      </div>

      <section className="settings-layout">
        <div className="settings-card">
          <div className="kicker">Profile</div>
          <h2 style={{ margin: "6px 0 12px" }}>Workspace identity</h2>
          <label className="form-field">
            Display name
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
            />
          </label>
          <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            Shown in your greeting and sidebar workspace badge.
          </p>
        </div>

        <div className="settings-card">
          <div className="kicker">Experience</div>
          <h2 style={{ margin: "6px 0 6px" }}>Preferences</h2>
          <label className="settings-toggle">
            <span>
              <strong>Email research updates</strong>
              <small>Receive future alert summaries and research digests.</small>
            </span>
            <input type="checkbox" checked={emailUpdates} onChange={(e) => setEmailUpdates(e.target.checked)} />
          </label>
          <label className="settings-toggle">
            <span>
              <strong>Compact data layout</strong>
              <small>Tighter padding on metric cards and holdings tables.</small>
            </span>
            <input type="checkbox" checked={compactMode} onChange={(e) => setCompactMode(e.target.checked)} />
          </label>
          <label className="settings-toggle">
            <span>
              <strong>Alert sound</strong>
              <small>Play a soft chime when browser alerts trigger.</small>
            </span>
            <input
              type="checkbox"
              checked={prefs.sound}
              onChange={(e) => setPrefs({ ...prefs, sound: e.target.checked })}
            />
          </label>
        </div>
      </section>

      <section className="settings-card">
        <div className="kicker">Display &amp; Data</div>
        <h2 style={{ margin: "6px 0 6px" }}>Workspace defaults</h2>
        <div className="settings-select-grid">
          <label className="form-field">
            Theme
            <select
              value={prefs.theme}
              onChange={(e) => setPrefs({ ...prefs, theme: e.target.value as "dark" | "light" })}
            >
              <option value="dark">Dark (Obsidian)</option>
              <option value="light">Light (Alabaster)</option>
            </select>
          </label>
          <label className="form-field">
            Opening page
            <select
              value={prefs.workspace}
              onChange={(e) => setPrefs({ ...prefs, workspace: e.target.value as NavKey })}
            >
              <option value="Dashboard">Dashboard</option>
              <option value="Portfolio">Portfolio</option>
              <option value="Watchlists">Watchlists</option>
              <option value="Global markets">Global markets</option>
            </select>
          </label>
          <label className="form-field">
            Display currency
            <select
              value={prefs.currency}
              onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}
            >
              <option value="INR (₹)">INR (₹)</option>
              <option value="USD ($)">USD ($)</option>
              <option value="EUR (€)">EUR (€)</option>
            </select>
          </label>
          <label className="form-field">
            Timezone
            <select
              value={prefs.timezone}
              onChange={(e) => setPrefs({ ...prefs, timezone: e.target.value })}
            >
              <option value="Asia/Kolkata">Asia/Kolkata</option>
              <option value="UTC">UTC</option>
              <option value="America/New_York">America/New_York</option>
              <option value="Europe/London">Europe/London</option>
            </select>
          </label>
        </div>
      </section>

      <section className="settings-card settings-danger">
        <div>
          <div className="kicker">Reset</div>
          <h2 style={{ margin: "6px 0 4px" }}>Restore default preferences</h2>
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>
            Resets display settings in this browser only. Your holdings, alerts, and research are untouched.
          </p>
        </div>
        <button className="secondary" onClick={handleReset}>
          Reset preferences
        </button>
      </section>

      <section className="settings-card" style={{ marginTop: 18 }}>
        <div className="kicker" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <KeyRound size={12} /> Account Security
        </div>
        <h2 style={{ margin: "6px 0 6px" }}>Change password (OTP verified)</h2>
        <p className="muted" style={{ margin: "0 0 14px", fontSize: 12.5, lineHeight: 1.5 }}>
          For your security, we send a 6-digit verification code to <strong>{userEmail}</strong> before updating your password.
        </p>

        {demoMode ? (
          <div className="auth-notice" style={{ margin: 0 }}>
            Password change is disabled in Demo Sandbox. Sign in with a real account to use this feature.
          </div>
        ) : !pwOtpSent ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button className="primary" type="button" onClick={requestPasswordOtp} disabled={pwBusy}>
              {pwBusy ? "Sending code…" : "Send OTP to change password"}
            </button>
            {pwError && <span className="auth-error" style={{ margin: 0 }}>{pwError}</span>}
            {pwNotice && <span className="auth-notice" style={{ margin: 0 }}>{pwNotice}</span>}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmPasswordChange();
            }}
            style={{ display: "grid", gap: 12, maxWidth: 460 }}
          >
            <label className="form-field">
              6-digit verification code
              <input
                inputMode="numeric"
                maxLength={6}
                required
                value={pwOtp}
                onChange={(e) => setPwOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
              />
            </label>
            <div className="settings-select-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
              <label className="form-field">
                New password
                <input
                  type="password"
                  minLength={8}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                />
              </label>
              <label className="form-field">
                Confirm new password
                <input
                  type="password"
                  minLength={8}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
              </label>
            </div>
            {pwError && <p className="auth-error" style={{ margin: 0 }}>{pwError}</p>}
            {pwNotice && <p className="auth-notice" style={{ margin: 0 }}>{pwNotice}</p>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button className="primary" type="submit" disabled={pwBusy}>
                {pwBusy ? "Updating…" : "Update password"}
              </button>
              <button className="secondary" type="button" onClick={requestPasswordOtp} disabled={pwBusy}>
                Resend code
              </button>
              <button
                className="secondary"
                type="button"
                onClick={() => {
                  setPwOtpSent(false);
                  setPwOtp("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setPwError("");
                  setPwNotice("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section
        className="settings-card"
        style={{
          marginTop: 18,
          borderColor: "rgba(255, 98, 120, 0.34)",
          background: "linear-gradient(135deg, rgba(255, 98, 120, 0.06), var(--panel))",
        }}
      >
        <div className="kicker negative" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Trash2 size={12} /> Danger Zone
        </div>
        <h2 style={{ margin: "6px 0 6px" }}>Delete account permanently</h2>
        <p className="muted" style={{ margin: "0 0 14px", fontSize: 12.5, lineHeight: 1.55 }}>
          Deleting your account permanently removes your profile, portfolios, holdings, transactions, watchlists, alerts, notes, and saved research.{" "}
          A 6-digit OTP sent to <strong>{userEmail}</strong> is required to confirm.
          <br />
          <span style={{ fontSize: 11.5 }}>
            (Anonymous feedback you may have submitted is never linked to your account and cannot be identified.)
          </span>
        </p>

        {demoMode ? (
          <div className="auth-notice" style={{ margin: 0 }}>
            Account deletion is disabled in Demo Sandbox.
          </div>
        ) : !delOtpSent ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button
              className="secondary"
              type="button"
              onClick={requestDeleteOtp}
              disabled={delBusy}
              style={{
                borderColor: "rgba(255, 98, 120, 0.55)",
                background: "var(--negative-soft)",
                color: "var(--negative)",
                fontWeight: 700,
              }}
            >
              <Trash2 size={14} /> {delBusy ? "Sending OTP…" : "Send OTP to delete account"}
            </button>
            {delError && <span className="auth-error" style={{ margin: 0 }}>{delError}</span>}
            {delNotice && <span className="auth-notice" style={{ margin: 0 }}>{delNotice}</span>}
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmAccountDelete();
            }}
            style={{ display: "grid", gap: 12, maxWidth: 460 }}
          >
            <div className="settings-select-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
              <label className="form-field">
                6-digit deletion code
                <input
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={delOtp}
                  onChange={(e) => setDelOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                />
              </label>
              <label className="form-field">
                Type <strong>DELETE</strong> to confirm
                <input
                  required
                  value={delConfirmText}
                  onChange={(e) => setDelConfirmText(e.target.value)}
                  placeholder="DELETE"
                />
              </label>
            </div>
            {delError && <p className="auth-error" style={{ margin: 0 }}>{delError}</p>}
            {delNotice && <p className="auth-notice" style={{ margin: 0 }}>{delNotice}</p>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                className="secondary"
                type="submit"
                disabled={delBusy || delConfirmText.trim().toUpperCase() !== "DELETE"}
                style={{
                  borderColor: "rgba(255, 98, 120, 0.7)",
                  background: "var(--negative)",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                <Trash2 size={14} /> {delBusy ? "Deleting…" : "Permanently delete account"}
              </button>
              <button className="secondary" type="button" onClick={requestDeleteOtp} disabled={delBusy}>
                Resend code
              </button>
              <button
                className="secondary"
                type="button"
                onClick={() => {
                  setDelOtpSent(false);
                  setDelOtp("");
                  setDelConfirmText("");
                  setDelError("");
                  setDelNotice("");
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>
    </FadeIn>
  );
}
