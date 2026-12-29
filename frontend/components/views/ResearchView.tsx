"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bookmark, BookOpen, ChevronRight, ExternalLink, FileText, NotebookPen, RefreshCw, Search, ShieldCheck, Sparkles, Trash2, TrendingDown, TrendingUp, Minus, X } from "lucide-react";
import type { NewsArticle, ResearchDocument, ResearchNote, ResearchResult, SupervisorAnalysis } from "../../lib/types";
import { apiFetch } from "../../lib/api";
import { DEMO_DOCUMENTS, DEMO_NEWS, DEMO_NOTES, DEMO_SUPERVISOR_SAMPLE } from "../../lib/demoData";
import { EASE_PREMIUM, FadeIn, ModalShell, SpotlightCard } from "../ui/MotionPrimitives";

const BEGINNER_GUIDES: Record<string, { summary: string; paragraphs: string[] }> = {
  "How to read market news without the noise": {
    summary: "Separate facts, opinions, catalysts, and risk before reacting.",
    paragraphs: [
      "Start with the original headline and publisher. Do not rely on a screenshot or social post without checking the source.",
      "Break any article into four parts:\n• What happened: the verifiable event.\n• Why it matters: potential impact on revenue, margins, or sentiment.\n• What is uncertain: estimates and unconfirmed claims.\n• What to monitor: next filing, earnings call, or official exchange update.",
      "Compare headlines with primary filings, exchange disclosures, and at least one independent source before drawing conclusions.",
    ],
  },
  "Watchlist vs portfolio": {
    summary: "Use a watchlist for ideas and a portfolio for measured exposure.",
    paragraphs: [
      "A watchlist tracks companies you are investigating. A portfolio tracks positions you actually hold with real cost basis.",
      "Keeping them separate prevents interesting ideas from looking like capital exposure and keeps performance reviews honest.",
    ],
  },
  "Why market data can be delayed": {
    summary: "Understand timestamps, provider status, and delayed quotes.",
    paragraphs: [
      "Exchanges and providers apply licensing, rate limits, and publication delays. Always verify the provider label and timestamp next to a quote.",
      "Delayed quotes are great for research and monitoring, never assume they represent an exact trade execution fill.",
    ],
  },
};

function formatRelativeTime(value?: string | null): string {
  if (!value) return "Recent";
  const parsed = new Date(value).getTime();
  if (Number.isNaN(parsed)) return "Recent";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSeconds < 60) return "Just now";
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(parsed).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function sourceHue(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 360;
  return hash;
}

