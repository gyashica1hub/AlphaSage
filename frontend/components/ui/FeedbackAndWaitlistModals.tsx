"use client";

import { FormEvent, useState } from "react";
import { Bug, CheckCircle2, ExternalLink, Lightbulb, MessageSquare, Sparkles, X } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { ModalShell } from "./MotionPrimitives";

const FEEDBACK_CATEGORIES: { id: "bug" | "ux" | "feature" | "other"; label: string; icon: typeof Bug }[] = [
  { id: "bug", label: "Bug report", icon: Bug },
  { id: "ux", label: "Confusing UX", icon: MessageSquare },
  { id: "feature", label: "Feature request", icon: Lightbulb },
  { id: "other", label: "Other", icon: Sparkles },
];

export function FeedbackModal({
  open,
  activePage,
  externalUrl,
  demoMode,
  onClose,
  onNotify,
}: {
  open: boolean;
  activePage: string;
  externalUrl?: string | null;
  demoMode: boolean;
  onClose: () => void;
  onNotify: (tone: "success" | "error" | "info", text: string) => void;
}) {
  const [category, setCategory] = useState<"bug" | "ux" | "feature" | "other">("feature");
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    setSubmitted(false);
    setMessage("");
    setContactEmail("");
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (message.trim().length < 5) {
      onNotify("error", "Please share at least a few words (5+ characters).");
      return;
    }
    if (demoMode) {
      setSubmitted(true);
      onNotify("info", "Captured locally in Demo Sandbox (zero backend DB writes).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/feedback", {
        method: "POST",
        body: JSON.stringify({
          category,
          message: message.trim(),
          page: activePage,
          contact_email: contactEmail.trim() || null,
        }),
      });
      setSubmitted(true);
      onNotify("success", res.message || "Feedback received!");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Could not send feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell open={open} onClose={handleClose}>
      <div className="modal-header">
        <div>
          <div className="kicker">Product Feedback</div>
          <h2>Help shape AlphaSage</h2>
        </div>
        <button className="icon-button" onClick={handleClose} aria-label="Close feedback modal">
          <X size={16} />
        </button>
      </div>

      {submitted ? (
        <div style={{ display: "grid", gap: 12, padding: "22px 0 8px", textAlign: "center", justifyItems: "center" }}>
          <CheckCircle2 size={38} className="positive" />
          <h3 style={{ margin: 0 }}>
            {demoMode ? "Preview submitted locally" : "Thank you for the feedback!"}
          </h3>
          <p className="modal-copy" style={{ margin: 0 }}>
            {demoMode
              ? "Demo Sandbox never writes to the database. Sign in to send live feedback directly to the team."
              : "Your note has been saved safely. We review every report to improve research workflows."}
          </p>
          <button className="primary" style={{ marginTop: 8 }} onClick={handleClose}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 14 }}>
          <p className="modal-copy" style={{ margin: 0 }}>
            Spotted a bug, confusing chart, or missing workflow on <strong>{activePage}</strong>?
          </p>

          <div className="chip-grid" role="group" aria-label="Feedback category">
            {FEEDBACK_CATEGORIES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`chip-option${category === id ? " active" : ""}`}
                onClick={() => setCategory(id)}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          <label>
            Message
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us what happened or what would make AlphaSage more useful…"
            />
          </label>

          <label>
            Email (optional, for follow-up)
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noreferrer"
              className="text-link-inline"
              style={{ fontSize: 12 }}
            >
              Prefer an external form? Open here <ExternalLink size={12} />
            </a>
          )}

          <div className="modal-actions" style={{ marginTop: 6 }}>
            <button type="button" className="secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={submitting}>
              {submitting ? "Sending…" : "Send feedback"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}

const WAITLIST_FEATURES: { id: "unlimited_ai" | "smart_alerts" | "risk_exports" | "other"; label: string; desc: string }[] = [
  { id: "unlimited_ai", label: "Unlimited AI Deep-Dives", desc: "Higher hourly limits & multi-doc synthesis" },
  { id: "smart_alerts", label: "Smart Alerts", desc: "Automated 5-min price & volatility notifications" },
  { id: "risk_exports", label: "Portfolio Risk Exports", desc: "PDF & CSV drawdown/correlation briefs" },
  { id: "other", label: "Something else", desc: "Tell us what you'd gladly pay for" },
];

export function WaitlistModal({
  open,
  demoMode,
  onClose,
  onNotify,
}: {
  open: boolean;
  demoMode: boolean;
  onClose: () => void;
  onNotify: (tone: "success" | "error" | "info", text: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [feature, setFeature] = useState<"unlimited_ai" | "smart_alerts" | "risk_exports" | "other">("unlimited_ai");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [joined, setJoined] = useState(false);

  const handleClose = () => {
    setJoined(false);
    onClose();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.includes("@")) {
      onNotify("error", "Enter a valid email address.");
      return;
    }
    if (demoMode) {
      setJoined(true);
      onNotify("info", "Waitlist preview recorded locally (Demo Sandbox makes zero DB writes).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/waitlist", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          feature_interest: feature,
          note: note.trim() || null,
        }),
      });
      setJoined(true);
      onNotify("success", res.message || "Joined the waitlist!");
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Could not join waitlist.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell open={open} onClose={handleClose}>
      <div className="modal-header">
        <div>
          <div className="kicker">
            <Sparkles size={12} /> Early Access
          </div>
          <h2>Pro Alerts &amp; Research Waitlist</h2>
        </div>
        <button className="icon-button" onClick={handleClose} aria-label="Close waitlist modal">
          <X size={16} />
        </button>
      </div>

      {joined ? (
        <div style={{ display: "grid", gap: 12, padding: "22px 0 8px", textAlign: "center", justifyItems: "center" }}>
          <CheckCircle2 size={38} className="positive" />
          <h3 style={{ margin: 0 }}>
            {demoMode ? "Preview confirmed locally" : "You're on the list!"}
          </h3>
          <p className="modal-copy" style={{ margin: 0 }}>
            {demoMode
              ? "Demo Sandbox never writes to the database. Exit demo & sign in to reserve a live early-access spot."
              : "No payment today — we'll email you when your selected Pro feature opens for early testers."}
          </p>
          <button className="primary" style={{ marginTop: 8 }} onClick={handleClose}>
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 14 }}>
          <p className="modal-copy" style={{ margin: 0 }}>
            No spam or payment today. Pick the feature you&apos;d actually pay for so we build it first.
          </p>

          <div className="waitlist-options" role="radiogroup" aria-label="Feature interest">
            {WAITLIST_FEATURES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`waitlist-option${feature === opt.id ? " active" : ""}`}
                onClick={() => setFeature(opt.id)}
              >
                <strong>{opt.label}</strong>
                <small>{opt.desc}</small>
              </button>
            ))}
          </div>

          <label>
            Email address
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>

          <label>
            Optional note
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="What workflow matters most to you?"
            />
          </label>

          <div className="modal-actions" style={{ marginTop: 6 }}>
            <button type="button" className="secondary" onClick={handleClose}>
              Maybe later
            </button>
            <button type="submit" className="primary" disabled={submitting}>
              {submitting ? "Saving…" : "Join waitlist"}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
