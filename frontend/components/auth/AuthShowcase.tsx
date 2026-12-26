"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, Play, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { AuroraBackdrop, EASE_PREMIUM } from "../ui/MotionPrimitives";
import { AlphaSageLogo } from "../ui/AlphaSageLogo";

export function AuthShowcase({
  mode,
  form,
  error,
  notice,
  otpSent,
  emailVerificationSent,
  otp,
  verificationOtp,
  resetPassword,
  submitting,
  onOtpChange,
  onVerificationOtpChange,
  onResetPasswordChange,
  onModeChange,
  onChange,
  onSubmit,
  onForgot,
  onOtpSubmit,
  onVerifyEmail,
  onBack,
  onGoogle,
  onEnterDemo,
}: {
  mode: "login" | "register";
  form: { email: string; password: string; display_name: string };
  error: string;
  notice: string;
  otpSent: boolean;
  emailVerificationSent: boolean;
  otp: string;
  verificationOtp: string;
  resetPassword: string;
  submitting: boolean;
  onOtpChange: (value: string) => void;
  onVerificationOtpChange: (value: string) => void;
  onResetPasswordChange: (value: string) => void;
  onModeChange: (mode: "login" | "register") => void;
  onChange: (form: { email: string; password: string; display_name: string }) => void;
  onSubmit: () => void;
  onForgot: (email: string) => void;
  onOtpSubmit: () => void;
  onVerifyEmail: () => void;
  onBack?: () => void;
  onGoogle: () => void;
  onEnterDemo: () => void;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 24 });
  const deckX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const deckY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);

  const handleMove = (event: React.MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set((event.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((event.clientY - rect.top) / rect.height - 0.5);
  };

  return (
    <main className="auth-showcase" onMouseMove={handleMove}>
      <AuroraBackdrop />

      <section className="auth-hero-side">
        <motion.div
          className="brand"
          style={{ borderBottom: 0, padding: 0 }}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: EASE_PREMIUM }}
        >
          <div className="brand-mark">
            <AlphaSageLogo size={42} />
          </div>
          <div>
            <strong>AlphaSage</strong>
            <span>INVESTMENT INTELLIGENCE</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: EASE_PREMIUM }}
        >
          <span className="eyebrow" style={{ marginBottom: 14 }}>
            <Sparkles size={12} /> SOURCE-AWARE RESEARCH PLATFORM
          </span>
          <h1>
            Research smarter.
            <br />
            <span className="gradient-text">Move with clarity.</span>
          </h1>
        </motion.div>

        <motion.p
          className="auth-hero-lead"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16, ease: EASE_PREMIUM }}
        >
          Unify Indian and US equity tracking, historical risk analytics, cited AI
          research, and real-time price alerts in one calm, institutional-grade workspace.
        </motion.p>

        <motion.div
          style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: EASE_PREMIUM }}
        >
          <button type="button" className="demo-cta-button" onClick={onEnterDemo}>
            <Play size={15} /> Explore live demo — no sign-up
          </button>
          <span className="muted" style={{ fontSize: 12 }}>
            Preloaded sample portfolio, risk &amp; cited AI
          </span>
        </motion.div>

        <motion.div
          className="auth-stats-strip"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.24, ease: EASE_PREMIUM }}
        >
          <div className="auth-stat-card">
            <strong>NSE + US</strong>
            <span>Multi-market symbol coverage</span>
          </div>
          <div className="auth-stat-card">
            <strong>Cited AI</strong>
            <span>Source-linked research agent</span>
          </div>
          <div className="auth-stat-card">
            <strong>6M Risk</strong>
            <span>Volatility &amp; drawdown engine</span>
          </div>
        </motion.div>

        <motion.div
          className="auth-preview-deck"
          style={{ x: deckX, y: deckY }}
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.32, ease: EASE_PREMIUM }}
        >
          <div className="auth-deck-head">
            <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
              <span className="live-indicator" /> SIGNAL PREVIEW
            </span>
            <span className="positive" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <TrendingUp size={13} /> Transparent baselines
            </span>
          </div>
          <svg viewBox="0 0 420 76" style={{ width: "100%", height: 76, display: "block" }} aria-hidden="true">
            <defs>
              <linearGradient id="authSparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#58b9ff" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#58b9ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d="M 0 60 L 42 52 L 84 56 L 126 39 L 168 44 L 210 27 L 252 34 L 294 21 L 336 25 L 378 12 L 420 16 L 420 76 L 0 76 Z"
              fill="url(#authSparkGrad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.55 }}
            />
            <motion.path
              d="M 0 60 L 42 52 L 84 56 L 126 39 L 168 44 L 210 27 L 252 34 L 294 21 L 336 25 L 378 12 L 420 16"
              fill="none"
              stroke="url(#authLineGrad)"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.4, ease: EASE_PREMIUM }}
            />
            <defs>
              <linearGradient id="authLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#58b9ff" />
                <stop offset="55%" stopColor="#8b7bff" />
                <stop offset="100%" stopColor="#36e59c" />
              </linearGradient>
            </defs>
          </svg>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--muted)", marginTop: 8 }}>
            <span>Zero fabricated quotes</span>
            <span>Provider freshness always shown</span>
          </div>
        </motion.div>
      </section>

      <motion.section
        className="auth-gate-card"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.14, ease: EASE_PREMIUM }}
      >
        <div className="kicker">Private Workspace</div>
        <h2>
          {emailVerificationSent
            ? "Verify your email"
            : otpSent
              ? "Reset your password"
              : mode === "login"
                ? "Welcome back"
                : "Create your account"}
        </h2>
        <p className="auth-gate-copy">
          {emailVerificationSent
            ? "Enter the 6-digit code sent to your email before continuing."
            : otpSent
              ? "Enter the 6-digit code sent to your email and choose a new password."
              : mode === "login"
                ? "Sign in to access your portfolio, alerts, and cited market research."
                : "Create a secure workspace to track holdings and research across devices."}
        </p>

        {emailVerificationSent ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onVerifyEmail();
            }}
          >
            <label>
              Verification code
              <input
                inputMode="numeric"
                maxLength={6}
                required
                value={verificationOtp}
                onChange={(event) => onVerificationOtpChange(event.target.value)}
                placeholder="000000"
              />
            </label>
            <button className="primary auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Verifying…" : "Verify email"} <ArrowRight size={15} />
            </button>
            <button
              className="auth-switch"
              type="button"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              onClick={() => (onBack ? onBack() : onModeChange("login"))}
            >
              <ArrowLeft size={14} /> Back to sign in
            </button>
          </form>
        ) : otpSent ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onOtpSubmit();
            }}
          >
            <label>
              One-time code
              <input
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(event) => onOtpChange(event.target.value)}
                placeholder="000000"
              />
            </label>
            <label>
              New password
              <input
                type="password"
                minLength={8}
                required
                value={resetPassword}
                onChange={(event) => onResetPasswordChange(event.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <button className="primary auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Updating…" : "Update password"}
            </button>
            <button
              className="auth-switch"
              type="button"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
              onClick={() => (onBack ? onBack() : onModeChange("login"))}
            >
              <ArrowLeft size={14} /> Back to sign in
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit();
            }}
          >
            {mode === "register" && (
              <label>
                Display name
                <input
                  value={form.display_name}
                  onChange={(event) => onChange({ ...form, display_name: event.target.value })}
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(event) => onChange({ ...form, email: event.target.value })}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={form.password}
                onChange={(event) => onChange({ ...form, password: event.target.value })}
                placeholder="At least 8 characters"
              />
            </label>
            <button className="primary auth-submit" type="submit" disabled={submitting}>
              {submitting
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : "Create secure account"}
              <ArrowRight size={15} />
            </button>
            <button className="google-auth-button" type="button" onClick={onGoogle}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              Continue with Google
            </button>
            {mode === "login" && (
              <button
                className="forgot-link"
                type="button"
                onClick={() => onForgot(form.email)}
              >
                Forgot password?
              </button>
            )}
            <button
              className="auth-switch"
              type="button"
              onClick={() => onModeChange(mode === "login" ? "register" : "login")}
            >
              {mode === "login"
                ? "New to AlphaSage? Create an account"
                : "Already have an account? Sign in"}
            </button>
          </form>
        )}

        {error && <p className="auth-error">{error}</p>}
        {notice && <p className="auth-notice">{notice}</p>}
        <button
          type="button"
          className="secondary"
          style={{ width: "100%", marginTop: 14 }}
          onClick={onEnterDemo}
        >
          <Play size={14} /> Try interactive demo sandbox
        </button>
        <small className="auth-footnote" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <ShieldCheck size={13} /> Protected with Argon2 &amp; signed HTTP-only sessions
        </small>
      </motion.section>
    </main>
  );
}