function NewsCard({
  article,
  saved,
  index,
  onOpen,
  onSave,
}: {
  article: NewsArticle;
  saved: boolean;
  index: number;
  onOpen: (article: NewsArticle) => void;
  onSave: (article: NewsArticle) => void;
}) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const sentiment = (article.sentiment || "Neutral").toLowerCase();
  const hue = sourceHue(article.source || "Market");
  const monogram = (article.source || "M").trim().slice(0, 2).toUpperCase();
  const showThumb = Boolean(article.image_url) && !thumbFailed;
  const TrendIcon = sentiment === "positive" ? TrendingUp : sentiment === "negative" ? TrendingDown : Minus;

  return (
    <motion.article
      className="gnews-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 8) * 0.035, ease: EASE_PREMIUM }}
    >
      <div className="gnews-body">
        <div className="gnews-source-row">
          <div className="gnews-source">
            {article.favicon_url && !faviconFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={article.favicon_url}
                alt=""
                width={18}
                height={18}
                className="gnews-favicon"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setFaviconFailed(true)}
              />
            ) : (
              <span
                className="gnews-favicon-fallback"
                style={{ background: `hsl(${hue} 58% 28%)`, color: `hsl(${hue} 90% 88%)` }}
                aria-hidden="true"
              >
                {monogram}
              </span>
            )}
            <span className="gnews-publisher">{article.source}</span>
          </div>
          <button
            type="button"
            className={`gnews-bookmark${saved ? " saved" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              onSave(article);
            }}
            aria-label={saved ? "Saved to library" : "Save to source library"}
            title={saved ? "Saved" : "Save to library"}
          >
            <Bookmark size={14} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>

        <button type="button" className="gnews-title-btn" onClick={() => onOpen(article)}>
          <h3>{article.title}</h3>
        </button>

        <div className="gnews-meta-row">
          <time dateTime={article.published_at || undefined}>
            {formatRelativeTime(article.published_at)}
          </time>
          <span className={`sentiment-pill ${sentiment}`}>{article.sentiment || "Neutral"}</span>
        </div>
      </div>

      <button
        type="button"
        className="gnews-thumb-btn"
        onClick={() => onOpen(article)}
        aria-label={`Open ${article.title}`}
      >
        {showThumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image_url!}
            alt=""
            className="gnews-thumb-img"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setThumbFailed(true)}
          />
        ) : (
          <div
            className={`gnews-thumb-fallback ${sentiment}`}
            style={{
              background:
                sentiment === "positive"
                  ? "radial-gradient(circle at 30% 25%, rgba(54,229,156,0.24), rgba(12,18,30,0.92))"
                  : sentiment === "negative"
                    ? "radial-gradient(circle at 30% 25%, rgba(255,98,120,0.24), rgba(12,18,30,0.92))"
                    : "radial-gradient(circle at 30% 25%, rgba(88,185,255,0.2), rgba(12,18,30,0.92))",
            }}
          >
            <TrendIcon size={24} className={sentiment === "positive" ? "positive" : sentiment === "negative" ? "negative" : "muted"} />
            <span>{monogram}</span>
          </div>
        )}
      </button>
    </motion.article>
  );
}

export function ResearchView({
  notify,
  demoMode = false,
}: {
  notify: (tone: "success" | "error" | "info", text: string) => void;
  demoMode?: boolean;
}) {
  const [tab, setTab] = useState<"news" | "library" | "ai" | "notes">("news");
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [newsQuery, setNewsQuery] = useState("Indian stock market");
  const [newsStatus, setNewsStatus] = useState("Loading headlines…");
  const [newsLoading, setNewsLoading] = useState(false);
  const [savedUrls, setSavedUrls] = useState<string[]>([]);
  const [visibleCount, setVisibleCount] = useState(8);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<string | null>(null);

  // Source Library
  const [documents, setDocuments] = useState<ResearchDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<ResearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [docForm, setDocForm] = useState({ symbol: "", source_title: "", source_url: "", content: "" });

  // AI Supervisor
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiSymbol, setAiSymbol] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<SupervisorAnalysis | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  // Notes
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [noteForm, setNoteForm] = useState({ symbol: "", body: "" });

  const loadNews = (query = newsQuery) => {
    setVisibleCount(8);
    if (demoMode) {
      const q = query.trim().toLowerCase();
      const filtered =
        !q || q === "indian stock market"
          ? DEMO_NEWS
          : DEMO_NEWS.filter((a) => `${a.title} ${a.source} ${a.description || ""}`.toLowerCase().includes(q));
      setArticles(filtered.length ? filtered : DEMO_NEWS);
      setNewsStatus("Illustrative demo headlines");
      return;
    }
    setNewsLoading(true);
    setNewsStatus("Loading headlines…");
    apiFetch<{ articles: NewsArticle[]; status: string }>(`/news?query=${encodeURIComponent(query)}&page_size=24`)
      .then((data) => {
        setArticles(data.articles || []);
        setNewsStatus(data.status || "");
      })
      .catch(() => {
        setArticles([]);
        setNewsStatus("Live news provider unavailable.");
      })
      .finally(() => setNewsLoading(false));
  };

  const loadDocuments = () => {
    if (demoMode) {
      setDocuments(DEMO_DOCUMENTS);
      return;
    }
    apiFetch<ResearchDocument[]>("/research/documents")
      .then(setDocuments)
      .catch(() => setDocuments([]));
  };

  const loadNotes = () => {
    if (demoMode) {
      setNotes(DEMO_NOTES);
      return;
    }
    apiFetch<ResearchNote[]>("/notes")
      .then(setNotes)
      .catch(() => setNotes([]));
  };

  useEffect(() => {
    loadNews("Indian stock market");
    loadDocuments();
    loadNotes();
    if (demoMode) setAiResult(DEMO_SUPERVISOR_SAMPLE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode]);

  const saveArticle = (article: NewsArticle) => {
    const already = savedUrls.includes(article.url);
    if (!already) setSavedUrls((prev) => [...prev, article.url]);
    if (demoMode) {
      setDocuments((prev) =>
        prev.some((d) => d.source_url === article.url)
          ? prev
          : [
              {
                id: `ddoc-${Date.now()}`,
                symbol: null,
                source_url: article.url,
                source_title: article.title,
                content_hash: "demo-local-hash",
                created_at: new Date().toISOString(),
              },
              ...prev,
            ]
      );
      notify("success", "Saved locally in Demo Sandbox (no backend write).");
      return;
    }
    apiFetch<{ already_saved?: boolean }>("/research/save-news", {
      method: "POST",
      body: JSON.stringify(article),
    })
      .then((res) => {
        loadDocuments();
        notify("success", res.already_saved ? "Already in your source library." : "Saved to your source library.");
      })
      .catch((err) => {
        if (!already) setSavedUrls((prev) => prev.filter((u) => u !== article.url));
        notify("error", err.message);
      });
  };

  const ingestDocument = () => {
    if (!docForm.source_title.trim() || !docForm.source_url.trim() || docForm.content.trim().length < 20) {
      notify("error", "Add a title, URL, and at least 20 characters of source text.");
      return;
    }
    if (demoMode) {
      setDocuments((prev) => [
        {
          id: `ddoc-${Date.now()}`,
          symbol: docForm.symbol.trim().toUpperCase() || null,
          source_url: docForm.source_url.trim(),
          source_title: docForm.source_title.trim(),
          content_hash: "demo-local-hash",
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setDocForm({ symbol: "", source_title: "", source_url: "", content: "" });
      notify("success", "Added locally in Demo Sandbox (no backend write).");
      return;
    }
    apiFetch<ResearchDocument>("/research/documents", {
      method: "POST",
      body: JSON.stringify({ ...docForm, symbol: docForm.symbol.trim().toUpperCase() || null }),
    })
      .then((created) => {
        setDocuments((prev) => [created, ...prev]);
        setDocForm({ symbol: "", source_title: "", source_url: "", content: "" });
        notify("success", "Source document saved with SHA-256 citation hash.");
      })
      .catch((err) => notify("error", err.message));
  };

  const runSearch = () => {
    if (!searchQuery.trim()) return;
    if (demoMode) {
      const q = searchQuery.trim().toLowerCase();
      setSearchResults(
        documents
          .filter((d) => `${d.source_title} ${d.symbol || ""}`.toLowerCase().includes(q) || q.length < 4)
          .map((d, i) => ({
            score: Number((0.92 - i * 0.14).toFixed(2)),
            symbol: d.symbol,
            citation: { document_id: d.id, title: d.source_title, url: d.source_url },
            excerpt: "Illustrative excerpt matched locally from your demo source library.",
          }))
      );
      return;
    }
    setSearching(true);
    apiFetch<{ results: ResearchResult[] }>(`/research/search?query=${encodeURIComponent(searchQuery)}`)
      .then((data) => setSearchResults(data.results || []))
      .catch(() => setSearchResults([]))
      .finally(() => setSearching(false));
  };

  const runAiSupervisor = () => {
    if (aiQuestion.trim().length < 3) {
      notify("error", "Enter a research question (at least 3 characters).");
      return;
    }
    if (demoMode) {
      setAiResult({ ...DEMO_SUPERVISOR_SAMPLE, question: aiQuestion.trim() });
      notify("info", "Illustrative Demo Sandbox analysis displayed.");
      return;
    }
    setAiLoading(true);
    apiFetch<SupervisorAnalysis>("/research/analyze", {
      method: "POST",
      body: JSON.stringify({
        question: aiQuestion.trim(),
        symbol: aiSymbol.trim().toUpperCase() || null,
      }),
    })
      .then((res) => {
        setAiResult(res);
        notify("info", "Citation-backed analysis complete.");
      })
      .catch((err) => notify("error", err.message))
      .finally(() => setAiLoading(false));
  };

  const addNote = () => {
    if (!noteForm.body.trim()) return;
    if (demoMode) {
      setNotes((prev) => [
        {
          id: `dn-${Date.now()}`,
          symbol: noteForm.symbol.trim().toUpperCase() || null,
          body: noteForm.body.trim(),
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setNoteForm({ symbol: "", body: "" });
      notify("success", "Note saved locally in Demo Sandbox.");
      return;
    }
    apiFetch<ResearchNote>("/notes", {
      method: "POST",
      body: JSON.stringify({
        symbol: noteForm.symbol.trim().toUpperCase() || null,
        body: noteForm.body.trim(),
      }),
    })
      .then((created) => {
        setNotes((prev) => [created, ...prev]);
        setNoteForm({ symbol: "", body: "" });
        notify("success", "Research note saved.");
      })
      .catch((err) => notify("error", err.message));
  };

  const removeNote = (id: string) => {
    const previous = notes;
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (demoMode) return;
    apiFetch(`/notes/${encodeURIComponent(id)}`, { method: "DELETE" }).catch((err) => {
      setNotes(previous);
      notify("error", err.message);
    });
  };

  const tabs: { id: typeof tab; label: string; icon: typeof Sparkles }[] = [
    { id: "news", label: "Live news", icon: BookOpen },
    { id: "library", label: `Source library (${documents.length})`, icon: FileText },
    { id: "ai", label: "AI supervisor", icon: Sparkles },
    { id: "notes", label: `Notes (${notes.length})`, icon: NotebookPen },
  ];

  return (
    <>
      <FadeIn className="page-header">
        <div>
          <div className="kicker">
            <Sparkles size={12} /> Market &amp; AI Intelligence
          </div>
          <h1>News &amp; research.</h1>
          <p>Source-linked headlines, citation-first document search, bounded AI analysis, and personal notes.</p>
        </div>
        <button className="secondary" onClick={() => loadNews()} disabled={newsLoading}>
          <RefreshCw size={15} /> {newsLoading ? "Refreshing…" : "Refresh feed"}
        </button>
      </FadeIn>

      <div className="disclaimer">
        <ShieldCheck size={16} />
        <span>
          <strong>For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.</strong> The AI supervisor summarizes cited sources you save.
        </span>
      </div>

      <div className="research-tabs" role="tablist">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "news" && (
          <motion.div
            key="news"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          >
            <section className="activity-section">
              <div className="section-heading activity-heading">
                <div>
                  <div className="kicker">Beginner Guides</div>
                  <h2>Build better research habits</h2>
                </div>
              </div>
              <div className="news-guide-grid">
                {Object.entries(BEGINNER_GUIDES).map(([title, guide]) => (
                  <SpotlightCard key={title} role="button" tabIndex={0} onClick={() => setSelectedGuide(title)}>
                    <span>Guide</span>
                    <h3>{title}</h3>
                    <p>{guide.summary}</p>
                    <span className="text-action">Read guide →</span>
                  </SpotlightCard>
                ))}
              </div>
            </section>

            <section className="news-feed-card">
              <div className="section-heading" style={{ marginTop: 0 }}>
                <div>
                  <div className="kicker">Latest Headlines</div>
                  <h2>What is moving markets</h2>
                </div>
                <span>{newsStatus}</span>
              </div>
              <div className="news-toolbar">
                <input
                  value={newsQuery}
                  onChange={(e) => setNewsQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") loadNews();
                  }}
                  placeholder="Search company or market news…"
                />
                <button className="primary compact" onClick={() => loadNews()}>
                  <Search size={14} /> Search
                </button>
              </div>
              {articles.length === 0 ? (
                <div className="activity-empty">{newsStatus || "No articles returned."}</div>
              ) : (
                <>
                  <div className="gnews-grid">
                    {articles.slice(0, visibleCount).map((article, index) => (
                      <NewsCard
                        key={`${article.url}-${index}`}
                        article={article}
                        saved={savedUrls.includes(article.url)}
                        index={index}
                        onOpen={setSelectedArticle}
                        onSave={saveArticle}
                      />
                    ))}
                  </div>
                  {articles.length > visibleCount && (
                    <div className="gnews-more-wrap">
                      <button
                        type="button"
                        className="gnews-more-btn"
                        onClick={() => setVisibleCount((c) => c + 6)}
                      >
                        More news <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </motion.div>
        )}

        {tab === "library" && (
          <motion.section
            key="library"
            className="research-layout"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          >
            <div>
              <section className="research-card">
                <div className="section-heading" style={{ marginTop: 0 }}>
                  <div>
                    <div className="kicker">Ingest Source</div>
                    <h2>Add research document</h2>
                  </div>
                </div>
                <div className="research-form">
                  <input
                    placeholder="Symbol (optional, e.g. RELIANCE.NS or AAPL)"
                    value={docForm.symbol}
                    onChange={(e) => setDocForm({ ...docForm, symbol: e.target.value })}
                  />
                  <input
                    placeholder="Source title"
                    value={docForm.source_title}
                    onChange={(e) => setDocForm({ ...docForm, source_title: e.target.value })}
                  />
                  <input
                    placeholder="Source URL (https://...)"
                    value={docForm.source_url}
                    onChange={(e) => setDocForm({ ...docForm, source_url: e.target.value })}
                  />
                  <textarea
                    rows={5}
                    placeholder="Paste primary filing excerpt, transcript, or article text…"
                    value={docForm.content}
                    onChange={(e) => setDocForm({ ...docForm, content: e.target.value })}
                  />
                  <button className="primary" onClick={ingestDocument}>
                    Save cited source
                  </button>
                </div>
              </section>

              <section className="research-card">
                <div className="section-heading" style={{ marginTop: 0 }}>
                  <div>
                    <div className="kicker">Hybrid Search</div>
                    <h2>Search your library</h2>
                  </div>
                  <span>{searching ? "Searching…" : `${searchResults.length} match(es)`}</span>
                </div>
                <div className="research-search">
                  <input
                    placeholder="Search revenue growth, margin risks, guidance…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") runSearch();
                    }}
                  />
                  <button className="primary compact" onClick={runSearch}>
                    Search
                  </button>
                </div>
                {searchResults.length === 0 ? (
                  <div className="activity-empty">Search saved sources to view ranked, cited excerpts.</div>
                ) : (
                  <div className="research-results">
                    {searchResults.map((res) => (
                      <article key={`${res.citation.document_id}-${res.score}`}>
                        <div>
                          <strong>{res.citation.title}</strong>
                          <span className="mono muted">Score {res.score}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.55 }}>{res.excerpt}</p>
                        <a href={res.citation.url} target="_blank" rel="noreferrer">
                          Open source <ExternalLink size={11} />
                        </a>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="research-card">
              <div className="section-heading" style={{ marginTop: 0 }}>
                <div>
                  <div className="kicker">Saved Library</div>
                  <h2>Documents</h2>
                </div>
                <span className="mono">{documents.length}</span>
              </div>
              {documents.length === 0 ? (
                <div className="activity-empty">No saved sources yet. Save a headline from Live news or add one here.</div>
              ) : (
                <div className="research-documents">
                  {documents.map((doc) => (
                    <article key={doc.id}>
                      <strong>{doc.source_title}</strong>
                      <small className="muted">
                        {doc.symbol || "General"} · {new Date(doc.created_at).toLocaleDateString()}
                      </small>
                      <a href={doc.source_url} target="_blank" rel="noreferrer">
                        {doc.source_url}
                      </a>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </motion.section>
        )}

        {tab === "ai" && (
          <motion.section
            key="ai"
            className="research-card"
            style={{ marginTop: 20 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          >
            <div className="section-heading" style={{ marginTop: 0 }}>
              <div>
                <div className="kicker">Bounded Research Supervisor</div>
                <h2>Ask over your cited sources</h2>
              </div>
            </div>
            <div className="research-search" style={{ flexWrap: "wrap" }}>
              <input
                style={{ flex: "2 1 260px" }}
                placeholder="Ask a question, e.g. What are the key risks mentioned in my saved docs?"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runAiSupervisor();
                }}
              />
              <input
                style={{ flex: "1 1 140px" }}
                placeholder="Symbol filter (optional)"
                value={aiSymbol}
                onChange={(e) => setAiSymbol(e.target.value)}
              />
              <button className="primary compact" onClick={runAiSupervisor} disabled={aiLoading}>
                <Sparkles size={14} /> {aiLoading ? "Analyzing…" : "Run analysis"}
              </button>
            </div>
            {!aiResult ? (
              <div className="activity-empty">
                Save articles or filings first, then run the supervisor to get parallel Research + Risk agent checks with citations verified.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
                <div className="data-status">
                  <span className="data-status-dot" />
                  <strong>Status: {aiResult.status}</strong>
                  <span>Evidence valid: {aiResult.evidence_valid ? "Yes" : "Needs sources"}</span>
                </div>
                {aiResult.audit && (
                  <div className={`audit-card verdict-${aiResult.audit.verdict.toLowerCase()}`}>
                    <div className="audit-card-head">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span className={`verdict-badge ${aiResult.audit.verdict.toLowerCase()}`}>
                          {aiResult.audit.verdict}
                        </span>
                        <strong style={{ fontSize: 12.5 }}>
                          Verification Audit · Score {(aiResult.audit.score * 100).toFixed(0)}%
                        </strong>
                        <small className="muted" style={{ fontFamily: "var(--font-mono)" }}>
                          {aiResult.audit.latency_ms.toFixed(1)} ms
                        </small>
                      </div>
                      <button
                        type="button"
                        className="text-action"
                        style={{ fontSize: 11.5 }}
                        onClick={() => setShowTrace((v) => !v)}
                      >
                        {showTrace ? "Hide trajectory" : "View trajectory trace"}
                      </button>
                    </div>
                    <div className="rubric-pills">
                      {aiResult.audit.rubrics.map((r) => (
                        <span
                          key={r.id}
                          className={`rubric-pill ${r.passed ? "pass" : "fail"}`}
                          title={r.detail}
                        >
                          {r.passed ? "✓" : "✕"} {r.label}
                        </span>
                      ))}
                    </div>
                    {showTrace && (
                      <div className="trajectory-list">
                        {aiResult.audit.trajectory.map((t) => (
                          <div className="trajectory-row" key={`${t.step}-${t.actor}-${t.action}`}>
                            <code>#{t.step}</code>
                            <strong>{t.actor}</strong>
                            <span className="muted">{t.action}</span>
                            <span className={`traj-status ${t.status}`}>{t.status}</span>
                            <small className="muted">{t.detail}</small>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <p className="muted" style={{ margin: 0, fontSize: 11.5 }}>
                  For educational &amp; portfolio research purposes only — not SEBI-registered investment advice.
                </p>
                {aiResult.outputs.map((out) => (
                  <article className="agent-output-card" key={out.agent}>
                    <header>
                      <span className="kicker">{out.agent} agent</span>
                      <span className="sentiment-pill neutral">{out.status}</span>
                    </header>
                    <p style={{ margin: 0, fontSize: 13, color: "var(--text)" }}>{out.summary}</p>
                    {out.warnings.map((w) => (
                      <small key={w} className="muted">
                        ⚠ {w}
                      </small>
                    ))}
                    {out.evidence.length > 0 && (
                      <div className="research-results" style={{ marginTop: 6 }}>
                        {out.evidence.map((ev) => (
                          <article key={ev.document_id}>
                            <strong>{ev.title}</strong>
                            <p style={{ margin: 0, fontSize: 11.5, color: "var(--text-secondary)" }}>{ev.excerpt}</p>
                            <a href={ev.url} target="_blank" rel="noreferrer">
                              {ev.url}
                            </a>
                          </article>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {tab === "notes" && (
          <motion.section
            key="notes"
            className="research-card"
            style={{ marginTop: 20 }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: EASE_PREMIUM }}
          >
            <div className="section-heading" style={{ marginTop: 0 }}>
              <div>
                <div className="kicker">Decision Journal</div>
                <h2>Personal research notes</h2>
              </div>
            </div>
            <div className="research-form" style={{ marginBottom: 18 }}>
              <input
                placeholder="Symbol tag (optional, e.g. INFY.NS)"
                value={noteForm.symbol}
                onChange={(e) => setNoteForm({ ...noteForm, symbol: e.target.value })}
              />
              <textarea
                rows={4}
                placeholder="Record your thesis, risks, valuation assumptions, and what would change your mind…"
                value={noteForm.body}
                onChange={(e) => setNoteForm({ ...noteForm, body: e.target.value })}
              />
              <button className="primary" style={{ justifySelf: "start" }} onClick={addNote}>
                Save note
              </button>
            </div>
            {notes.length === 0 ? (
              <div className="activity-empty">No notes yet. Document your investment thesis above.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {notes.map((note) => (
                  <div className="note-row" key={note.id}>
                    <div>
                      <strong className="mono" style={{ fontSize: 11.5, color: "var(--accent)" }}>
                        {note.symbol || "GENERAL"} · {new Date(note.created_at).toLocaleString()}
                      </strong>
                      <p>{note.body}</p>
                    </div>
                    <button className="row-menu" aria-label="Delete note" onClick={() => removeNote(note.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <ModalShell open={Boolean(selectedArticle)} onClose={() => setSelectedArticle(null)} className="news-detail-modal">
        {selectedArticle && (
          <>
            <div className="modal-header">
              <div>
                <div className="kicker">News Detail</div>
                <h2>{selectedArticle.title}</h2>
              </div>
              <button className="icon-button" onClick={() => setSelectedArticle(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <p className="muted" style={{ fontSize: 12 }}>
              {selectedArticle.source}
              {selectedArticle.published_at ? ` · ${new Date(selectedArticle.published_at).toLocaleString()}` : ""}
            </p>
            <p style={{ fontSize: 13.5, lineHeight: 1.7, color: "var(--text-secondary)" }}>
              {selectedArticle.description || "Open the original publisher link for the full report."}
            </p>
            <div className="modal-actions">
              <button className="secondary" onClick={() => saveArticle(selectedArticle)}>
                Save to source library
              </button>
              <a className="primary" href={selectedArticle.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                Open original source <ExternalLink size={14} />
              </a>
            </div>
          </>
        )}
      </ModalShell>

      <ModalShell open={Boolean(selectedGuide)} onClose={() => setSelectedGuide(null)} className="news-detail-modal">
        {selectedGuide && BEGINNER_GUIDES[selectedGuide] && (
          <>
            <div className="modal-header">
              <div>
                <div className="kicker">Beginner Guide</div>
                <h2>{selectedGuide}</h2>
              </div>
              <button className="icon-button" onClick={() => setSelectedGuide(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <div style={{ display: "grid", gap: 14, marginTop: 14 }}>
              {BEGINNER_GUIDES[selectedGuide].paragraphs.map((p, idx) => (
                <p key={idx} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.8, whiteSpace: "pre-line", color: "var(--text-secondary)" }}>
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
