"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, Sparkles, X } from "lucide-react";
import type { NavKey } from "../../lib/types";
import { EASE_PREMIUM } from "./MotionPrimitives";

export type TourStep = {
  id: string;
  target?: string;
  stepTag: string;
  title: string;
  body: string;
  doodleHint: string;
  view?: NavKey;
};

const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    stepTag: "Step 1 · Start here",
    title: "Welcome to AlphaSage! ✨",
    body: "First time here? This quick 1-minute tour points out exactly where everything lives — tracking stocks, checking real ₹ profit/loss, reading verified AI research, and setting price alerts.",
    doodleHint: "Take 30 sec — skip anytime!",
    view: "Dashboard",
  },
  {
    id: "sidebar",
    target: '[data-tour="sidebar"]',
    stepTag: "Step 2 · Navigate",
    title: "Your whole workspace in one sidebar",
    body: "Jump between Dashboard, Portfolio, Global markets, Watchlists, Alerts, and News intelligence (AI research). Everything stays synced to your private account.",
    doodleHint: "Pick a section here →",
    view: "Dashboard",
  },
  {
    id: "search",
    target: '[data-tour="search"]',
    stepTag: "Step 3 · Fast lookup",
    title: "Instant search with Ctrl + K",
    body: "Find any Indian NSE/BSE stock (like RELIANCE.NS or VISL) or US ticker (AAPL, NVDA), jump to any page, or toggle themes without touching your mouse.",
    doodleHint: "Press Ctrl + K anytime!",
  },
  {
    id: "portfolio",
    target: '[data-tour="nav-portfolio"]',
    stepTag: "Step 4 · Track P&L",
    title: "Add & edit holdings with exact ₹ P&L",
    body: "Inside Portfolio, click Add holding to track shares. Each row shows Qty, Avg buy, Invested, % and ₹ gain/loss — use the pencil Edit icon anytime to replace exact values from your broker app.",
    doodleHint: "Click here to manage stocks",
    view: "Portfolio",
  },
  {
    id: "ai",
    target: '[data-tour="nav-research"]',
    stepTag: "Step 5 · Verified AI",
    title: "Cited AI Supervisor + Audit Verdict",
    body: "Save news or research notes, then ask questions inside News intelligence. Every answer is verified against 6 safety & citation rubrics and stamped SHIP, REPAIR, or REJECT with a full trajectory trace.",
    doodleHint: "No fake tips — only cited facts",
    view: "News intelligence",
  },
  {
    id: "replay",
    target: '[data-tour="tour-btn"]',
    stepTag: "Step 6 · Always handy",
    title: "Replay this Tour anytime",
    body: "Need a refresher later? This Tour button sits right next to the Light/Dark theme switch. You're all set — happy researching!",
    doodleHint: "Tap here whenever you need help!",
    view: "Dashboard",
  },
];

type RectBox = { top: number; left: number; width: number; height: number };

