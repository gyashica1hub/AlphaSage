"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CornerDownLeft,
  Database,
  Globe2,
  LayoutDashboard,
  MessageSquarePlus,
  Moon,
  Newspaper,
  Search,
  Settings,
  Sparkles,
  Sun,
  WalletCards,
  Watch,
} from "lucide-react";
import type { NavKey } from "../../lib/types";
import { STOCK_DIRECTORY } from "../../lib/api";

type PaletteAction = {
  id: string;
  label: string;
  subtitle: string;
  group: "Navigate" | "Actions" | "Quick inspect";
  shortcut?: string;
  icon: typeof Search;
  run: () => void;
};

export function CommandPalette({
  open,
  onClose,
  onNavigate,
  onToggleTheme,
  theme,
  onInspectStock,
  onOpenFeedback,
  onOpenWaitlist,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (view: NavKey) => void;
  onToggleTheme: () => void;
  theme: "dark" | "light";
  onInspectStock: (symbol: string, name: string) => void;
  onOpenFeedback: () => void;
  onOpenWaitlist: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<PaletteAction[]>(() => {
    const navs: PaletteAction[] = [
      { id: "nav-dash", label: "Dashboard", subtitle: "Live overview & performance curve", group: "Navigate", shortcut: "G D", icon: LayoutDashboard, run: () => onNavigate("Dashboard") },
      { id: "nav-port", label: "Portfolio", subtitle: "Holdings, sector donut & risk", group: "Navigate", shortcut: "G P", icon: BriefcaseBusiness, run: () => onNavigate("Portfolio") },
      { id: "nav-mkt", label: "Global markets", subtitle: "India & US indices with overlays", group: "Navigate", shortcut: "G M", icon: Globe2, run: () => onNavigate("Global markets") },
      { id: "nav-res", label: "News & AI research", subtitle: "Cited headlines, supervisor & notes", group: "Navigate", shortcut: "G R", icon: Newspaper, run: () => onNavigate("News intelligence") },
      { id: "nav-watch", label: "Watchlists", subtitle: "Track companies before buying", group: "Navigate", shortcut: "G W", icon: Watch, run: () => onNavigate("Watchlists") },
      { id: "nav-alert", label: "Alerts", subtitle: "Price & daily move triggers", group: "Navigate", shortcut: "G A", icon: Bell, run: () => onNavigate("Alerts") },
      { id: "nav-scan", label: "Stock scanner", subtitle: "Search NSE & US instruments", group: "Navigate", icon: Search, run: () => onNavigate("Scanner") },
      { id: "nav-sys", label: "System health", subtitle: "Live latency, cache hits & architecture", group: "Navigate", shortcut: "G H", icon: Activity, run: () => onNavigate("System health") },
      { id: "nav-blog", label: "Learning blog", subtitle: "Investing & research guides", group: "Navigate", icon: BookOpen, run: () => onNavigate("Blog") },
      { id: "nav-cov", label: "Data coverage", subtitle: "Exchanges & provider transparency", group: "Navigate", icon: Database, run: () => onNavigate("Data coverage") },
      { id: "nav-price", label: "Pricing", subtitle: "Free & Pro research plans", group: "Navigate", icon: WalletCards, run: () => onNavigate("Pricing") },
      { id: "nav-set", label: "Settings", subtitle: "Theme, currency & workspace defaults", group: "Navigate", shortcut: "G S", icon: Settings, run: () => onNavigate("Settings") },
    ];

    const quickActions: PaletteAction[] = [
      {
        id: "act-theme",
        label: `Switch to ${theme === "dark" ? "light" : "dark"} theme`,
        subtitle: "Toggle Obsidian Dark / Alabaster Light",
        group: "Actions",
        icon: theme === "dark" ? Sun : Moon,
        run: onToggleTheme,
      },
      {
        id: "act-ai",
        label: "Run cited AI research",
        subtitle: "Open the bounded parallel supervisor",
        group: "Actions",
        icon: Sparkles,
        run: () => onNavigate("News intelligence"),
      },
      {
        id: "act-feedback",
        label: "Send feedback",
        subtitle: "Report a bug, confusing UX, or feature idea",
        group: "Actions",
        icon: MessageSquarePlus,
        run: onOpenFeedback,
      },
      {
        id: "act-waitlist",
        label: "Join Pro Alerts waitlist",
        subtitle: "Pick the early-access feature you want first",
        group: "Actions",
        icon: WalletCards,
        run: onOpenWaitlist,
      },
    ];

    const stocks: PaletteAction[] = STOCK_DIRECTORY.slice(0, 12).map((s) => ({
      id: `stk-${s.symbol}`,
      label: s.symbol,
      subtitle: `${s.name} · ${s.sector}`,
      group: "Quick inspect",
      icon: ArrowRight,
      run: () => onInspectStock(s.symbol, s.name),
    }));

    return [...quickActions, ...navs, ...stocks];
  }, [onInspectStock, onNavigate, onOpenFeedback, onOpenWaitlist, onToggleTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 14);
    return actions
      .filter((a) => `${a.label} ${a.subtitle} ${a.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0));
      } else if (event.key === "Enter" && filtered[activeIndex]) {
        event.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeIndex, filtered, onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            className="palette-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="palette-input-row">
              <Search size={17} style={{ color: "var(--accent)", flex: "none" }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a view, toggle theme, or inspect a stock (e.g. NVDA, RELIANCE)…"
                aria-label="Search commands"
              />
              <kbd className="palette-kbd">ESC</kbd>
            </div>

            <div className="palette-list">
              {filtered.length === 0 ? (
                <div className="activity-empty" style={{ margin: 12 }}>
                  No matching commands or symbols.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`palette-item${active ? " active" : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        item.run();
                        onClose();
                      }}
                    >
                      <span className="palette-item-icon">
                        <Icon size={15} />
                      </span>
                      <span className="palette-item-copy">
                        <strong>{item.label}</strong>
                        <small>{item.subtitle}</small>
                      </span>
                      {item.shortcut ? (
                        <kbd className="palette-kbd">{item.shortcut}</kbd>
                      ) : (
                        <span className="palette-group-tag">{item.group}</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="palette-footer">
              <span>
                <kbd className="palette-kbd">↑↓</kbd> navigate
              </span>
              <span>
                <kbd className="palette-kbd">↵</kbd> select
              </span>
              <span style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <CornerDownLeft size={11} /> AlphaSage Command
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