export function GuidedTour({
  open,
  onClose,
  onComplete,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  onNavigate: (view: NavKey) => void;
}) {
  const [index, setIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);

  const step = TOUR_STEPS[index];

  useEffect(() => {
    if (!open) {
      setIndex(0);
      setTargetRect(null);
      return;
    }
    if (step?.view) onNavigate(step.view);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  useEffect(() => {
    if (!open) return;

    const measure = () => {
      if (!step?.target) {
        setTargetRect(null);
        return;
      }
      const el = document.querySelector<HTMLElement>(step.target);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    const timer = window.setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" || event.key === "Enter") {
        if (index >= TOUR_STEPS.length - 1) onComplete();
        else setIndex((i) => i + 1);
      }
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, index, onClose, onComplete]);

  if (!open) return null;

  const isLast = index === TOUR_STEPS.length - 1;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cardWidth = Math.min(352, vw - 32);

  let cardTop = Math.max(24, (vh - 260) / 2);
  let cardLeft = Math.max(16, (vw - cardWidth) / 2);
  let arrowSide: "left" | "top" | "none" = "none";

  if (targetRect && vw >= 720) {
    const pad = 18;
    const rightSpace = vw - (targetRect.left + targetRect.width);
    if (rightSpace >= cardWidth + pad + 20 && targetRect.height > 120) {
      cardLeft = targetRect.left + targetRect.width + pad + 18;
      cardTop = Math.min(vh - 270, Math.max(24, targetRect.top + 80));
      arrowSide = "left";
    } else if (rightSpace >= cardWidth + pad + 12 && targetRect.top > 120) {
      cardLeft = targetRect.left + targetRect.width + pad + 12;
      cardTop = Math.min(vh - 270, Math.max(24, targetRect.top - 12));
      arrowSide = "left";
    } else {
      cardLeft = Math.min(vw - cardWidth - 16, Math.max(16, targetRect.left + targetRect.width / 2 - cardWidth / 2));
      cardTop = Math.min(vh - 270, targetRect.top + targetRect.height + pad + 18);
      arrowSide = "top";
    }
  }

  return (
    <AnimatePresence>
      <motion.div
        className="tour-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        onClick={onClose}
      >
        {targetRect && (
          <motion.div
            className="tour-spotlight"
            layout
            initial={false}
            animate={{
              top: Math.max(4, targetRect.top - 6),
              left: Math.max(4, targetRect.left - 6),
              width: targetRect.width + 12,
              height: targetRect.height + 12,
            }}
            transition={{ type: "spring", stiffness: 280, damping: 28 }}
          />
        )}

        <motion.div
          key={step.id}
          className="tour-card"
          style={{ top: cardTop, left: cardLeft, width: cardWidth }}
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.24, ease: EASE_PREMIUM }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="AlphaSage guided tour"
        >
          {arrowSide === "left" && (
            <svg className="tour-doodle-arrow left" viewBox="0 0 46 34" fill="none" aria-hidden="true">
              <path
                d="M44 26 C 30 30, 18 10, 4 14"
                stroke="url(#tourArrowGradL)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="5 4"
              />
              <path
                d="M11 7 L3 14 L12 20"
                stroke="#36e59c"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="tourArrowGradL" x1="44" y1="26" x2="4" y2="14" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#58b9ff" />
                  <stop offset="1" stopColor="#36e59c" />
                </linearGradient>
              </defs>
            </svg>
          )}
          {arrowSide === "top" && (
            <svg className="tour-doodle-arrow top" viewBox="0 0 38 42" fill="none" aria-hidden="true">
              <path
                d="M24 40 C 30 24, 14 18, 18 4"
                stroke="url(#tourArrowGradT)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="5 4"
              />
              <path
                d="M11 11 L18 3 L25 11"
                stroke="#36e59c"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <defs>
                <linearGradient id="tourArrowGradT" x1="24" y1="40" x2="18" y2="4" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#58b9ff" />
                  <stop offset="1" stopColor="#36e59c" />
                </linearGradient>
              </defs>
            </svg>
          )}

          <div className="tour-card-top">
            <span className="tour-pill">
              <Compass size={12} /> {step.stepTag}
            </span>
            <button type="button" className="tour-close" onClick={onClose} aria-label="Skip tour">
              <X size={15} />
            </button>
          </div>

          <h3>{step.title}</h3>
          <p>{step.body}</p>

          <div className="tour-doodle-note">
            <Sparkles size={12} />
            <span>{step.doodleHint}</span>
          </div>

          <div className="tour-dots" aria-hidden="true">
            {TOUR_STEPS.map((item, i) => (
              <span key={item.id} className={i === index ? "active" : i < index ? "done" : ""} />
            ))}
          </div>

          <div className="tour-actions">
            <button type="button" className="tour-skip" onClick={onClose}>
              Skip
            </button>
            <div className="tour-nav-btns">
              {index > 0 && (
                <button type="button" className="secondary compact" onClick={() => setIndex((i) => i - 1)}>
                  <ArrowLeft size={13} /> Back
                </button>
              )}
              <button
                type="button"
                className="primary compact"
                onClick={() => {
                  if (isLast) onComplete();
                  else setIndex((i) => i + 1);
                }}
              >
                {isLast ? (
                  <>
                    <CheckCircle2 size={14} /> Got it!
                  </>
                ) : (
                  <>
                    Next <ArrowRight size={13} />
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
